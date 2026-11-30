import { useEffect, useMemo, useRef, useState } from 'react'
import { getPageCollection } from '../../lib/notionCollection'
import { Controls, Equalizer, Progress } from './music/Controls'
import FullLyrics from './music/FullLyrics'
import { coverAt, fmt, useMusicPlayer } from './music/player'
import { EmptyState, PageNotes } from './Shared'

/**
 * 从歌单链接里认出平台和编号：网易云、QQ 音乐的歌单 / 专辑 / 单曲
 */
export const parseMusicLink = link => {
  if (!link) return null
  const netease = link.match(
    /music\.163\.com.*?(playlist|album|song|artist)\b.*?[?&]id=(\d+)/
  )
  if (netease) return { server: 'netease', type: netease[1], id: netease[2] }
  const qq = link.match(/y\.qq\.com.*?(playlist|album|songDetail)\/(\w+)/)
  if (qq) {
    const type = qq[1] === 'songDetail' ? 'song' : qq[1]
    return { server: 'tencent', type, id: qq[2] }
  }
  const qqShare = link.match(/y\.qq\.com.*?taoge\.html\?.*?id=(\d+)/)
  if (qqShare) return { server: 'tencent', type: 'playlist', id: qqShare[1] }
  return null
}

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

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const observer = new IntersectionObserver(([entry]) => setHeroInView(entry.isIntersecting))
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
  const miniHidden = heroInView || full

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
            <img src={cover} alt='' referrerPolicy='no-referrer' />
          )}
        </button>
        <div className='moli-music-hero-info'>
          <div className='moli-music-kicker'>{playlist.name}</div>
          <div className='moli-music-title'>
            {current?.name ||
              (status === 'failed' ? '歌单暂时读不到，稍后刷新再试' : '正在读取歌单…')}
          </div>
          <div className='moli-music-artist'>{current?.artist}</div>
          <button
            type='button'
            className='moli-music-line'
            disabled={!current}
            onClick={() => setFull(true)}>
            {line?.text || ''}
          </button>
          {current && <Controls player={player} />}
        </div>
        {current && (
          <div className='moli-music-time'>
            <i className={`fas ${playing ? 'fa-pause' : 'fa-play'}`} />
            {fmt(player.time)} / {fmt(player.duration)}
          </div>
        )}
        <Progress player={player} />
      </section>

      {songs.length > 0 && (
        <>
          <h2 className='moli-music-sec'>
            {playlist.name}
            <span>{songs.length}</span>
          </h2>
          <div className='moli-music-grid'>
            {songs.map((s, k) => {
              const isCurrent = k === index
              return (
                <button
                  key={s.key}
                  type='button'
                  className={`moli-music-card ${isCurrent ? 'is-current' : ''} ${s.bad ? 'is-locked' : ''} ${s.preview ? 'is-preview' : ''}`}
                  aria-label={`${s.name} - ${s.artist}${s.bad ? '（会员歌曲，放不了）' : s.preview ? '（会员歌曲，只能试听 30 秒）' : ''}`}
                  aria-current={isCurrent}
                  onClick={() => player.playAt(k)}>
                  <div className='moli-music-card-cover'>
                    {s.pic && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.pic} alt='' loading='lazy' referrerPolicy='no-referrer' />
                    )}
                    <span className='moli-music-badge'>
                      {s.bad ? (
                        '会员'
                      ) : isCurrent ? (
                        <Equalizer playing={playing} />
                      ) : s.preview ? (
                        '试听'
                      ) : Number.isFinite(s.dur) ? (
                        fmt(s.dur)
                      ) : (
                        k + 1
                      )}
                    </span>
                  </div>
                  <div className='moli-music-name'>{s.name}</div>
                  <div className='moli-music-artist'>{s.artist}</div>
                </button>
              )
            })}
          </div>
        </>
      )}

      <PageNotes post={post} />

      {current && (
        <div className={`moli-music-mini ${miniHidden ? '' : 'is-shown'}`} inert={miniHidden ? '' : undefined}>
          <button
            type='button'
            className='moli-music-mini-open'
            aria-label='打开全屏歌词'
            onClick={() => setFull(true)}>
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverAt(cover, 200)} alt='' referrerPolicy='no-referrer' />
            )}
            <span className='min-w-0'>
              <span className='moli-music-name'>{current.name}</span>
              <span className='moli-music-artist'>{line?.text || current.artist}</span>
            </span>
          </button>
          <Controls player={player} />
          <Progress player={player} />
        </div>
      )}

      {full && <FullLyrics player={player} style={style} onClose={() => setFull(false)} />}

      <div className={`moli-music-toast ${player.notice ? 'is-shown' : ''}`} role='status'>
        {player.notice}
      </div>
    </div>
  )
}

export default MusicPage
