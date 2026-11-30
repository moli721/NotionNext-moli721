import { useRef, useState } from 'react'
import { fmt } from './player'

/** 上一首、播放 / 暂停、下一首 */
export const Controls = ({ player, className = '' }) => (
  <div className={`moli-music-ctrl ${className}`}>
    <button type='button' aria-label='上一首' onClick={player.prev}>
      <i className='fas fa-backward-step' />
    </button>
    <button
      type='button'
      className='is-main'
      aria-label={player.playing ? '暂停' : '播放'}
      onClick={player.toggle}>
      <i className={`fas ${player.playing ? 'fa-pause' : 'fa-play'}`} />
    </button>
    <button type='button' aria-label='下一首' onClick={player.next}>
      <i className='fas fa-forward-step' />
    </button>
  </div>
)

/**
 * 进度条：点哪跳到哪，按住能拖；键盘左右键前后 5 秒，Home / End 到头尾。
 * interactive=false 时只显示进度（底部播放条那条细线，免得点歌词时误触）
 */
export const Progress = ({ player, className = '', interactive = true }) => {
  const { time, duration, seekTo, seekable } = player
  const [drag, setDrag] = useState(null)
  const dragging = useRef(false)
  const known = Number.isFinite(duration) && duration > 0
  const ratio = drag ?? (known ? Math.min(1, time / duration) : 0)
  const fill = <i className={drag === null ? '' : 'is-dragging'} style={{ width: `${ratio * 100}%` }} />

  if (!interactive) {
    return (
      <div className={`moli-music-bar is-static ${className}`} aria-hidden='true'>
        {fill}
      </div>
    )
  }

  const at = e => {
    const r = e.currentTarget.getBoundingClientRect()
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
  }
  const onKeyDown = e => {
    const jump = { ArrowRight: time + 5, ArrowLeft: time - 5, Home: 0, End: duration }[e.key]
    if (jump === undefined) return
    e.preventDefault()
    seekTo(jump)
  }

  return (
    <div
      className={`moli-music-bar ${className}`}
      role='slider'
      tabIndex={seekable ? 0 : -1}
      aria-label='播放进度'
      aria-disabled={!seekable}
      aria-valuemin={0}
      aria-valuemax={known ? Math.round(duration) : 0}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${fmt(time)} / ${fmt(duration)}`}
      onPointerDown={e => {
        if (!seekable) return
        dragging.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        setDrag(at(e))
      }}
      onPointerMove={e => dragging.current && setDrag(at(e))}
      onPointerUp={e => {
        if (!dragging.current) return
        dragging.current = false
        seekTo(at(e) * duration)
        setDrag(null)
      }}
      onPointerCancel={() => {
        dragging.current = false
        setDrag(null)
      }}
      onKeyDown={onKeyDown}>
      {fill}
    </div>
  )
}

/** 正在播放的小跳动条 */
export const Equalizer = ({ playing }) => (
  <span className={`moli-eq ${playing ? 'is-playing' : ''}`} aria-hidden='true'>
    <i />
    <i />
    <i />
  </span>
)
