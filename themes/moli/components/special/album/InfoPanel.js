import { formatDate, thumbOf } from '../Shared'
import { useEffect, useRef, useState } from 'react'
import { getHistogram, getPalette } from './analyze'
import { THUMB_WIDTH } from './Masonry'

const MODES = [
  { key: 'rgb', label: 'RGB', title: '红绿蓝叠加' },
  { key: 'l', label: '亮度', title: '亮度' },
  { key: 'r', label: '', title: '红', dot: '#ff5a5f' },
  { key: 'g', label: '', title: '绿', dot: '#30c27a' },
  { key: 'b', label: '', title: '蓝', dot: '#4c7dff' }
]
// 深色底用「叠亮」画法（重叠处变亮），浅色底用「正片叠底」（重叠处变深），两种底色上都看得清
const SERIES = {
  dark: {
    rgb: [
      ['r', 'rgba(255, 70, 70, 0.6)'],
      ['g', 'rgba(48, 210, 120, 0.55)'],
      ['b', 'rgba(70, 125, 255, 0.6)']
    ],
    l: [['l', 'rgba(210, 210, 215, 0.85)']],
    r: [['r', 'rgba(255, 70, 70, 0.85)']],
    g: [['g', 'rgba(48, 210, 120, 0.85)']],
    b: [['b', 'rgba(70, 125, 255, 0.85)']]
  },
  light: {
    rgb: [
      ['r', 'rgba(235, 60, 60, 0.55)'],
      ['g', 'rgba(30, 175, 95, 0.55)'],
      ['b', 'rgba(55, 105, 240, 0.55)']
    ],
    l: [['l', 'rgba(80, 80, 92, 0.55)']],
    r: [['r', 'rgba(235, 60, 60, 0.7)']],
    g: [['g', 'rgba(30, 175, 95, 0.7)']],
    b: [['b', 'rgba(55, 105, 240, 0.7)']]
  }
}

