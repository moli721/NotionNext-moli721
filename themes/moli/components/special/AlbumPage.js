import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getPageCollection } from '../../lib/notionCollection'
import { formatDate, PageNotes, thumbOf } from './Shared'

const GAP = 6
const SIZE = { min: 140, max: 360, step: 10, initial: 220 }
const THUMB_WIDTH = 600
const FULL_WIDTH = 2000

// 按字符串算一个固定的 0~1 伪随机数：每张照片入场时从哪飞进来是固定的
const seeded = (text, salt) => {
  let h = 2166136261 ^ salt
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }
  return ((h >>> 0) % 1000) / 1000
}

/**
 * 相册页（参考 Sooty 图库）：深色面板里一面瀑布流照片墙，上方按相册筛选、拖动调大小，
 * 切换时照片带弹性移到新位置；点开是深色全屏查看，可左右翻、看同一组的缩略图。
 * 数据库每一行是一本相册。字段：名称、照片（文件，可传多张）、简介、日期、地点、排序。
 * 网址带 ?album=<行 id> 时只看这一本。
 */
const AlbumPage = ({ post }) => {
  const router = useRouter()
  const albums = useMemo(
    () =>
      (getPageCollection(post)?.rows || [])
        .map(row => ({
          id: row.id,
          name: row.title,
          photos: row.props['照片'] || [],
          description: row.props['简介'],
          time: row.props['日期'],
          location: row.props['地点']
        }))
        .filter(album => album.name && album.photos.length),
    [post]
  )
  const photos = useMemo(
    () =>
      albums.flatMap(album =>
        album.photos.map((src, i) => ({ key: `${album.id}-${i}`, src, album }))
      ),
    [albums]
  )
  const albumId = albums.some(a => a.id === router.query.album)
    ? router.query.album
    : null
  const current = albums.find(a => a.id === albumId)
  const visible = useMemo(
    () => photos.filter(p => !albumId || p.album.id === albumId),
    [photos, albumId]
  )
  const [size, setSize] = useState(SIZE.initial)
  const [ratios, setRatios] = useState({})
  const [opened, setOpened] = useState(null)
  const close = useCallback(() => setOpened(null), [])

  // 切换相册只改网址里的 album 参数，不重新加载页面
  const choose = id => {
    if (id === albumId) return
    const query = { ...router.query }
    delete query.prefix
    if (id) query.album = id
    else delete query.album
    router.replace({ pathname: router.asPath.split('?')[0], query }, undefined, {
      shallow: true,
      scroll: false
    })
  }

  const tabs = [{ id: null, name: '全部', count: photos.length }].concat(
    albums.map(a => ({ id: a.id, name: a.name, count: a.photos.length }))
  )
  const meta = current
    ? [current.time && formatDate(current.time), current.location, current.description].filter(Boolean)
    : []

  return (
    <div id='moli-album'>
      <div className='moli-gallery-head'>
        <h1>{post?.title}</h1>
        <p>
          {albums.length} 本相册 · {photos.length} 张照片
        </p>
      </div>

      <section className='moli-gallery'>
        <div className='moli-gallery-bar'>
          <div className='moli-gallery-tabs' role='tablist' aria-label='相册'>
            {tabs.map(tab => (
              <button
                key={tab.id || 'all'}
                type='button'
                role='tab'
                aria-selected={tab.id === albumId}
                onClick={() => choose(tab.id)}>
                {tab.name}
                <span>{tab.count}</span>
              </button>
            ))}
          </div>
          <label className='moli-gallery-size'>
            <i className='fas fa-image' aria-hidden='true' />
            <input
              type='range'
              min={SIZE.min}
              max={SIZE.max}
              step={SIZE.step}
              value={size}
              onChange={e => setSize(Number(e.target.value))}
              aria-label='照片大小'
            />
            <i className='fas fa-image is-large' aria-hidden='true' />
          </label>
        </div>
        {meta.length > 0 && <p className='moli-gallery-meta'>{meta.join(' · ')}</p>}

        {photos.length === 0 ? (
          <div className='moli-gallery-empty'>还没有照片</div>
        ) : (
          <Masonry
            photos={photos}
            visible={visible}
            size={size}
            ratios={ratios}
            setRatios={setRatios}
            onOpen={setOpened}
          />
        )}
      </section>

      <PageNotes post={post} />

      {opened !== null && visible[opened] && (
        <Lightbox
          list={visible}
          index={opened}
          ratios={ratios}
          onIndex={setOpened}
          onClose={close}
        />
      )}
    </div>
  )
}

