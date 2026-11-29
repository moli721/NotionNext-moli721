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
      ['r', 'rgba(255, 70, 70, 0.75)'],
      ['g', 'rgba(48, 210, 120, 0.7)'],
      ['b', 'rgba(70, 125, 255, 0.75)']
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

/**
 * 右侧信息面板（参考 Sooty）：选中照片的预览、主色色块（点一下复制色值）、
 * 相册信息、原图链接、直方图（RGB / 亮度 / 单通道）和亮度统计。
 */
const InfoPanel = ({ photo, index, total, ratio, onOpen }) => {
  const [palette, setPalette] = useState(null)
  const [hist, setHist] = useState(null)
  const [mode, setMode] = useState('rgb')
  const [copied, setCopied] = useState('')
  const canvasRef = useRef(null)
  const dark = useDark()

  useEffect(() => {
    if (!photo) return
    let alive = true
    setPalette(null)
    setHist(null)
    getPalette(photo.src).then(p => alive && setPalette(p))
    getHistogram(photo.src).then(h => alive && setHist(h))
    return () => {
      alive = false
    }
  }, [photo])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !hist) return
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

  const copy = hex => {
    navigator.clipboard?.writeText(hex).catch(() => {})
    setCopied(hex)
    setTimeout(() => setCopied(c => (c === hex ? '' : c)), 1500)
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

  return (
    <div className='moli-info'>
      <button type='button' className='moli-info-preview' onClick={onOpen} title='全屏查看'>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbOf(photo.src, THUMB_WIDTH)} alt={album.name} />
      </button>

      <div className='moli-info-swatches'>
        {(palette?.colors || Array.from({ length: 8 }, () => null)).map((c, i) =>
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

      <div>
        <h3 className='moli-info-title'>{album.name}</h3>
        <p className='moli-info-sub'>
          第 {index + 1} / {total} 张{ratio ? ` · ${ratioText(ratio)}` : ''}
        </p>
      </div>

      {album.time && (
        <section>
          <h4>日期</h4>
          <span className='moli-info-chip'>
            <i className='far fa-calendar' />
            {formatDate(album.time)}
          </span>
        </section>
      )}
      {album.location && (
        <section>
          <h4>地点</h4>
          <span className='moli-info-chip'>
            <i className='fas fa-location-dot' />
            {album.location}
          </span>
        </section>
      )}
      {album.description && (
        <section>
          <h4>简介</h4>
          <p className='moli-info-field'>{album.description}</p>
        </section>
      )}
      <section>
        <h4>原图</h4>
        <a className='moli-info-field is-link' href={photo.src} target='_blank' rel='noopener noreferrer'>
          <span>在新标签页打开原图</span>
          <i className='fas fa-arrow-up-right-from-square' />
        </a>
      </section>

      <section>
        <div className='moli-info-row'>
          <h4>直方图</h4>
          <div className='moli-info-modes' role='radiogroup' aria-label='直方图通道'>
            {MODES.map(m => (
              <button
                key={m.key}
                type='button'
                role='radio'
                aria-checked={mode === m.key}
                title={m.title}
                onClick={() => setMode(m.key)}>
                {m.dot ? <i style={{ background: m.dot }} /> : m.label}
              </button>
            ))}
          </div>
        </div>
        <div className='moli-info-hist'>
          <canvas ref={canvasRef} />
          {!hist && <span>分析中…</span>}
        </div>
        <div className='moli-info-gradient' />
        {hist && (
          <>
            <p className={`moli-info-clip ${hist.shadows > 0.05 ? 'is-warn' : ''}`}>暗部溢出 {pct(hist.shadows)}</p>
            <p className={`moli-info-clip ${hist.highlights > 0.05 ? 'is-warn' : ''}`}>高光溢出 {pct(hist.highlights)}</p>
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

      {copied && <div className='moli-info-toast'>已复制 {copied}</div>}
    </div>
  )
}

export default InfoPanel