// 网站当前是不是黑夜模式（html 上有 dark 类），切换时跟着变
const useDark = () => {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const html = document.documentElement
    const read = () => setDark(html.classList.contains('dark'))
    read()
    const observer = new MutationObserver(read)
    observer.observe(html, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return dark
}

const ratioText = ratio => {
  if (!ratio) return ''
  const shape = ratio > 1.05 ? '竖图' : ratio < 0.95 ? '横图' : '方图'
  const known = [[1, 1], [4, 3], [3, 2], [16, 9], [5, 4], [2, 1]]
  const w2h = ratio > 1 ? ratio : 1 / ratio
  const hit = known.find(([a, b]) => Math.abs(a / b - w2h) < 0.03)
  const text = hit ? (ratio > 1 ? `${hit[1]}:${hit[0]}` : `${hit[0]}:${hit[1]}`) : ''
  return [shape, text].filter(Boolean).join(' ')
}

const LOADING = 'loading'

/**
 * 右侧信息面板（参考 Sooty）：选中照片的预览、主色色块（点一下复制色值）、
 * 相册信息、原图链接、直方图（RGB / 亮度 / 单通道）和亮度统计。
 * 分析结果：LOADING 是还在算，null 是这张图读不到。
 */
const InfoPanel = ({ photo, index, total, ratio, onOpen, onClose }) => {
  const [palette, setPalette] = useState(LOADING)
  const [hist, setHist] = useState(LOADING)
  const [mode, setMode] = useState('rgb')
  const [copied, setCopied] = useState('')
  const canvasRef = useRef(null)
  const dark = useDark()

  useEffect(() => {
    if (!photo) return
    let alive = true
    setPalette(LOADING)
    setHist(LOADING)
    getPalette(photo.src).then(p => alive && setPalette(p))
    getHistogram(photo.src).then(h => alive && setHist(h))
    return () => {
      alive = false
    }
  }, [photo])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !hist || hist === LOADING) return
    const dpr = window.devicePixelRatio || 1
    const W = canvas.clientWidth
    const H = canvas.clientHeight
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, W, H)
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.07)'
    for (let i = 1; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo((W * i) / 4, 0)
      ctx.lineTo((W * i) / 4, H)
      ctx.stroke()
    }
    const series = SERIES[dark ? 'dark' : 'light'][mode]
    // 两端常有大量纯黑纯白，缩放时不算它们，免得中间压扁
    const max = Math.max(1, ...series.flatMap(([k]) => hist[k].slice(2, 254)))
    ctx.globalCompositeOperation = mode !== 'rgb' ? 'source-over' : dark ? 'lighter' : 'multiply'
    series.forEach(([k, color]) => {
      ctx.beginPath()
      ctx.moveTo(0, H)
      hist[k].forEach((v, i) => ctx.lineTo((i / 255) * W, H - Math.min(1, v / max) * H * 0.94))
      ctx.lineTo(W, H)
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    })
  }, [hist, mode, dark])

  // 剪贴板写进去了才说「已复制」；写不进去就把色值显示出来，自己选中复制
  const copy = hex => {
    const show = text => {
      setCopied(text)
      setTimeout(() => setCopied(c => (c === text ? '' : c)), 1800)
    }
    if (!navigator.clipboard) return show(`色值 ${hex}`)
    navigator.clipboard.writeText(hex).then(
      () => show(`已复制 ${hex}`),
      () => show(`色值 ${hex}`)
    )
  }

  if (!photo) {
    return (
      <div className='moli-info is-empty'>
        <i className='far fa-image' />
        <p>单击一张照片，在这里看它的颜色和细节</p>
      </div>
    )
  }

  const { album } = photo
  const pct = v => `${(v * 100).toFixed(1)}%`
  const ready = hist && hist !== LOADING

  return (
    <div className='moli-info'>
      <div className='moli-info-head'>
        <span>
          第 {index + 1} / {total} 张
        </span>
        <button type='button' aria-label='收起照片信息' title='收起' onClick={onClose}>
          <i className='fas fa-xmark' />
        </button>
      </div>

      <button type='button' className='moli-info-preview' onClick={onOpen} aria-label='全屏查看' title='全屏查看'>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbOf(photo.src, THUMB_WIDTH)} alt={album.name} />
      </button>

      {palette ? (
        <div className='moli-info-swatches'>
          {(palette === LOADING ? Array.from({ length: 8 }, () => null) : palette.colors).map((c, i) =>
            c ? (
              <button
                key={c.hex + i}
                type='button'
                style={{ background: c.hex, flexGrow: Math.max(0.6, c.share * 8) }}
                title={`${c.hex}（${Math.round(c.share * 100)}%）点一下复制`}
                aria-label={`复制颜色 ${c.hex}`}
                onClick={() => copy(c.hex)}
              />
            ) : (
              <span key={i} className='is-loading' />
            )
          )}
        </div>
      ) : (
        <p className='moli-info-note'>读不到这张照片的颜色</p>
      )}

      <div className='moli-info-about'>
        <h3 className='moli-info-title'>{album.name}</h3>
        <p className='moli-info-sub'>
          这本相册 {album.photos.length} 张{ratio ? ` · 这张是${ratioText(ratio)}` : ''}
        </p>
        {(album.time || album.location) && (
          <div className='moli-info-chips'>
            {album.time && (
              <span className='moli-info-chip'>
                <i className='far fa-calendar' aria-hidden='true' />
                {formatDate(album.time)}
              </span>
            )}
            {album.location && (
              <span className='moli-info-chip'>
                <i className='fas fa-location-dot' aria-hidden='true' />
                {album.location}
              </span>
            )}
          </div>
        )}
        {album.description && <p className='moli-info-desc'>{album.description}</p>}
        <a className='moli-info-field is-link' href={photo.src} target='_blank' rel='noopener noreferrer'>
          <span>在新标签页打开原图</span>
          <i className='fas fa-arrow-up-right-from-square' aria-hidden='true' />
        </a>
      </div>

      <section>
        <div className='moli-info-row'>
          <h4>直方图</h4>
          <div className='moli-info-modes' role='group' aria-label='直方图通道'>
            {MODES.map(m => (
              <button
                key={m.key}
                type='button'
                aria-pressed={mode === m.key}
                aria-label={m.title}
                title={m.title}
                onClick={() => setMode(m.key)}>
                {m.dot ? <i style={{ background: m.dot }} /> : m.label}
              </button>
            ))}
          </div>
        </div>
        <div className='moli-info-histbox'>
          <div className='moli-info-hist'>
            <canvas ref={canvasRef} />
            {!ready && <span>{hist === LOADING ? '分析中…' : '读不到这张照片'}</span>}
          </div>
          <div className='moli-info-gradient' />
        </div>
        {ready && (
          <>
            <p className='moli-info-clip'>
              <span className={hist.shadows > 0.05 ? 'is-warn' : ''}>近黑像素 {pct(hist.shadows)}</span>
              <span className={hist.highlights > 0.05 ? 'is-warn' : ''}>近白像素 {pct(hist.highlights)}</span>
            </p>
            <dl className='moli-info-stats'>
              <dt>平均亮度</dt>
              <dd>{hist.mean.toFixed(1)}</dd>
              <dt>标准差</dt>
              <dd>{hist.std.toFixed(1)}</dd>
              <dt>中位数</dt>
              <dd>{hist.median}</dd>
            </dl>
          </>
        )}
      </section>

      <div className='moli-info-toast' role='status'>
        {copied && <span>{copied}</span>}
      </div>
    </div>
  )
}

export default InfoPanel
