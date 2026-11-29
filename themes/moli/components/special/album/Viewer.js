import { formatDate, thumbOf } from '../Shared'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { THUMB_WIDTH } from './Masonry'

const FULL_WIDTH = 2000
const ZOOM = 2.5
const CLOSE_MS = 450 // 和 .moli-viewer-photo 的过渡时间一致

/**
 * 全屏查看：从缩略图的位置放大出来，关掉时缩回去。
 * 上面一排是同一组照片的缩略图，下面是页码、相册信息和放大按钮；
 * 双击照片放大，放大后移动鼠标看细节，手机上用手指拖；键盘左右键翻页、Esc 关闭，手机左右滑动翻页。
 * 用原生 dialog 打开：键盘焦点留在里面，关闭后回到原来的照片上。
 */
const Viewer = ({ list, index, ratios, onIndex, onClose }) => {
  const photo = list[index]
  const [root, setRoot] = useState(null)
  const [view, setView] = useState({ w: 0, h: 0 })
  const [from, setFrom] = useState(null) // 缩略图相对大图位置的变换
  const [stage, setStage] = useState('start') // start 停在缩略图 → open 放大 → closing 缩回
  const [loaded, setLoaded] = useState({})
  const [zoom, setZoom] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const stripRef = useRef(null)
  const touch = useRef(null)
  const ratio = ratios[photo.key] || 0.75

  useEffect(() => {
    setRoot(document.getElementById('theme-heo') || document.body)
    const measure = () => setView({ w: window.innerWidth, h: window.innerHeight })
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // 大图的位置：上面留缩略图条，下面留工具条，两边留翻页按钮
  const frame = useMemo(() => {
    if (!view.w) return null
    const side = view.w < 640 ? 12 : 88
    const maxW = view.w - side * 2
    const maxH = view.h - 96 - 84
    const w = Math.min(maxW, maxH / ratio)
    const h = w * ratio
    return { x: (view.w - w) / 2, y: 96 + (maxH - h) / 2, w, h }
  }, [view, ratio])

  const thumbRect = key => {
    const el = document.querySelector(`[data-photo="${key}"]`)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return r.bottom > 0 && r.top < window.innerHeight ? r : null
  }
  const transformTo = (rect, f) =>
    rect && f
      ? `translate(${rect.left - f.x}px, ${rect.top - f.y}px) scale(${rect.width / f.w}, ${rect.height / f.h})`
      : 'scale(0.92)'

  // 打开：先不带过渡停在缩略图的位置，下一帧再放大到中间
  useEffect(() => {
    if (!frame || from) return
    setFrom(transformTo(thumbRect(photo.key), frame))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame])
  useEffect(() => {
    if (stage !== 'start' || !from) return
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setStage('open'))
    })
    return () => cancelAnimationFrame(raf)
  }, [stage, from])

  // 关闭：照片墙上对应的那张不在屏幕里时先滚过去，再缩回它的位置；过渡走完才卸载
  const finish = useCallback(() => {
    if (stage === 'closing') return
    setZoom(false)
    if (!thumbRect(photo.key)) {
      document.querySelector(`[data-photo="${photo.key}"]`)?.scrollIntoView({ block: 'center' })
    }
    setFrom(transformTo(thumbRect(photo.key), frame))
    setStage('closing')
    setTimeout(() => onClose(), CLOSE_MS)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, frame, photo.key, onClose])

  const go = useCallback(
    step => {
      setZoom(false)
      onIndex((index + step + list.length) % list.length)
    },
    [index, list.length, onIndex]
  )

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [go])

  // 打开时把焦点放到关闭按钮，锁住背后的页面；滚动条常驻的电脑上给滚动条留着位置，页面不会左右跳
  const ready = !!(root && frame)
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
  }, [ready])

  // 预读前后两张大图，翻页时不用等
  useEffect(() => {
    ;[index - 1, index + 1].forEach(i => {
      const p = list[(i + list.length) % list.length]
      if (p) new Image().src = thumbOf(p.src, FULL_WIDTH)
    })
    stripRef.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [index, list])

  const pointAt = e => {
    const r = e.currentTarget.getBoundingClientRect()
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`)
  }

  // 手机：没放大时左右滑翻页；放大后手指拖着看细节（照片跟着手指走）
  const onTouchStart = e => {
    const t = e.touches[0]
    const [ox, oy] = origin.split(' ').map(parseFloat)
    touch.current = { x: t.clientX, y: t.clientY, ox, oy }
  }
  const onTouchMove = e => {
    if (!zoom || !touch.current) return
    const t = e.touches[0]
    const r = e.currentTarget.getBoundingClientRect()
    const clamp = v => Math.max(0, Math.min(100, v))
    const x = clamp(touch.current.ox - ((t.clientX - touch.current.x) / (r.width * (ZOOM - 1))) * 100)
    const y = clamp(touch.current.oy - ((t.clientY - touch.current.y) / (r.height * (ZOOM - 1))) * 100)
    setOrigin(`${x}% ${y}%`)
  }
  const onTouchEnd = e => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.x
    touch.current = null
    if (Math.abs(dx) > 50 && !zoom) go(dx < 0 ? 1 : -1)
  }

  if (!ready) return null
  const { album } = photo
  const meta = [album.name, album.time && formatDate(album.time), album.location].filter(Boolean)

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`moli-viewer ${stage === 'open' ? 'is-open' : ''}`}
      aria-label='查看照片'
      onCancel={e => {
        e.preventDefault()
        finish()
      }}>
      <div className='moli-viewer-scrim' onClick={finish} />
      <button ref={closeRef} type='button' className='moli-viewer-close' aria-label='关闭' onClick={finish}>
        <i className='fas fa-times' />
      </button>

      <div className='moli-viewer-strip' ref={stripRef}>
        {list.map((p, i) => (
          <button
            key={p.key}
            type='button'
            aria-current={i === index}
            aria-label={`第 ${i + 1} 张`}
            onClick={() => {
              setZoom(false)
              onIndex(i)
            }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbOf(p.src, 200)} alt='' loading='lazy' />
          </button>
        ))}
      </div>

      <div
        className={`moli-viewer-photo ${zoom ? 'is-zoomed' : ''}`}
        style={{
          left: frame.x,
          top: frame.y,
          width: frame.w,
          height: frame.h,
          transform: stage === 'open' ? 'none' : from || 'scale(0.92)',
          transition: stage === 'start' ? 'none' : undefined,
          visibility: from ? 'visible' : 'hidden'
        }}
        onDoubleClick={e => {
          pointAt(e)
          setZoom(z => !z)
        }}
        onMouseMove={e => zoom && pointAt(e)}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}>
        <div
          className='moli-viewer-zoom'
          style={{ transform: zoom ? `scale(${ZOOM})` : 'none', transformOrigin: origin }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbOf(photo.src, THUMB_WIDTH)} alt='' className='is-low' draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={photo.key}
            src={thumbOf(photo.src, FULL_WIDTH)}
            alt={album.name}
            draggable={false}
            className={loaded[photo.key] ? 'is-ready' : ''}
            onLoad={() => setLoaded(prev => ({ ...prev, [photo.key]: true }))}
          />
        </div>
      </div>

      {list.length > 1 && (
        <>
          <button type='button' className='moli-viewer-nav is-prev' aria-label='上一张' onClick={() => go(-1)}>
            <i className='fas fa-chevron-left' />
          </button>
          <button type='button' className='moli-viewer-nav is-next' aria-label='下一张' onClick={() => go(1)}>
            <i className='fas fa-chevron-right' />
          </button>
        </>
      )}

      <div className='moli-viewer-bar'>
        <p className='moli-viewer-info' aria-live='polite'>
          <span className='moli-viewer-count'>
            {index + 1} / {list.length}
          </span>
          <span className='moli-viewer-meta'>{meta.join(' · ')}</span>
        </p>
        <button
          type='button'
          className='moli-viewer-tool'
          title={zoom ? '回到整张照片' : '放大到 250%（也可以双击照片）'}
          onClick={() => {
            setOrigin('50% 50%')
            setZoom(z => !z)
          }}>
          <i className={`fas ${zoom ? 'fa-compress' : 'fa-magnifying-glass-plus'}`} aria-hidden='true' />
          <span>{zoom ? '适应屏幕' : '放大'}</span>
        </button>
      </div>
    </dialog>,
    root
  )
}

export default Viewer
