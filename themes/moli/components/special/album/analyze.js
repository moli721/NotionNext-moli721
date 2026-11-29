/**
 * 相册照片的像素分析：主色、颜色分类、直方图。
 * Notion 的图片不允许网页读像素，所以走站内的 /_next/image 缩小后再读（同源，可读）。
 * 结果按图片地址缓存，同一张图只分析一次；读不到的图返回 null，下次重试。
 */

const cache = new Map()

export const COLOR_FAMILIES = [
  { key: 'red', name: '红', bg: '#e5484d' },
  { key: 'orange', name: '橙', bg: '#f76b15' },
  { key: 'yellow', name: '黄', bg: '#ffc53d' },
  { key: 'green', name: '绿', bg: '#30a46c' },
  { key: 'cyan', name: '青', bg: '#12a594' },
  { key: 'blue', name: '蓝', bg: '#3e63dd' },
  { key: 'purple', name: '紫', bg: '#8e4ec6' },
  { key: 'pink', name: '粉', bg: '#e93d82' },
  { key: 'mono', name: '黑白', bg: 'linear-gradient(135deg, #111 0 50%, #eee 50%)' }
]

const proxied = (src, size) => `/_next/image?url=${encodeURIComponent(src)}&w=${size}&q=75`

const loadPixels = (src, size) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * scale))
      const h = Math.max(1, Math.round(img.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0, w, h)
      try {
        resolve(ctx.getImageData(0, 0, w, h).data)
      } catch (e) {
        reject(e)
      }
    }
    img.onerror = reject
    img.src = proxied(src, size)
  })

// 成功的结果留着；失败的不留，下次再来时重新分析。失败返回 null
const once = (key, make) => {
  if (!cache.has(key)) {
    cache.set(
      key,
      make().catch(() => {
        cache.delete(key)
        return null
      })
    )
  }
  return cache.get(key)
}

const toHex = ({ r, g, b }) =>
  '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

const toHsl = ({ r, g, b }) => {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (!d) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  let h
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return { h: (h * 60 + 360) % 360, s, l }
}

const familyOf = color => {
  const { h, s, l } = toHsl(color)
  if (s < 0.18 || l < 0.1 || l > 0.93) return 'mono'
  if (h < 12 || h >= 345) return 'red'
  if (h < 40) return 'orange'
  if (h < 68) return 'yellow'
  if (h < 165) return 'green'
  if (h < 200) return 'cyan'
  if (h < 255) return 'blue'
  if (h < 295) return 'purple'
  return 'pink'
}

// 简单的 k-means：把 64 像素小图的颜色聚成 8 类，按占比从大到小
const kmeans = (data, k = 8) => {
  const points = []
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 128) points.push([data[i], data[i + 1], data[i + 2]])
  }
  if (!points.length) return []
  const sorted = [...points].sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]))
  let centers = Array.from({ length: k }, (_, i) => [
    ...sorted[Math.floor(((i + 0.5) / k) * sorted.length)]
  ])
  let counts = new Array(k).fill(0)
  for (let round = 0; round < 8; round++) {
    const sums = centers.map(() => [0, 0, 0])
    counts = new Array(k).fill(0)
    for (const p of points) {
      let best = 0
      let bestD = Infinity
      for (let c = 0; c < centers.length; c++) {
        const d = (p[0] - centers[c][0]) ** 2 + (p[1] - centers[c][1]) ** 2 + (p[2] - centers[c][2]) ** 2
        if (d < bestD) {
          bestD = d
          best = c
        }
      }
      sums[best][0] += p[0]
      sums[best][1] += p[1]
      sums[best][2] += p[2]
      counts[best]++
    }
    centers = centers.map((c, i) => (counts[i] ? sums[i].map(v => v / counts[i]) : c))
  }
  return centers
    .map((c, i) => ({ r: c[0], g: c[1], b: c[2], share: counts[i] / points.length }))
    .filter(c => c.share > 0)
    .sort((a, b) => b.share - a.share)
    .map(c => ({ ...c, hex: toHex(c), family: familyOf(c) }))
}

/**
 * 主色：[{ hex, share, family }]（最多 8 个）和这张图属于哪些颜色类（占比 ≥ 12%）
 */
export const getPalette = src =>
  once(`p:${src}`, async () => {
    const colors = kmeans(await loadPixels(src, 64))
    const weight = {}
    colors.forEach(c => (weight[c.family] = (weight[c.family] || 0) + c.share))
    const chromatic = 1 - (weight.mono || 0)
    const families = Object.keys(weight).filter(f =>
      f === 'mono' ? weight.mono >= 0.6 : weight[f] >= 0.12 || weight[f] / chromatic >= 0.35
    )
    return { colors, families }
  })

/**
 * 直方图：r、g、b、亮度各 256 档的像素数，以及亮度的平均、标准差、中位数和近黑、近白像素的比例
 */
export const getHistogram = src =>
  once(`h:${src}`, async () => {
    const data = await loadPixels(src, 256)
    const r = new Array(256).fill(0)
    const g = new Array(256).fill(0)
    const b = new Array(256).fill(0)
    const l = new Array(256).fill(0)
    let n = 0
    let sum = 0
    let sumSq = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue
      const y = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2])
      r[data[i]]++
      g[data[i + 1]]++
      b[data[i + 2]]++
      l[y]++
      sum += y
      sumSq += y * y
      n++
    }
    let acc = 0
    let median = 0
    for (let i = 0; i < 256; i++) {
      acc += l[i]
      if (acc >= n / 2) {
        median = i
        break
      }
    }
    const mean = sum / n
    return {
      r,
      g,
      b,
      l,
      mean,
      std: Math.sqrt(Math.max(0, sumSq / n - mean * mean)),
      median,
      shadows: (l[0] + l[1] + l[2] + l[3]) / n,
      highlights: (l[252] + l[253] + l[254] + l[255]) / n
    }
  })
