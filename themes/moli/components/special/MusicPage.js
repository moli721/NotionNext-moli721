import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { getPageCollection } from '../../lib/notionCollection'
import { Controls, Equalizer, Progress } from './music/Controls'
import FullLyrics from './music/FullLyrics'
import { coverAt, fmt, useMusicPlayer } from './music/player'
import { EmptyState, PageNotes } from './Shared'

const QQ_PATHS = { playlist: 'playlist', album: 'album', albumDetail: 'album', songDetail: 'song' }

/**
 * 从歌单链接里认出平台和编号：网易云、QQ 音乐的歌单 / 专辑 / 单曲。
 * 按域名和路径认，编号要完整；认不出就返回 null，这一行不显示
 */
export const parseMusicLink = link => {
  if (typeof link !== 'string') return null
  let url
  try {
    url = new URL(link.trim())
  } catch (e) {
    return null
  }
  if (!/^https?:$/.test(url.protocol)) return null
  const host = url.hostname.toLowerCase()

  // 网易云：music.163.com/playlist?id=…、/#/playlist?id=…、y.music.163.com/m/playlist?id=…
  if (host === 'music.163.com' || host.endsWith('.music.163.com')) {
    const hash = url.hash.replace(/^#/, '')
    const page = hash.startsWith('/') ? new URL(hash, 'https://music.163.com') : url
    const type = page.pathname.match(/\/(playlist|album|song|artist)\/?$/)?.[1]
    const id = page.searchParams.get('id')
    return type && /^\d+$/.test(id || '') ? { server: 'netease', type, id } : null
  }

  // QQ 音乐：y.qq.com/n/ryqq/playlist/<id>、albumDetail/<mid>、songDetail/<mid>，分享页 taoge.html?id=…
  if (host === 'y.qq.com' || host.endsWith('.y.qq.com')) {
    const path = url.pathname.match(/\/(playlist|albumDetail|album|songDetail)\/(\w+)/)
    if (path) return { server: 'tencent', type: QQ_PATHS[path[1]], id: path[2] }
    const id = url.searchParams.get('disstid') || url.searchParams.get('id')
    if (/taoge/.test(url.pathname) && /^\d+$/.test(id || '')) {
      return { server: 'tencent', type: 'playlist', id }
    }
  }
  return null
}

const badgeOf = (song, isCurrent, playing) => {
  if (song.state === 'blocked') return '会员'
  if (song.state === 'preview') return '试听'
  if (isCurrent) return <Equalizer playing={playing} />
  return Number.isFinite(song.dur) ? fmt(song.dur) : null // 时长还没读到时先不显示
}

const stateText = song =>
  song.state === 'blocked'
    ? '，会员歌曲，网易云不允许外链播放'
    : song.state === 'preview'
      ? '，会员歌曲，只能试听 30 秒'
      : ''

/** 封面方格单独成块：播放进度每秒变好几次，方格只在换歌、播放暂停、读到时长时才重画 */
const SongGrid = memo(function SongGrid({ songs, index, playing, loading, onPick }) {
  if (loading) {
    return (
      <div className='moli-music-grid' aria-hidden='true'>
        {Array.from({ length: 8 }, (_, k) => (
          <div key={k} className='moli-music-card is-skeleton'>
            <div className='moli-music-card-cover' />
            <div className='moli-music-name'>&nbsp;</div>
            <div className='moli-music-artist'>&nbsp;</div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className='moli-music-grid'>
      {songs.map((s, k) => {
        const isCurrent = k === index
        const badge = badgeOf(s, isCurrent, playing)
        return (
          <button
            key={s.key}
            type='button'
            className={`moli-music-card ${isCurrent ? 'is-current' : ''} ${s.state === 'blocked' ? 'is-locked' : ''} ${s.state === 'preview' ? 'is-preview' : ''}`}
            aria-label={`${s.name} - ${s.artist}${stateText(s)}${isCurrent ? (playing ? '，正在播放，点击暂停' : '，当前这首') : ''}`}
            aria-current={isCurrent}
            onClick={() => onPick(k)}>
            <div className='moli-music-card-cover'>
              {s.pic && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.pic} alt='' loading='lazy' referrerPolicy='no-referrer' />
              )}
              {badge !== null && <span className='moli-music-badge'>{badge}</span>}
            </div>
            <div className='moli-music-name'>{s.name}</div>
            <div className='moli-music-artist'>{s.artist}</div>
          </button>
        )
      })}
    </div>
  )
})

/**
 * 音乐馆：页面里的数据库每行一个歌单（名称、链接、排序）。
 * 上面「正在听」大卡片，下面圆角封面方格；大卡片滚出屏幕后，底部浮出玻璃播放条；
 * 点封面、歌词或播放条打开全屏歌词。
 */
const MusicPage = ({ post }) => {
  const playlists = useMemo(
    () =>
      (getPageCollection(post)?.rows || [])
        .map(row => ({
          id: row.id,
          name: row.title,
          source: parseMusicLink(row.props['链接'])
        }))
        .filter(p => p.source),
    [post]
  )
  const [listId, setListId] = useState(null)
  const playlist = playlists.find(p => p.id === listId) || playlists[0]
  const player = useMusicPlayer(playlist?.source)
  const { songs, status, index, current, playing, cover, colors, lines, lineIndex } = player
  const [full, setFull] = useState(false)
  const heroRef = useRef(null)
  const [heroInView, setHeroInView] = useState(true)
  // 页面正文只跟着页面变，不跟着播放进度重画
  const notes = useMemo(() => <PageNotes post={post} />, [post])

  // 大卡片一开始滚出视野（露出不到九成，顶栏挡住的不算）就浮出底部播放条
  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const observer = new IntersectionObserver(
      ([entry]) => setHeroInView(entry.intersectionRatio >= 0.9),
      { rootMargin: '-64px 0px 0px 0px', threshold: [0, 0.9] }
    )
    observer.observe(hero)
    return () => observer.disconnect()
  }, [playlist?.id])

  if (!playlist) {
    return (
      <div id='moli-music'>
        <EmptyState text='还没有添加歌单' />
        <PageNotes post={post} />
      </div>
    )
  }

  const style = colors
    ? { '--m1': colors[0], '--m2': colors[1], '--m3': colors[2] }
    : undefined
  const line = lines[lineIndex]
  // 还没唱到第一句时提示能看歌词；间奏时显示音符
  const lyricHint = line ? line.text || '♪' : lines.length ? '查看歌词 ›' : ''
  const miniHidden = heroInView || full
  const failed = status === 'failed' || status === 'empty'

  return (
    <div id='moli-music' style={style}>
      <header className='moli-music-head'>
        <h1>{post?.title}</h1>
        {post?.summary && <p>{post.summary}</p>}
      </header>

      {playlists.length > 1 && (
        <div className='mt-4 flex flex-wrap gap-2'>
          {playlists.map(p => (
            <button
              key={p.id}
              type='button'
              aria-pressed={p.id === playlist.id}
              onClick={() => setListId(p.id)}
              className={`moli-tab ${p.id === playlist.id ? 'is-active' : ''}`}>
              {p.name}
            </button>
          ))}
        </div>
      )}

      <h2 className='moli-music-sec'>正在听</h2>
      <section ref={heroRef} className='moli-music-hero'>
        <div
          className='moli-music-hero-bg'
          style={cover ? { backgroundImage: `url("${coverAt(cover, 300)}")` } : undefined}
        />
        <button
          type='button'
          className='moli-music-hero-cover'
          aria-label='打开全屏歌词'
          disabled={!current}
          onClick={() => setFull(true)}>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={current?.key} src={cover} alt='' referrerPolicy='no-referrer' />
          )}
        </button>
        <div className='moli-music-hero-info'>
          <div className='moli-music-kicker'>
            {playlist.name}
            {current?.state === 'preview' && ' · 只能试听 30 秒'}
          </div>
          <div className={`moli-music-title ${failed ? 'is-wrap' : ''}`}>
            {current?.name ||
              (status === 'failed'
                ? '歌单暂时没读出来'
                : status === 'empty'
                  ? '这个歌单里还没有能放的歌'
                  : '正在读取歌单…')}
          </div>
          <div className='moli-music-artist'>{current?.artist}</div>
          {current && lyricHint && (
            <button
              type='button'
              className={`moli-music-line ${line ? '' : 'is-hint'}`}
              aria-label='打开全屏歌词'
              onClick={() => setFull(true)}>
              {lyricHint}
            </button>
          )}
          {current && <Controls player={player} />}
          {status === 'failed' && (
            <button type='button' className='moli-music-retry' onClick={player.reload}>
              <i className='fas fa-rotate-right' /> 重新读取
            </button>
          )}
        </div>
        {current && (
          <div className='moli-music-time'>
            <i className={`fas ${playing ? 'fa-pause' : 'fa-play'}`} aria-hidden='true' />
            {fmt(player.time)} / {fmt(player.duration)}
          </div>
        )}
        {current && <Progress player={player} />}
      </section>

      {(songs.length > 0 || status === 'loading') && (
        <>
          <h2 className='moli-music-sec'>
            {playlist.name}
            {songs.length > 0 && <span>{songs.length} 首</span>}
          </h2>
          <SongGrid
            songs={songs}
            index={index}
            playing={playing}
            loading={status === 'loading'}
            onPick={player.playAt}
          />
        </>
      )}

      {notes}

      {current && (
        <div className={`moli-music-mini ${miniHidden ? '' : 'is-shown'}`} inert={miniHidden ? '' : undefined}>
          <button
            type='button'
            className='moli-music-mini-open'
            aria-label={`打开全屏歌词：${current.name}`}
            onClick={() => setFull(true)}>
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={current.key} src={coverAt(cover, 200)} alt='' referrerPolicy='no-referrer' />
            )}
            <span className='min-w-0'>
              <span className='moli-music-name'>{current.name}</span>
              <span className='moli-music-artist'>{line?.text || current.artist}</span>
            </span>
          </button>
          <Controls player={player} />
          <Progress player={player} interactive={false} />
        </div>
      )}

      {full && current && (
        <FullLyrics player={player} style={style} onClose={() => setFull(false)} />
      )}

      <div className={`moli-music-toast ${player.notice ? 'is-shown' : ''}`} role='status'>
        {player.notice}
      </div>
    </div>
  )
}

export default MusicPage
