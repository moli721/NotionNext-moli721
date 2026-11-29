import { thumbOf } from '../Shared'
import { useEffect, useMemo, useRef, useState } from 'react'

export const THUMB_WIDTH = 600

// 按字符串算一个固定的 0~1 伪随机数：每张照片入场时从哪飞进来是固定的
export const seeded = (text, salt) => {
  let h = 2166136261 ^ salt
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }
  return ((h >>> 0) % 1000) / 1000
}

/**
 * 照片墙：瀑布流按原始比例排到最矮的一列，方格布局统一裁成正方形。
 * 所有照片一直在页面里，位置用 transform 定，筛选、调大小、换布局时 CSS 过渡让照片弹性移过去；
 * 被筛掉的原地缩小淡出。第一次排好时，照片从四周带旋转飞进来落位。
 * selecting 为真（信息面板开着）时单击是选中、双击才打开；否则单击直接打开。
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
  const [width, setWidth] = useState(0)
  const [phase, setPhase] = useState('init') // init 散开 → enter 落位（错开）→ idle

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width))
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { boxes, height } = useMemo(() => {
    if (!width) return { boxes: {}, height: 0 }
    const cols = Math.max(2, Math.floor((width + gap) / (size + gap)))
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
    const timer = setTimeout(() => setPhase('idle'), 1600)
    return () => clearTimeout(timer)
  }, [phase])

  const order = useMemo(() => new Map(visible.map((p, i) => [p.key, i])), [visible])

  return (
    <div ref={boxRef} className='moli-masonry' style={{ height }}>
      {width > 0 &&
        photos.map(photo => {
          const index = order.get(photo.key)
          const shown = index !== undefined
          const box = boxes[photo.key] || lastBox.current[photo.key]
          if (!box) return null
          let transform = `translate3d(${box.x}px, ${box.y}px, 0)`
          if (phase === 'init') {
            const dx = (seeded(photo.key, 1) - 0.5) * width * 0.8
            const dy = 160 + seeded(photo.key, 2) * 360
            const turn = (seeded(photo.key, 3) - 0.5) * 36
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
              tabIndex={shown ? 0 : -1}
              aria-hidden={!shown}
              aria-pressed={selecting ? selectedKey === photo.key : undefined}
              aria-label={`照片：${photo.album.name}`}
              onClick={() => {
                if (!shown) return
                if (selecting) onSelect(photo.key)
                else onOpen(index)
              }}
              onDoubleClick={() => shown && onOpen(index)}
              style={{
                width: box.w,
                height: box.h,
                transform,
                opacity: phase !== 'init' && shown ? 1 : 0,
                pointerEvents: shown ? 'auto' : 'none',
                transitionDelay: phase === 'enter' ? `${Math.min(index || 0, 40) * 22}ms` : '0ms'
              }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbOf(photo.src, THUMB_WIDTH)}
                alt=''
                decoding='async'
                draggable={false}
                onLoad={e => {
                  const img = e.currentTarget
                  if (!img.naturalWidth) return
                  const ratio = img.naturalHeight / img.naturalWidth
                  setRatios(prev =>
                    Math.abs((prev[photo.key] || 0) - ratio) < 0.01
                      ? prev
                      : { ...prev, [photo.key]: ratio }
                  )
                }}
              />
            </button>
          )
        })}
    </div>
  )
}

export default Masonry
