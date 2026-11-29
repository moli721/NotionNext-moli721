import LazyImage from '@/components/LazyImage'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getPageCollection, groupRows } from '../../lib/notionCollection'
import { EmptyState, PageNotes, thumbOf } from './Shared'

const ALL = '全部'
const SORTS = [
  { key: 'default', label: '默认' },
  { key: 'asc', label: '价格从低到高' },
  { key: 'desc', label: '价格从高到低' }
]
// 卡片里的产品图最宽显示二百多像素，取 600 宽的图，高清屏也够用
const CARD_IMAGE_WIDTH = 600

const priceOf = row =>
  typeof row.props['价格'] === 'number' ? row.props['价格'] : null

const formatPrice = price => `¥${price.toLocaleString('en-US')}`

// 名称开头已经写了品牌的，卡片上品牌单独一行，名称里就省掉
const nameOf = row => {
  const brand = row.props['品牌']
  if (brand && row.title.startsWith(brand)) {
    return row.title.slice(brand.length).trim() || row.title
  }
  return row.title
}

const sortRows = (rows, sort) => {
  if (sort === 'default') return rows
  return [...rows].sort((a, b) => {
    const pa = priceOf(a)
    const pb = priceOf(b)
    if (pa === null) return pb === null ? 0 : 1
    if (pb === null) return -1
    return sort === 'asc' ? pa - pb : pb - pa
  })
}

/**
 * 装备页：左边是标题、分类和排序，右边是方形卡片墙，点卡片看详情
 * 数据库字段：名称、品牌、价格、规格、简介、分类（单选，按选项顺序排）、排序、链接（可选）
 * 产品图是每行的页面封面，用透明背景的图，产品放在卡片正中完整显示
 */
