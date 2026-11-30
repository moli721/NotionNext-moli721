import { siteConfig } from '@/lib/config'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const PROBE_MAX = 50 // 最多提前试读这么多首的时长，歌单很长时不全部试
const NO_LINES = []

export const fmt = t =>
  Number.isFinite(t) && t >= 0
    ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
    : '--:--'

const metingUrl = ({ server, type, id }) =>
  siteConfig(
    'MUSIC_PLAYER_METING_API',
    'https://api.i-meto.com/meting/api?server=:server&type=:type&id=:id&r=:r'
  )
    .replace(':server', server)
    .replace(':type', type)
    .replace(':id', id)
    .replace(':r', Math.random())

// 网易云的播放地址用官方外链：公共接口的服务器在国外，拿不到国内能播的地址
const songSrc = (server, song) => {
  const id = song.url?.match(/[?&]id=(\d+)/)?.[1]
  return server === 'netease' && id
    ? `https://music.163.com/song/media/outer/url?id=${id}.mp3`
    : song.url
}

// 封面换尺寸：网易云是 param=300y300，QQ 音乐是 R300x300
export const coverAt = (url, px) =>
  url
    ?.replace(/param=\d+y\d+/, `param=${px}y${px}`)
    .replace(/R\d+x\d+/, `R${px}x${px}`)

const CREDIT =
  /^(作词|作曲|编曲|制作人|制作|词|曲|混音|母带|和声|吉他|贝斯|鼓|录音|监制|出品|发行|企划|统筹|OP|SP|Lyricist|Composer|Arranger|Producer|Lyrics|Music)\s*[:：]/i

/**
 * 解析 LRC 歌词。作词作曲这类署名行不显示；
 * 同一时间的第二行当翻译，「英文 (中文)」写在一行的也拆成原文和翻译
 */
export const parseLrc = text => {
  const map = new Map()
  ;(text || '').split(/\r?\n/).forEach(line => {
    const tags = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]
    const body = line.replace(/\[[^\]]*\]/g, '').trim()
    if (!tags.length || !body || CREDIT.test(body)) return
    tags.forEach(tag => {
      const t = Number(tag[1]) * 60 + Number(tag[2])
      const key = t.toFixed(2)
      if (map.has(key)) {
        map.get(key).tr = body
        return
      }
      const split = body.match(
        /^(.*[A-Za-z].*?)\s*[(（]([^()（）]*[一-龥][^()（）]*)[)）]\s*$/
      )
      map.set(key, split ? { t, text: split[1], tr: split[2] } : { t, text: body, tr: '' })
    })
  })
  return [...map.values()].sort((a, b) => a.t - b.t)
}

// 从封面取三个主色，给背景用；封面不许读像素时返回 null
const readPalette = url =>
  new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onerror = () => resolve(null)
    img.onload = () => {
      try {
        const size = 28
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, size, size)
        const data = ctx.getImageData(0, 0, size, size).data
        const boxes = {}
        for (let p = 0; p < data.length; p += 4) {
          const key = `${data[p] >> 5},${data[p + 1] >> 5},${data[p + 2] >> 5}`
          const box = boxes[key] || (boxes[key] = { n: 0, r: 0, g: 0, b: 0 })
          box.n++
          box.r += data[p]
          box.g += data[p + 1]
          box.b += data[p + 2]
        }
        const ranked = Object.values(boxes)
          .map(box => {
            const r = box.r / box.n
            const g = box.g / box.n
            const b = box.b / box.n
            const max = Math.max(r, g, b)
            const sat = max ? (max - Math.min(r, g, b)) / max : 0
            return { r, g, b, score: box.n * (0.35 + sat) * (max < 25 ? 0.3 : 1) }
          })
          .sort((a, b) => b.score - a.score)
        const picked = []
        for (const c of ranked) {
          if (picked.every(q => Math.hypot(q.r - c.r, q.g - c.g, q.b - c.b) > 70)) picked.push(c)
          if (picked.length === 3) break
        }
        while (picked.length < 3) picked.push(picked[picked.length - 1] || { r: 110, g: 115, b: 130 })
        resolve(picked.map(c => `rgb(${c.r | 0}, ${c.g | 0}, ${c.b | 0})`))
      } catch (e) {
        resolve(null)
      }
    }
    img.src = url
  })

