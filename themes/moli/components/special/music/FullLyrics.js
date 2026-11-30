import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controls, Progress } from './Controls'
import { fmt } from './player'

/**
 * 全屏歌词：背景是封面颜色慢慢流动，左边封面和播放控制，右边歌词；
 * 当前这句最亮，越远越模糊，点哪句跳到哪。手机上封面缩成一行放顶部，控制放底部。
 * 用原生 dialog 打开：Esc 收起，键盘焦点留在里面，收起后回到原来的按钮上。
 */
const FullLyrics = ({ player, style, onClose }) => {
  const { current, cover, lines, lineIndex, lyricsLoading, playing } = player
  const [root, setRoot] = useState(null)
  const [height, setHeight] = useState(0)
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const boxRef = useRef(null)
  const trackRef = useRef(null)

  useEffect(() => {
    setRoot(document.getElementById('theme-heo') || document.body)
  }, [])

  // 打开时锁住背后的页面；滚动条常驻的电脑上给滚动条留着位置，页面不会左右跳
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const last = document.activeElement
    if (!dialog.open) dialog.showModal()
    closeRef.current?.focus({ preventScroll: true })
    const html = document.documentElement
    const { overflow, scrollbarGutter } = html.style
    if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable'
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = overflow
      html.style.scrollbarGutter = scrollbarGutter
      last?.focus?.({ preventScroll: true })
    }
  }, [root])

  // 歌词区高度变了（转屏、拉窗口）要重新对位
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(() => setHeight(box.clientHeight))
    observer.observe(box)
    return () => observer.disconnect()
  }, [root])

  // 当前这句停在歌词区上方三分之一处
  useLayoutEffect(() => {
    const track = trackRef.current
    const line = track?.children[Math.max(lineIndex, 0)]
    if (!track || !line) return
    track.style.transform = `translateY(${height * 0.34 - line.offsetTop}px)`
  }, [lineIndex, lines, height])

  if (!root || !current) return null

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`moli-lyric-view ${playing ? 'is-playing' : ''}`}
      style={style}
      aria-label='全屏歌词'
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}>
      <div className='moli-lyric-bg' aria-hidden='true'>
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt='' referrerPolicy='no-referrer' />
        )}
        <i className='moli-lyric-blob is-1' />
        <i className='moli-lyric-blob is-2' />
        <i className='moli-lyric-blob is-3' />
      </div>

      <button
        ref={closeRef}
        type='button'
        className='moli-lyric-close'
        aria-label='收起歌词'
        onClick={onClose}>
        <i className='fas fa-chevron-down' />
      </button>

      <div className='moli-lyric-inner'>
        <div className='moli-lyric-side'>
          <div className='moli-lyric-now'>
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className='moli-lyric-cover' src={cover} alt='' referrerPolicy='no-referrer' />
            ) : (
              <div className='moli-lyric-cover' />
            )}
            <div className='moli-lyric-meta'>
              <div className='moli-lyric-title'>{current.name}</div>
              <div className='moli-lyric-artist'>{current.artist}</div>
            </div>
          </div>
          <div className='moli-lyric-panel'>
            <Progress player={player} />
            <div className='moli-lyric-times'>
              <span>{fmt(player.time)}</span>
              <span>{fmt(player.duration)}</span>
            </div>
            <Controls player={player} />
          </div>
        </div>

        <div className='moli-lyric-lines' ref={boxRef}>
          {lines.length > 0 ? (
            <div className='moli-lyric-track' ref={trackRef}>
              {lines.map((line, k) => (
                <button
                  key={`${line.t}-${k}`}
                  type='button'
                  className={`moli-lyric-line ${k === lineIndex ? 'is-active' : ''}`}
                  style={{ '--d': Math.min(Math.abs(k - lineIndex), 5) }}
                  onClick={() => player.seekTo(line.t)}>
                  {line.text}
                  {line.tr && <small>{line.tr}</small>}
                </button>
              ))}
            </div>
          ) : (
            <p className='moli-lyric-empty'>
              {current.bad
                ? '这首是会员歌曲，网易云不允许外链播放'
                : lyricsLoading
                  ? '歌词加载中…'
                  : '这首没有歌词'}
            </p>
          )}
        </div>
      </div>
    </dialog>,
    root
  )
}

export default FullLyrics
