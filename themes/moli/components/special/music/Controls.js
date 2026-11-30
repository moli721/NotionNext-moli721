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

/** 进度条：点哪跳到哪，键盘左右键前后 5 秒 */
export const Progress = ({ player, className = '' }) => {
  const { time, duration, seekTo } = player
  const ready = Number.isFinite(duration) && duration > 0
  return (
    <div
      className={`moli-music-bar ${className}`}
      role='slider'
      tabIndex={0}
      aria-label='播放进度'
      aria-valuemin={0}
      aria-valuemax={ready ? Math.round(duration) : 0}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${fmt(time)} / ${fmt(duration)}`}
      onClick={e => {
        if (!ready) return
        const r = e.currentTarget.getBoundingClientRect()
        seekTo(((e.clientX - r.left) / r.width) * duration)
      }}
      onKeyDown={e => {
        if (e.key === 'ArrowRight') seekTo(time + 5)
        if (e.key === 'ArrowLeft') seekTo(time - 5)
      }}>
      <i style={{ width: ready ? `${(time / duration) * 100}%` : 0 }} />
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
