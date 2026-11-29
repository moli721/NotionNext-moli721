import { thumbOf } from '../Shared'
import { useEffect, useMemo, useRef, useState } from 'react'

export const THUMB_WIDTH = 600
// 排在前面的这些张马上加载，后面的快滚到时再加载
const EAGER = 12

// 按字符串算一个固定的 0~1 伪随机数：每张照片入场时从哪飞进来是固定的
export const seeded = (text, salt) => {
  let h = 2166136261 ^ salt
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }
  return ((h >>> 0) % 1000) / 1000
}

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * 照片墙：瀑布流按原始比例排到最矮的一列，方格布局统一裁成正方形。
 * 所有照片一直在页面里，位置用 transform 定，筛选、调大小、换布局时 CSS 过渡让照片弹性移过去；
 * 被筛掉的原地缩小淡出。第一次排好时，照片从四周带旋转飞进来落位（系统要求减少动效时直接落位）。
 * selecting 为真（信息面板开着）时单击是选中、双击才打开；否则单击直接打开。
 * 键盘：Tab 进到照片墙只停一次，左右键按画面顺序换照片，回车或空格全屏查看。
 */
const Masonry = ({
  photos,
  visible,
  layout,
  size,
  gap,
  ratios,
  setRatios,
  selectedKey,
  selecting,
  onSelect,
  onOpen
}) => {
  const boxRef = useRef(null)
  const lastBox = useRef({})
  const pending = useRef({})
  const flushTimer = useRef(0)
  const [width, setWidth] = useState(0)
  const [phase, setPhase] = useState(() => (reducedMotion() ? 'idle' : 'init')) // init 散开 → enter 落位（错开）→ idle
  const [focusKey, setFocusKey] = useState(null)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width))
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      clearTimeout(flushTimer.current)
    }
  }, [])

  const { boxes, height } = useMemo(() => {
    if (!width) return { boxes: {}, height: 0 }
    // 手机上照片调大时允许一列，调小时最多三列
    const minCols = width < 520 && size >= 240 ? 1 : 2
    const cols = Math.max(minCols, Math.floor((width + gap) / (size + gap)))
    const colWidth = (width - gap * (cols - 1)) / cols
    const heights = new Array(cols).fill(0)
    const boxes = {}
    visible.forEach((photo, i) => {
      let col = 0
      if (layout === 'grid') col = i % cols
      else for (let c = 1; c < cols; c++) if (heights[c] < heights[col] - 0.5) col = c
      const h = layout === 'grid' ? colWidth : colWidth * (ratios[photo.key] || 0.75)
      boxes[photo.key] = { x: col * (colWidth + gap), y: heights[col], w: colWidth, h }
      heights[col] += h + gap
    })
    Object.assign(lastBox.current, boxes)
    return { boxes, height: Math.max(0, Math.max(...heights) - gap) }
  }, [width, size, gap, layout, visible, ratios])

  useEffect(() => {
    if (!width || phase !== 'init') return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase('enter'))
    })
    return () => cancelAnimationFrame(frame)
  }, [width, phase])

  useEffect(() => {
    if (phase !== 'enter') return
    const timer = setTimeout(() => setPhase('idle'), 1300)
    return () => clearTimeout(timer)
  }, [phase])

  // 图片陆续加载完才知道比例：攒一小会儿一起更新，照片墙不会一张一张地跳
  const addRatio = (key, ratio) => {
    pending.current[key] = ratio
    if (flushTimer.current) return
    flushTimer.current = setTimeout(() => {
      flushTimer.current = 0
      const batch = pending.current
      pending.current = {}
      setRatios(prev => {
        const changed = Object.keys(batch).filter(k => Math.abs((prev[k] || 0) - batch[k]) >= 0.01)
        if (!changed.length) return prev
        const next = { ...prev }
        changed.forEach(k => (next[k] = batch[k]))
        return next
      })
    }, 80)
  }

  const order = useMemo(() => new Map(visible.map((p, i) => [p.key, i])), [visible])
  const tabbable = [focusKey, selectedKey].find(k => k && order.has(k)) || visible[0]?.key

  const onKeyDown = e => {
    const index = order.get(e.target.dataset?.photo)
    if (index === undefined) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onOpen(index)
      return
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    let next = null
    if (step) next = Math.max(0, Math.min(visible.length - 1, index + step))
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = visible.length - 1
    if (next === null) return
    e.preventDefault()
    const photo = visible[next]
    boxRef.current?.querySelector(`[data-photo="${photo.key}"]`)?.focus()
    if (selecting) onSelect(photo.key)
  }

  return (
    <div
      ref={boxRef}
      className={`moli-masonry ${phase !== 'idle' ? 'is-intro' : ''}`}
      style={{ height }}
      role='group'
      aria-label='照片'
      onKeyDown={onKeyDown}>
      {width > 0 &&
        photos.map(photo => {
          const index = order.get(photo.key)
          const shown = index !== undefined
          const box = boxes[photo.key] || lastBox.current[photo.key]
          if (!box) return null
          let transform = `translate3d(${box.x}px, ${box.y}px, 0)`
          if (phase === 'init') {
            const dx = (seeded(photo.key, 1) - 0.5) * width * 0.4
            const dy = 100 + seeded(photo.key, 2) * 220
            const turn = (seeded(photo.key, 3) - 0.5) * 24
            transform = `translate3d(${box.x + dx}px, ${box.y + dy}px, 0) rotate(${turn}deg) scale(0.6)`
          } else if (!shown) {
            transform += ' scale(0.8)'
          }
          return (
            <button
              key={photo.key}
              type='button'
              data-photo={photo.key}
              className={`moli-masonry-item ${selectedKey === photo.key ? 'is-selected' : ''}`}
              tabIndex={shown && photo.key === tabbable ? 0 : -1}
              aria-hidden={!shown}
              aria-pressed={selecting ? selectedKey === photo.key : undefined}
              aria-label={shown ? `${photo.album.name}，第 ${index + 1} 张` : undefined}
              title={selecting && shown ? '单击看信息，双击全屏' : undefined}
              onFocus={() => setFocusKey(photo.key)}
              onClick={e => {
                if (!shown) return
                if (!selecting) return onOpen(index)
                e.currentTarget.focus({ preventScroll: true })
                onSelect(photo.key)
              }}
              onDoubleClick={() => shown && onOpen(index)}
              style={{
                width: box.w,
                height: box.h,
                transform,
                opacity: phase !== 'init' && shown ? 1 : 0,
                pointerEvents: shown ? 'auto' : 'none',
                transitionDelay: phase === 'enter' ? `${Math.min(index || 0, 30) * 16}ms` : '0ms'
              }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbOf(photo.src, THUMB_WIDTH)}
                alt=''
                loading={shown && index < EAGER ? 'eager' : 'lazy'}
                decoding='async'
                draggable={false}
                onLoad={e => {
                  const img = e.currentTarget
                  if (img.naturalWidth) addRatio(photo.key, img.naturalHeight / img.naturalWidth)
                }}
              />
            </button>
          )
        })}
    </div>
  )
}

export default Masonry
