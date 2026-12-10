import { formatDate } from '../Shared'
import { useEffect, useRef, useState } from 'react'
import { COLOR_FAMILIES } from './analyze'

export const SORTS = [
  { key: 'default', name: '默认顺序' },
  { key: 'new', name: '日期从新到旧' },
  { key: 'old', name: '日期从旧到新' },
  { key: 'shuffle', name: '随机打乱' }
]
export const SIZE = { min: 100, max: 380, step: 10 }
export const GAP = { min: 0, max: 20, step: 1 }

/**
 * 相册工具条（参考 Sooty）：左边一个胶囊是数量和搜索；右边一个胶囊是颜色、相册、排序、布局四个图标，
 * 点开各自的小面板；最右边单独一个按钮开关信息面板。
 */
const LAYOUTS = [
  { key: 'masonry', icon: 'fas fa-bars-staggered', name: '瀑布流' },
  { key: 'grid', icon: 'fas fa-table-cells', name: '方格' }
]

const clamp = (value, { min, max }) => Math.max(min, Math.min(max, value))

/** 滑块两头的减号、加号：点一下挪一格 */
const Stepper = ({ label, range, value, onChange }) => (
  <div className='moli-pop-slider'>
    <span id={`moli-slider-${label}`}>{label}</span>
    <button
      type='button'
      aria-label={`${label}减小`}
      disabled={value <= range.min}
      onClick={() => onChange(clamp(value - range.step * 2, range))}>
      <i className='fas fa-minus' />
    </button>
    <input
      type='range'
      min={range.min}
      max={range.max}
      step={range.step}
      value={value}
      aria-labelledby={`moli-slider-${label}`}
      onChange={e => onChange(Number(e.target.value))}
    />
    <button
      type='button'
      aria-label={`${label}增大`}
      disabled={value >= range.max}
      onClick={() => onChange(clamp(value + range.step * 2, range))}>
      <i className='fas fa-plus' />
    </button>
  </div>
)