const EquipmentPage = ({ post }) => {
  const data = useMemo(() => getPageCollection(post), [post])
  const rows = useMemo(() => data?.rows || [], [data])
  const groups = useMemo(
    () => groupRows(rows, '分类', data?.options?.['分类']).filter(g => g.name),
    [rows, data]
  )
  const hasPrice = rows.some(r => priceOf(r) !== null)
  const [category, setCategory] = useState(ALL)
  const [sort, setSort] = useState('default')
  const [opened, setOpened] = useState(null)
  const close = useCallback(() => setOpened(null), [])
  // 首屏的卡片直接显示；之后换分类新出现的卡片淡入，留在原处的卡片不重新加载
  const settled = useRef(false)
  useEffect(() => {
    settled.current = true
  }, [])

  const inCategory =
    category === ALL ? rows : groups.find(g => g.name === category)?.rows || []
  const shown = sortRows(inCategory, sort)
  const tabs = [ALL].concat(groups.map(g => g.name))

  return (
    <div id='moli-equipment' className='moli-shelf'>
      <aside className='moli-shelf-side'>
        <div className='moli-shelf-heading'>
          <h1>{post?.title}</h1>
          <p aria-live='polite'>共 {shown.length} 件</p>
        </div>
        {groups.length > 0 && (
          <div className='moli-shelf-options' role='group' aria-label='分类'>
            {tabs.map(name => (
              <button
                key={name}
                type='button'
                aria-pressed={name === category}
                onClick={() => setCategory(name)}>
                {name}
              </button>
            ))}
          </div>
        )}
        {hasPrice && (
          <div className='moli-shelf-sort'>
            <div className='moli-shelf-label' id='moli-shelf-sort-label'>
              排序
            </div>
            <div
              className='moli-shelf-options'
              role='group'
              aria-labelledby='moli-shelf-sort-label'>
              {SORTS.map(s => (
                <button
                  key={s.key}
                  type='button'
                  aria-pressed={s.key === sort}
                  onClick={() => setSort(s.key)}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      <div className='min-w-0'>
        {rows.length === 0 ? (
          <EmptyState text='还没有添加装备' />
        ) : (
          <ul className='moli-shelf-grid'>
            {shown.map(row => (
              <ShelfItem key={row.id} settled={settled}>
                <EquipmentCard row={row} onOpen={setOpened} />
              </ShelfItem>
            ))}
          </ul>
        )}
        <PageNotes post={post} />
      </div>

      {opened && <EquipmentDetail row={opened} onClose={close} />}
    </div>
  )
}

const ShelfItem = ({ settled, children }) => {
  const [enter] = useState(() => settled.current)
  return <li className={enter ? 'moli-shelf-enter' : undefined}>{children}</li>
}

const EquipmentCard = ({ row, onOpen }) => {
  const brand = row.props['品牌']
  const price = priceOf(row)
  return (
    <button
      type='button'
      className='moli-shelf-card'
      aria-haspopup='dialog'
      onClick={() => onOpen(row)}>
      <span className='moli-shelf-tile' aria-hidden='true'>
        {row.cover && (
          <LazyImage
            src={thumbOf(row.cover, CARD_IMAGE_WIDTH)}
            width={CARD_IMAGE_WIDTH}
            alt={row.title}
          />
        )}
      </span>
      {brand && <span className='moli-shelf-brand'>{brand}</span>}
      <span className='moli-shelf-line'>
        <span className='moli-shelf-name'>{nameOf(row)}</span>
        {price !== null && (
          <span className='moli-shelf-price'>{formatPrice(price)}</span>
        )}
      </span>
    </button>
  )
}

/**
 * 详情弹窗：大图、价格、规格、简介，有链接时显示「详情」按钮
 * 用原生 dialog 打开，键盘焦点留在弹窗里；挂在 #theme-heo 下面，主题的深色样式照样生效
 */
const EquipmentDetail = ({ row, onClose }) => {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const [root, setRoot] = useState(null)
  const { 规格: spec, 简介: desc, 品牌: brand, 链接: link } = row.props
  const price = priceOf(row)
  const specs = (spec || '')
    .split('·')
    .map(s => s.trim())
    .filter(Boolean)

  useEffect(() => {
    setRoot(document.getElementById('theme-heo') || document.body)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const last = document.activeElement
    if (!dialog.open) dialog.showModal()
    closeRef.current?.focus()
    // 锁住背后的页面；滚动条常驻的电脑上给滚动条留着位置，页面不会左右跳
    const html = document.documentElement
    const { overflow, scrollbarGutter } = html.style
    if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable'
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = overflow
      html.style.scrollbarGutter = scrollbarGutter
      last?.focus?.()
    }
  }, [root])

  if (!root) return null
  return createPortal(
    <dialog
      ref={dialogRef}
      className='moli-shelf-dialog'
      aria-labelledby='moli-shelf-title'
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}
      onClose={onClose}>
      <div className='moli-shelf-scrim' onClick={onClose} />
      <div className='moli-shelf-panel'>
        <div className='moli-shelf-panel-scroll'>
          <div className='moli-shelf-panel-media'>
            {row.cover && <LazyImage src={row.cover} alt={row.title} priority />}
          </div>
          <div className='moli-shelf-panel-body'>
            {brand && <div className='moli-shelf-panel-brand'>{brand}</div>}
            <h2 id='moli-shelf-title'>{nameOf(row)}</h2>
            {price !== null && (
              <div className='moli-shelf-panel-price'>{formatPrice(price)}</div>
            )}
            {specs.length > 0 && (
              <ul className='moli-shelf-chips'>
                {specs.map(s => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
            {desc && <p className='moli-shelf-desc'>{desc}</p>}
            {link && (
              <a
                href={link}
                target='_blank'
                rel='noopener noreferrer'
                className='moli-pill-button self-start'>
                详情
              </a>
            )}
          </div>
        </div>
        <button
          ref={closeRef}
          type='button'
          className='moli-shelf-close'
          aria-label='关闭'
          onClick={onClose}>
          <i className='fas fa-times' />
        </button>
      </div>
    </dialog>,
    root
  )
}

export default EquipmentPage