/**
 * 瀑布流：按照片原始比例排到最矮的那一列。所有照片一直在页面里，
 * 位置用 transform 定，换相册、调大小时 CSS 过渡让照片移过去；被筛掉的原地缩小淡出。
 * 第一次排好时，照片从四周带旋转飞进来落位。
 */
const Masonry = ({ photos, visible, size, ratios, setRatios, onOpen }) => {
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
    const cols = Math.max(2, Math.floor((width + GAP) / (size + GAP)))
    const colWidth = (width - GAP * (cols - 1)) / cols
    const heights = new Array(cols).fill(0)
    const boxes = {}
    visible.forEach(photo => {
      let col = 0
      for (let i = 1; i < cols; i++) if (heights[i] < heights[col] - 0.5) col = i
      const h = colWidth * (ratios[photo.key] || 0.75)
      boxes[photo.key] = { x: col * (colWidth + GAP), y: heights[col], w: colWidth, h }
      heights[col] += h + GAP
    })
    Object.assign(lastBox.current, boxes)
    return { boxes, height: Math.max(0, Math.max(...heights) - GAP) }
  }, [width, size, visible, ratios])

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
              className='moli-masonry-item'
              tabIndex={shown ? 0 : -1}
              aria-hidden={!shown}
              aria-label={`查看照片：${photo.album.name}`}
              onClick={() => shown && onOpen(index)}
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

/**
 * 全屏查看：从缩略图的位置放大出来，关掉时缩回去。
 * 上面一排是同一组照片的缩略图，下面是翻页条；键盘左右键翻页、Esc 关闭，手机左右滑动翻页。
 */
const Lightbox = ({ list, index, ratios, onIndex, onClose }) => {
  const photo = list[index]
  const [root, setRoot] = useState(null)
  const [view, setView] = useState({ w: 0, h: 0 })
  const [from, setFrom] = useState(null) // 缩略图相对大图位置的变换
  const [stage, setStage] = useState('start') // start 停在缩略图 → open 放大 → closing 缩回
  const [loaded, setLoaded] = useState({})
  const stripRef = useRef(null)
  const touchX = useRef(null)
  const ratio = ratios[photo.key] || 0.75

  useEffect(() => {
    setRoot(document.getElementById('theme-heo') || document.body)
    const measure = () => setView({ w: window.innerWidth, h: window.innerHeight })
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // 大图的位置：上面留缩略图条，下面留翻页条，两边留翻页按钮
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

  const finish = useCallback(() => {
    if (stage === 'closing') return
    setFrom(transformTo(thumbRect(photo.key), frame))
    setStage('closing')
    setTimeout(() => onClose(), 320)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, frame, photo.key, onClose])

  const go = useCallback(
    step => onIndex((index + step + list.length) % list.length),
    [index, list.length, onIndex]
  )

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
    }
    document.addEventListener('keydown', onKey)
    const html = document.documentElement
    const overflow = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      html.style.overflow = overflow
    }
  }, [finish, go])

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

  if (!root || !frame) return null
  const { album } = photo
  const meta = [album.name, album.time && formatDate(album.time), album.location].filter(Boolean)

  return createPortal(
    <div className={`moli-viewer ${stage === 'open' ? 'is-open' : ''}`} role='dialog' aria-modal='true' aria-label='查看照片'>
      <div className='moli-viewer-scrim' onClick={finish} />

      <div className='moli-viewer-strip' ref={stripRef}>
        {list.map((p, i) => (
          <button
            key={p.key}
            type='button'
            aria-current={i === index}
            aria-label={`第 ${i + 1} 张`}
            onClick={() => onIndex(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbOf(p.src, 200)} alt='' />
          </button>
        ))}
      </div>
      <button type='button' className='moli-viewer-close' aria-label='关闭' onClick={finish}>
        <i className='fas fa-times' />
      </button>

      <div
        className='moli-viewer-photo'
        style={{
          left: frame.x,
          top: frame.y,
          width: frame.w,
          height: frame.h,
          transform: stage === 'open' ? 'none' : from || 'scale(0.92)',
          transition: stage === 'start' ? 'none' : undefined,
          visibility: from ? 'visible' : 'hidden'
        }}
        onTouchStart={e => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={e => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
        }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbOf(photo.src, THUMB_WIDTH)} alt='' className='is-low' />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.key}
          src={thumbOf(photo.src, FULL_WIDTH)}
          alt={album.name}
          className={loaded[photo.key] ? 'is-ready' : ''}
          onLoad={() => setLoaded(prev => ({ ...prev, [photo.key]: true }))}
        />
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
        <span className='moli-viewer-count'>
          {index + 1} / {list.length}
        </span>
        <span className='moli-viewer-meta'>{meta.join(' · ')}</span>
      </div>
    </div>,
    root
  )
}

export default AlbumPage