const Toolbar = props => {
  const {
    total,
    shown,
    albums,
    albumId,
    onAlbum,
    query,
    onQuery,
    colorCounts,
    colorProgress,
    color,
    onColor,
    onOpenColors,
    sort,
    onSort,
    layout,
    onLayout,
    size,
    onSize,
    gap,
    onGap,
    panel,
    onPanel
  } = props
  const [open, setOpen] = useState(/** @type {string | null} */ (null))
  const barRef = useRef(null)
  const album = albums.find(a => a.id === albumId)
  const base = album ? album.photos.length : total

  // 用键盘打开小面板时，焦点放到选中项（没有就第一项）；用鼠标点开时不动焦点，免得出现焦点框。
  // Esc 关掉并把焦点还给按钮
  const byKeyboard = useRef(false)
  useEffect(() => {
    if (!open) return
    const bar = barRef.current
    const pop = bar?.querySelector('.moli-pop')
    if (byKeyboard.current) {
      ;(pop?.querySelector('[aria-pressed="true"]') || pop?.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true })
    }
    const onDown = e => !bar?.contains(e.target) && setOpen(null)
    const onKey = e => {
      if (e.key !== 'Escape') return
      setOpen(null)
      bar?.querySelector(`[data-tool="${open}"]`)?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = key => {
    setOpen(null)
    barRef.current?.querySelector(`[data-tool="${key}"]`)?.focus({ preventScroll: true })
  }

  const tool = (key, icon, title, active, body) => (
    <div className='moli-tool'>
      <button
        type='button'
        data-tool={key}
        className={`moli-tool-btn ${open === key ? 'is-open' : ''} ${active ? 'is-active' : ''}`}
        title={title}
        aria-label={title}
        aria-expanded={open === key}
        onClick={e => {
          if (key === 'color') onOpenColors()
          byKeyboard.current = e.detail === 0
          setOpen(o => (o === key ? null : key))
        }}>
        <i className={icon} />
      </button>
      {open === key && <div className='moli-pop' role='dialog' aria-label={title}>{body}</div>}
    </div>
  )

  return (
    <div className='moli-toolbar' ref={barRef}>
      <div className='moli-tool-pill is-search'>
        <span className='moli-tool-count' aria-live='polite'>
          <b>{album ? album.name : '全部'}</b>
          {shown === base ? base : `${shown} / ${base}`}
        </span>
        <span className='moli-tool-divider' />
        <i className='fas fa-magnifying-glass' aria-hidden='true' />
        <input
          type='search'
          value={query}
          placeholder='搜索相册、地点…'
          aria-label='搜索照片'
          onChange={e => onQuery(e.target.value)}
        />
        {query && (
          <button type='button' className='moli-tool-clear' aria-label='清空搜索' onClick={() => onQuery('')}>
            <i className='fas fa-xmark' />
          </button>
        )}
      </div>

      <div className='moli-tool-pill is-tools'>
        {tool(
          'color',
          'fas fa-palette',
          '按颜色筛选',
          !!color,
          <>
            <div className='moli-pop-title'>颜色</div>
            <div className='moli-pop-colors'>
              {COLOR_FAMILIES.map(f => {
                const count = colorCounts[f.key] || 0
                return (
                  <button
                    key={f.key}
                    type='button'
                    disabled={!count && color !== f.key && colorProgress.done}
                    aria-pressed={color === f.key}
                    aria-label={`${f.name}，${count} 张`}
                    onClick={() => onColor(color === f.key ? null : f.key)}>
                    <i style={{ background: f.bg }} />
                    <span>{f.name}</span>
                    <em>{count}</em>
                  </button>
                )
              })}
            </div>
            {!colorProgress.done && (
              <p className='moli-pop-note' aria-live='polite'>
                正在分析颜色 {colorProgress.analyzed} / {colorProgress.total} 张…
              </p>
            )}
            {colorProgress.done && colorProgress.failed > 0 && (
              <p className='moli-pop-note'>{colorProgress.failed} 张照片读不到颜色，下次打开时重试</p>
            )}
          </>
        )}
        {tool(
          'album',
          'fas fa-folder',
          '选择相册',
          !!albumId,
          <>
            <div className='moli-pop-title'>相册</div>
            <div className='moli-pop-list'>
              {[{ id: null, name: '全部照片', count: total }]
                .concat(albums.map(a => ({ id: a.id, name: a.name, count: a.photos.length, time: a.time })))
                .map(a => (
                  <button
                    key={a.id || 'all'}
                    type='button'
                    aria-pressed={a.id === albumId}
                    onClick={() => {
                      onAlbum(a.id)
                      close('album')
                    }}>
                    <i className={a.id ? 'fas fa-folder' : 'fas fa-images'} />
                    <span>{a.name}</span>
                    <small>{a.time ? formatDate(a.time).replace(/ 年 /, '.').replace(/ 月 /, '.').replace(/ 日/, '') : ''}</small>
                    <em>{a.count}</em>
                  </button>
                ))}
            </div>
          </>
        )}
        {tool(
          'sort',
          'fas fa-arrow-down-wide-short',
          '排序',
          sort !== 'default',
          <>
            <div className='moli-pop-title'>排序</div>
            <div className='moli-pop-list'>
              {SORTS.map(s => (
                <button
                  key={s.key}
                  type='button'
                  aria-pressed={sort === s.key}
                  onClick={() => {
                    onSort(s.key)
                    // 随机打乱时面板留着，可以连着再打乱几次
                    if (s.key !== 'shuffle') close('sort')
                  }}>
                  <span>{s.key === 'shuffle' && sort === 'shuffle' ? '再打乱一次' : s.name}</span>
                  {sort === s.key && <i className='fas fa-check' />}
                </button>
              ))}
            </div>
          </>
        )}
        {tool(
          'layout',
          'fas fa-sliders',
          '布局和大小',
          false,
          <>
            <div className='moli-pop-segment' role='group' aria-label='布局'>
              {LAYOUTS.map(l => (
                <button key={l.key} type='button' aria-pressed={layout === l.key} onClick={() => onLayout(l.key)}>
                  <i className={l.icon} aria-hidden='true' />
                  {l.name}
                </button>
              ))}
            </div>
            <Stepper label='大小' range={SIZE} value={size} onChange={onSize} />
            <Stepper label='间距' range={GAP} value={gap} onChange={onGap} />
          </>
        )}
      </div>

      <button
        type='button'
        className={`moli-tool-panel ${panel ? 'is-active' : ''}`}
        data-tool='panel'
        title={panel ? '收起照片信息' : '照片信息：颜色、直方图'}
        aria-label='照片信息'
        aria-pressed={panel}
        onClick={onPanel}>
        <i className='fas fa-circle-info' />
      </button>
    </div>
  )
}

export default Toolbar
