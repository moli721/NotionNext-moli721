import { formatDate } from '../Shared'
import { useEffect, useRef, useState } from 'react'
import { COLOR_FAMILIES } from './analyze'

export const SORTS = [
  { key: 'default', name: '默认顺序' },
  { key: 'new', name: '日期从新到旧' },
  { key: 'old', name: '日期从旧到新' },
  { key: 'shuffle', name: '随机打乱' }
]
export const SIZE = { min: 120, max: 380, step: 10 }
export const GAP = { min: 0, max: 20, step: 1 }

/**
 * 相册工具条（参考 Sooty）：左边一个胶囊是数量和搜索；右边一个胶囊是颜色、相册、排序、布局四个图标，
 * 点开各自的小面板；最右边单独一个按钮开关信息面板。
 */
const Toolbar = props => {
  const {
    total,
    albums,
    albumId,
    onAlbum,
    query,
    onQuery,
    colorCounts,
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
  const [open, setOpen] = useState(null)
  const barRef = useRef(null)
  const album = albums.find(a => a.id === albumId)

  useEffect(() => {
    if (!open) return
    const onDown = e => !barRef.current?.contains(e.target) && setOpen(null)
    const onKey = e => e.key === 'Escape' && setOpen(null)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const tool = (key, icon, title, active, body) => (
    <div className='moli-tool'>
      <button
        type='button'
        className={`moli-tool-btn ${open === key ? 'is-open' : ''} ${active ? 'is-active' : ''}`}
        title={title}
        aria-label={title}
        aria-expanded={open === key}
        onClick={() => {
          if (key === 'color') onOpenColors()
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
        <span className='moli-tool-count'>
          <b>{album ? album.name : '全部'}</b>
          {album ? album.photos.length : total}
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
            {colorCounts ? (
              <div className='moli-pop-colors'>
                {COLOR_FAMILIES.map(f => (
                  <button
                    key={f.key}
                    type='button'
                    disabled={!colorCounts[f.key]}
                    aria-pressed={color === f.key}
                    title={`${f.name}（${colorCounts[f.key] || 0} 张）`}
                    onClick={() => onColor(color === f.key ? null : f.key)}>
                    <i style={{ background: f.bg }} />
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className='moli-pop-note'>正在分析照片的颜色…</p>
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
                      setOpen(null)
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
                <button key={s.key} type='button' aria-pressed={sort === s.key} onClick={() => onSort(s.key)}>
                  <span>{s.name}</span>
                  {sort === s.key && <i className='fas fa-check' />}
                </button>
              ))}
            </div>
          </>
        )}
        {tool(
          'layout',
          'fas fa-table-cells-large',
          '布局',
          false,
          <>
            <div className='moli-pop-segment' role='radiogroup' aria-label='布局'>
              {[
                ['masonry', 'fas fa-bars-staggered', '瀑布流'],
                ['grid', 'fas fa-table-cells', '方格']
              ].map(([key, icon, name]) => (
                <button key={key} type='button' role='radio' aria-checked={layout === key} onClick={() => onLayout(key)}>
                  <i className={icon} />
                  {name}
                </button>
              ))}
            </div>
            <label className='moli-pop-slider'>
              <span>大小</span>
              <i className='fas fa-minus' aria-hidden='true' />
              <input type='range' min={SIZE.min} max={SIZE.max} step={SIZE.step} value={size} onChange={e => onSize(Number(e.target.value))} />
              <i className='fas fa-plus' aria-hidden='true' />
            </label>
            <label className='moli-pop-slider'>
              <span>间距</span>
              <i className='fas fa-minus' aria-hidden='true' />
              <input type='range' min={GAP.min} max={GAP.max} step={GAP.step} value={gap} onChange={e => onGap(Number(e.target.value))} />
              <i className='fas fa-plus' aria-hidden='true' />
            </label>
          </>
        )}
      </div>

      <button
        type='button'
        className={`moli-tool-panel ${panel ? 'is-active' : ''}`}
        title={panel ? '收起信息面板' : '打开信息面板'}
        aria-label={panel ? '收起信息面板' : '打开信息面板'}
        aria-pressed={panel}
        onClick={onPanel}>
        <i className='fas fa-table-columns' />
      </button>
    </div>
  )
}

export default Toolbar
