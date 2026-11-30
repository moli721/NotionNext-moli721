import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controls, Progress } from './Controls'
import { fmt } from './player'

const BROWSE_MS = 3000 // 访客自己翻歌词后，停手这么久再回到当前这句

/**
 * 全屏歌词：背景是封面颜色慢慢流动，左边封面和播放控制，右边歌词；
 * 当前这句最亮，越远越模糊；能自己上下翻，点哪句就从哪句开始放。
 * 手机上封面缩成一行放顶部，控制放底部。
 * 用原生 dialog 打开：Esc 收起；打开时焦点在播放键上，按空格就是播放 / 暂停。
 */
const FullLyrics = ({ player, style, onClose }) => {
  const { current, cover, lines, lineIndex, lyricsState, playing, duration } = player
  const [root, setRoot] = useState(null)
  const [height, setHeight] = useState(0)
  const [browsing, setBrowsing] = useState(false)
  const dialogRef = useRef(null)
  const boxRef = useRef(null)
  const browseTimer = useRef(null)
  const firstScroll = useRef(true)

  useEffect(() => {
    setRoot(document.getElementById('theme-heo') || document.body)
    return () => clearTimeout(browseTimer.current)
  }, [])

  // 打开时锁住背后的页面；滚动条常驻的电脑上给滚动条留着位置，页面不会左右跳
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const last = document.activeElement
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('.moli-lyric-panel .is-main')?.focus({ preventScroll: true })
    const html = document.documentElement
    const { overflow, scrollbarGutter } = html.style
    if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable'
    html.style.overflow = 'hidden'
    return () => {
      if (dialog.open) dialog.close()
      html.style.overflow = overflow
      html.style.scrollbarGutter = scrollbarGutter
      if (last?.isConnected) last.focus({ preventScroll: true })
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

  // 没在自己翻的时候，当前这句停在歌词区上方三分之一处
  const focusIndex = Math.max(lineIndex, 0)
  useEffect(() => {
    const box = boxRef.current
    const line = box?.querySelector(`[data-k="${focusIndex}"]`)
    if (browsing || !box || !line || !height) return
    box.scrollTo({
      top: line.offsetTop - height * 0.34,
      behavior: firstScroll.current ? 'auto' : 'smooth'
    })
    firstScroll.current = false
  }, [focusIndex, lines, height, browsing])

  const browse = () => {
    setBrowsing(true)
    clearTimeout(browseTimer.current)
    browseTimer.current = setTimeout(() => setBrowsing(false), BROWSE_MS)
  }

  // 键盘：歌词里只有一句在 Tab 顺序里，上下键在句子之间移动
  const onLinesKey = e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const buttons = [...boxRef.current.querySelectorAll('button.moli-lyric-line:not(:disabled)')]
    const at = buttons.indexOf(document.activeElement)
    const next = buttons[at + (e.key === 'ArrowDown' ? 1 : -1)]
    if (!next) return
    e.preventDefault()
    browse()
    next.focus()
  }

  if (!root || !current) return null
  const preview = current.state === 'preview'

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`moli-lyric-view ${playing ? 'is-playing' : ''}`}
      style={style}
      aria-label={`全屏歌词：${current.name}`}
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}>
      <div className='moli-lyric-bg' aria-hidden='true'>
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={current.key} src={cover} alt='' referrerPolicy='no-referrer' />
        )}
        <i className='moli-lyric-blob is-1' />
        <i className='moli-lyric-blob is-2' />
        <i className='moli-lyric-blob is-3' />
      </div>

      <button type='button' className='moli-lyric-close' aria-label='收起歌词' onClick={onClose}>
        <i className='fas fa-chevron-down' />
      </button>

      <div className='moli-lyric-inner'>
        <div className='moli-lyric-side'>
          <div className='moli-lyric-now'>
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={current.key}
                className='moli-lyric-cover'
                src={cover}
                alt=''
                referrerPolicy='no-referrer'
              />
            ) : (
              <div className='moli-lyric-cover' />
            )}
            <div className='moli-lyric-meta'>
              <div className='moli-lyric-title'>{current.name}</div>
              <div className='moli-lyric-artist'>
                {current.artist}
                {preview && ' · 只能试听 30 秒'}
              </div>
            </div>
          </div>
          <div className='moli-lyric-panel'>
            <Progress player={player} />
            <div className='moli-lyric-times' aria-hidden='true'>
              <span>{fmt(player.time)}</span>
              <span>{fmt(duration)}</span>
            </div>
            <Controls player={player} />
          </div>
        </div>

        <div
          className={`moli-lyric-lines ${browsing ? 'is-browsing' : ''}`}
          ref={boxRef}
          onWheel={browse}
          onTouchMove={browse}
          onKeyDown={onLinesKey}>
          {lines.length > 0 ? (
            lines.map((line, k) =>
              line.text ? (
                <button
                  key={`${line.t}-${k}`}
                  type='button'
                  data-k={k}
                  tabIndex={k === focusIndex ? 0 : -1}
                  disabled={preview && Number.isFinite(duration) && line.t >= duration}
                  className={`moli-lyric-line ${k === lineIndex ? 'is-active' : ''} ${lineIndex < 0 && k === 0 ? 'is-next' : ''}`}
                  style={{ '--d': Math.min(Math.abs(k - focusIndex), 5) }}
                  onClick={() => player.seekTo(line.t, true)}>
                  {line.text}
                  {line.tr && <small>{line.tr}</small>}
                </button>
              ) : (
                <div
                  key={`${line.t}-${k}`}
                  data-k={k}
                  className={`moli-lyric-line is-gap ${k === lineIndex ? 'is-active' : ''}`}
                  aria-hidden='true'>
                  ···
                </div>
              )
            )
          ) : (
            <p className='moli-lyric-empty'>
              {current.state === 'blocked'
                ? '这首是会员歌曲，网易云不允许外链播放'
                : lyricsState === 'loading'
                  ? '歌词加载中…'
                  : lyricsState === 'failed'
                    ? '歌词没读出来，换首歌再回来试试'
                    : '这首没有歌词，安静听吧'}
            </p>
          )}
        </div>
      </div>
    </dialog>,
    root
  )
}

export default FullLyrics