// 只读这首歌的时长；网易云不给外链的会员歌在这里就会报错（电脑上）
const probe = src =>
  new Promise(resolve => {
    const audio = new Audio()
    audio.preload = 'metadata'
    let done = false
    const end = result => {
      if (done) return
      done = true
      audio.removeAttribute('src')
      audio.load()
      resolve(result)
    }
    // 手机上网易云对会员歌给 30 秒试听片段，标成试听
    audio.onloadedmetadata = () => end({ dur: audio.duration, preview: audio.duration <= 31 })
    audio.onerror = () => end({ bad: true })
    setTimeout(() => end({}), 12000)
    audio.src = src
  })

/**
 * 音乐馆的播放器：读歌单、播放、歌词、封面主色都在这里，页面和全屏歌词共用一份
 */
export const useMusicPlayer = source => {
  const audioRef = useRef(null)
  const songsRef = useRef([])
  const wantPlay = useRef(false) // 访客按过播放后，切歌才自动播
  const [songs, setSongs] = useState([])
  const [status, setStatus] = useState('loading')
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(NaN)
  const [lyrics, setLyrics] = useState({ key: null, lines: [] })
  const [cover, setCover] = useState('')
  const [colors, setColors] = useState(null)
  const [notice, setNotice] = useState('')
  songsRef.current = songs
  const current = songs[index]

  const say = useCallback(text => setNotice(text), [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 2800)
    return () => clearTimeout(timer)
  }, [notice])

  const nextGood = useCallback((from, dir) => {
    const list = songsRef.current
    for (let n = 1; n <= list.length; n++) {
      const k = (((from + dir * n) % list.length) + list.length) % list.length
      if (!list[k].bad) return k
    }
    return from
  }, [])

  // 播放器本体：离开页面就停
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audioRef.current = audio
    const onTime = () => setTime(audio.currentTime)
    const onDuration = () => setDuration(audio.duration)
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('durationchange', onDuration)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    return () => {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('durationchange', onDuration)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audioRef.current = null
    }
  }, [])

  // 读歌单
  const sourceKey = source ? `${source.server}/${source.type}/${source.id}` : ''
  useEffect(() => {
    if (!source) return
    let alive = true
    wantPlay.current = false
    audioRef.current?.pause()
    setStatus('loading')
    setSongs([])
    setIndex(0)
    fetch(metingUrl(source))
      .then(res => res.json())
      .then(list => {
        if (!alive) return
        if (!Array.isArray(list) || list.length === 0) {
          setStatus('failed')
          return
        }
        setSongs(
          list.map((s, k) => ({
            key: `${k}-${s.url}`,
            name: s.title || s.name,
            artist: s.author || s.artist,
            src: songSrc(source.server, s),
            pic: s.pic || s.cover,
            lrc: s.lrc,
            dur: NaN,
            bad: false
          }))
        )
        setStatus('ready')
      })
      .catch(() => alive && setStatus('failed'))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey])

  // 在后台逐首试读时长，顺便认出放不了的会员歌
  useEffect(() => {
    if (status !== 'ready') return
    let alive = true
    const run = async () => {
      const list = songsRef.current
      for (let k = 0; k < Math.min(list.length, PROBE_MAX); k++) {
        const result = await probe(list[k].src)
        if (!alive) return
        setSongs(prev => prev.map((s, i) => (i === k ? { ...s, ...result } : s)))
      }
    }
    run()
    return () => {
      alive = false
    }
  }, [status, sourceKey])

  // 还没开始听时，第一首是放不了或只能试听的会员歌，就换成第一首能完整播放的
  useEffect(() => {
    if (wantPlay.current || !(current?.bad || current?.preview)) return
    const full = songs.findIndex(s => !s.bad && !s.preview && Number.isFinite(s.dur))
    const k = full >= 0 ? full : current.bad ? nextGood(index, 1) : index
    if (k !== index) setIndex(k)
  }, [songs, current?.bad, current?.preview, index, nextGood])

  // 换歌：换播放地址、歌词、大封面和主色
  const currentKey = current?.key
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !current) return
    let alive = true
    audio.src = current.src
    setTime(0)
    setDuration(current.dur)
    if (wantPlay.current) audio.play().catch(() => {})

    setLyrics({ key: current.key, lines: [], loading: true })
    if (current.lrc) {
      fetch(current.lrc)
        .then(res => res.text())
        .then(text => alive && setLyrics({ key: current.key, lines: parseLrc(text) }))
        .catch(() => alive && setLyrics({ key: current.key, lines: [] }))
    } else {
      setLyrics({ key: current.key, lines: [] })
    }

    // 公共接口给的封面地址会跳转到真实图片，跳转后的地址才能换成大图
    setCover(current.pic)
    fetch(current.pic)
      .then(res => res.url || current.pic)
      .catch(() => current.pic)
      .then(url => {
        if (!alive) return
        setCover(coverAt(url, 800))
        readPalette(coverAt(url, 100)).then(c => alive && c && setColors(c))
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey])

  // 播放出错：多半是会员歌，标出来并跳到下一首能放的
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onError = () => {
      if (!audio.getAttribute('src')) return
      const song = songsRef.current[index]
      if (!song) return
      setSongs(prev => prev.map((s, i) => (i === index ? { ...s, bad: true } : s)))
      say(`「${song.name}」是会员歌曲，网易云不允许外链播放，已跳过`)
      const k = nextGood(index, 1)
      if (k !== index && wantPlay.current) setTimeout(() => setIndex(k), 900)
    }
    const onEnded = () => setIndex(nextGood(index, 1))
    audio.addEventListener('error', onError)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.removeEventListener('error', onError)
      audio.removeEventListener('ended', onEnded)
    }
  }, [index, nextGood, say])

  const playAt = useCallback(
    k => {
      const song = songsRef.current[k]
      if (!song) return
      if (song.bad) {
        say(`「${song.name}」是会员歌曲，网易云不允许外链播放`)
        return
      }
      const audio = audioRef.current
      if (k === index) {
        wantPlay.current = true
        audio.paused ? audio.play().catch(() => {}) : audio.pause()
        return
      }
      wantPlay.current = true
      setIndex(k)
    },
    [index, say]
  )

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio || !current) return
    wantPlay.current = true
    if (current.bad) {
      setIndex(nextGood(index, 1))
      return
    }
    audio.paused ? audio.play().catch(() => {}) : audio.pause()
  }, [current, index, nextGood])

  const next = useCallback(() => {
    wantPlay.current = true
    setIndex(nextGood(index, 1))
  }, [index, nextGood])

  const prev = useCallback(() => {
    const audio = audioRef.current
    wantPlay.current = true
    if (audio && audio.currentTime > 5) {
      audio.currentTime = 0
      return
    }
    setIndex(nextGood(index, -1))
  }, [index, nextGood])

  const seekTo = useCallback(t => {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(audio.duration)) return
    audio.currentTime = Math.max(0, Math.min(audio.duration, t))
    setTime(audio.currentTime)
  }, [])

  const lines = lyrics.key === currentKey ? lyrics.lines : NO_LINES
  const lineIndex = useMemo(() => {
    let found = -1
    for (let k = 0; k < lines.length; k++) {
      if (lines[k].t <= time + 0.25) found = k
      else break
    }
    return found
  }, [lines, time])

  return {
    songs,
    status,
    index,
    current,
    playing,
    time,
    duration,
    lines,
    lyricsLoading: !!lyrics.loading && lyrics.key === currentKey,
    lineIndex,
    cover,
    colors,
    notice,
    playAt,
    toggle,
    next,
    prev,
    seekTo
  }
}
