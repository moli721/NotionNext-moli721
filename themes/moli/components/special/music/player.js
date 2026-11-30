import { siteConfig } from '@/lib/config'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const PROBE_MAX = 50 // 最多提前试读这么多首的时长；之后的靠真正播放时读到
const PROBE_TIMEOUT = 8000
const PROBE_LANES = 2 // 同时试读两首，八首歌几秒内就能读完
const NO_SONGS = []
const NO_LINES = []
const MEDIA_ERR_SRC_NOT_SUPPORTED = 4
const COVER_CDN = /music\.126\.net|y\.gtimg\.cn/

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
    .replace(':id', encodeURIComponent(id))
    .replace(':r', Math.random())

// 网易云的播放地址用官方外链：公共接口的服务器在国外，拿不到国内能播的地址
const songSrc = (server, song) => {
  if (server === 'netease') {
    const id = String(song.url || '').match(/[?&]id=(\d+)(?:&|$)/)?.[1]
    return id ? `https://music.163.com/song/media/outer/url?id=${id}.mp3` : null
  }
  return /^https?:\/\//.test(song.url || '') ? song.url : null
}

// 公共接口偶尔回空记录（没有歌名、没有歌曲编号），这样的行丢掉
const normalize = (data, server) =>
  Array.isArray(data)
    ? data
        .map((s, k) => {
          const src = songSrc(server, s || {})
          const name = s?.title || s?.name
          if (!src || !name) return null
          return {
            key: `${k}-${src}`,
            name,
            artist: s.author || s.artist || '',
            src,
            pic: s.pic || s.cover || '',
            lrc: s.lrc || '',
            dur: NaN,
            state: 'unknown' // unknown | full | preview | blocked
          }
        })
        .filter(Boolean)
    : []

// 网易云对会员歌：电脑上外链跳到 404 网页，音频报「格式不支持」；手机上给 30 秒片段。
// 断网之类的临时故障不算，下次还能再试
const classify = (server, result) => {
  if (!result) return null
  if (result.error === MEDIA_ERR_SRC_NOT_SUPPORTED && server === 'netease') {
    return { state: 'blocked' }
  }
  if (!Number.isFinite(result.dur)) return null
  const preview = server === 'netease' && result.dur >= 29 && result.dur <= 31
  return { dur: result.dur, state: preview ? 'preview' : 'full' }
}

const isFull = song => song && song.state !== 'blocked' && song.state !== 'preview'

// 封面换尺寸：网易云是 param=300y300，QQ 音乐是 R300x300
export const coverAt = (url, px) =>
  url
    ?.replace(/param=\d+y\d+/, `param=${px}y${px}`)
    .replace(/R\d+x\d+/, `R${px}x${px}`)

const CREDIT =
  /^(作词|作曲|编曲|制作人|制作|词|曲|混音|母带|和声|吉他|贝斯|鼓|录音|监制|出品|发行|企划|统筹|OP|SP|Lyricist|Composer|Arranger|Producer|Lyrics|Music)\s*[:：]/i
const TIME_TAG = /^\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/

// 有些歌词把翻译写在同一行括号里：「英文 (中文)」，拆成原文和翻译
const splitLine = (t, body) => {
  const m = body.match(/^(.*[A-Za-z\u3040-\u30ff\uac00-\ud7af].*?)\s*[(（]([^()（）]*[一-龥][^()（）]*)[)）]\s*$/)
  return m ? { t, text: m[1], tr: m[2] } : { t, text: body, tr: '' }
}

/**
 * 解析 LRC 歌词，时间按毫秒算，支持 [offset:]。
 * 作词作曲这类署名行不显示；同一时间的第二行当翻译；
 * 只有时间没有字的行是间奏，保留下来，让上一句到点就结束。
 */
export const parseLrc = text => {
  const source = text || ''
  const offset = Number(source.match(/\[offset:\s*([+-]?\d+)\s*\]/i)?.[1] || 0)
  const groups = new Map()
  source.split(/\r?\n/).forEach(raw => {
    let rest = raw.trim()
    const stamps = []
    let tag
    while ((tag = rest.match(TIME_TAG))) {
      const seconds = Number(tag[1]) * 60 + Number(tag[2].replace(':', '.'))
      stamps.push(Math.max(0, Math.round(seconds * 1000) - offset))
      rest = rest.slice(tag[0].length)
    }
    const body = rest.trim()
    if (!stamps.length || CREDIT.test(body)) return
    stamps.forEach(ms => {
      const found = groups.get(ms)
      if (!found) groups.set(ms, splitLine(ms / 1000, body))
      else if (!found.text && body) Object.assign(found, splitLine(ms / 1000, body))
      else if (body && !found.tr && body !== found.text) found.tr = body
    })
  })
  const sorted = [...groups.values()].sort((a, b) => a.t - b.t)
  const lines = []
  sorted.forEach((line, k) => {
    // 间奏短于 3 秒不显示「···」，开头的空行和连着的空行也没有意义
    const gap = (sorted[k + 1]?.t ?? Infinity) - line.t
    if (!line.text && (gap < 3 || !lines[lines.length - 1]?.text)) return
    lines.push(line)
  })
  while (lines.length && !lines[lines.length - 1].text) lines.pop()
  return lines
}

// 当前这一句：最后一个开始时间不晚于播放时间的
const findLine = (lines, time) => {
  let lo = 0
  let hi = lines.length - 1
  let found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].t <= time) {
      found = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return found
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

// 公共接口给的封面地址要跳转一次才到图片服务，跳转后的地址才能换尺寸；
// 拿到地址就取消下载，记住结果，同一张封面不再问第二次
const coverCache = new Map()
const resolveCover = async (pic, signal) => {
  if (!pic || COVER_CDN.test(pic)) return pic
  if (coverCache.has(pic)) return coverCache.get(pic)
  const head = new AbortController()
  const stop = () => head.abort()
  signal.addEventListener('abort', stop)
  try {
    const res = await fetch(pic, { signal: head.signal })
    const url = res.ok && res.url ? res.url : pic
    coverCache.set(pic, url)
    return url
  } catch (e) {
    if (signal.aborted) throw e
    return pic
  } finally {
    head.abort()
    signal.removeEventListener('abort', stop)
  }
}

// 只读这首歌的时长；取消、超时、成功、出错四种结束都清干净
const probe = (src, signal) =>
  new Promise(resolve => {
    if (signal.aborted) {
      resolve(null)
      return
    }
    const audio = new Audio()
    audio.preload = 'metadata'
    let timer
    const end = result => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      audio.onloadedmetadata = null
      audio.onerror = null
      audio.removeAttribute('src')
      audio.load()
      resolve(result)
    }
    const onAbort = () => end(null)
    signal.addEventListener('abort', onAbort)
    audio.onloadedmetadata = () => end({ dur: audio.duration })
    audio.onerror = () => end({ error: audio.error?.code })
    timer = setTimeout(() => end({}), PROBE_TIMEOUT)
    audio.src = src
  })

/**
 * 音乐馆的播放器：读歌单、播放、歌词、封面主色都在这里，页面和全屏歌词共用一份。
 * 换歌只走 load() 一个入口：同步换播放地址；要播放就在点击里直接 play()，手机浏览器才不拦。
 */
export const useMusicPlayer = source => {
  const sourceKey = source ? `${source.server}/${source.type}/${source.id}` : ''
  const audioRef = useRef(null)
  const [list, setList] = useState({ key: '', status: 'idle', songs: NO_SONGS })
  const [reloadToken, setReloadToken] = useState(0)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [audioDur, setAudioDur] = useState(NaN)
  const [lyrics, setLyrics] = useState({ key: null, lines: NO_LINES, state: 'loading' })
  const [cover, setCover] = useState('')
  const [colors, setColors] = useState(null)
  const [notice, setNotice] = useState('')

  const own = list.key === sourceKey
  const songs = own ? list.songs : NO_SONGS
  const status = own ? list.status : source ? 'loading' : 'idle'
  const current = songs[index]
  const currentKey = current?.key

  // 播放器事件里要读最新值，用 ref 存一份
  const live = useRef({})
  live.current = { songs, index, server: source?.server }
  const srcKey = useRef('') // 播放器上现在装的是哪一首
  const wantsPlay = useRef(false) // 访客想听：按了播放，还没按暂停
  const touched = useRef(false) // 访客在这个歌单里选过歌
  const serial = useRef(0) // 每换一次歌加一，过期的自动跳过不再生效
  const skipTimer = useRef(null)

  const say = useCallback(text => setNotice(text), [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 2800)
    return () => clearTimeout(timer)
  }, [notice])

  const patchSong = useCallback((key, patch) => {
    if (!patch) return
    setList(prev => ({
      ...prev,
      songs: prev.songs.map(s => (s.key === key ? { ...s, ...patch } : s))
    }))
  }, [])

  // 前后能完整播放的那首；会员歌和试听片段跳过，一首都没有就留在原地
  const neighbor = useCallback((from, dir) => {
    const all = live.current.songs
    for (let n = 1; n < all.length; n++) {
      const k = (((from + dir * n) % all.length) + all.length) % all.length
      if (isFull(all[k])) return k
    }
    return from
  }, [])

  const startPlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    wantsPlay.current = true
    audio.play().catch(e => {
      if (e?.name !== 'NotAllowedError') return
      wantsPlay.current = false
      say('浏览器没让自动播放，再点一下播放就好')
    })
  }, [say])

  // 换歌的唯一入口
  const load = useCallback(
    (k, play) => {
      const audio = audioRef.current
      const song = live.current.songs[k]
      if (!audio || !song) return
      clearTimeout(skipTimer.current)
      serial.current++
      if (srcKey.current !== song.key) {
        srcKey.current = song.key
        audio.src = song.src
        setTime(0)
        setAudioDur(NaN)
      }
      setIndex(k)
      if (play) startPlay()
      else wantsPlay.current = false
    },
    [startPlay]
  )

  // 播放器本体：离开页面就停
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audioRef.current = audio
    const songNow = () => live.current.songs[live.current.index]
    const handlers = {
      play: () => setPlaying(true),
      pause: () => setPlaying(false),
      timeupdate: () => setTime(audio.currentTime),
      durationchange: () => setAudioDur(audio.duration),
      loadedmetadata: () => {
        setAudioDur(audio.duration)
        const song = songNow()
        if (song && !Number.isFinite(song.dur)) {
          patchSong(song.key, classify(live.current.server, { dur: audio.duration }))
        }
      },
      ended: () => {
        const k = neighbor(live.current.index, 1)
        if (k !== live.current.index) load(k, true)
        else wantsPlay.current = false
      },
      error: () => {
        const song = songNow()
        if (!audio.getAttribute('src') || !song) return
        const blocked = classify(live.current.server, { error: audio.error?.code })
        if (blocked) patchSong(song.key, blocked)
        if (!wantsPlay.current) return
        const k = neighbor(live.current.index, 1)
        const why = blocked ? '网易云不允许外链播放' : '暂时没加载出来'
        if (k === live.current.index) {
          wantsPlay.current = false
          say(`「${song.name}」${why}`)
          return
        }
        say(`「${song.name}」${why}，跳到下一首`)
        const mine = serial.current
        skipTimer.current = setTimeout(() => {
          if (serial.current === mine && wantsPlay.current) load(k, true)
        }, 900)
      }
    }
    Object.entries(handlers).forEach(([name, fn]) => audio.addEventListener(name, fn))
    return () => {
      clearTimeout(skipTimer.current)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      Object.entries(handlers).forEach(([name, fn]) => audio.removeEventListener(name, fn))
      audioRef.current = null
    }
  }, [load, neighbor, patchSong, say])

  // 换歌单：先放掉旧的播放地址和请求，再读新的
  useEffect(() => {
    const audio = audioRef.current
    clearTimeout(skipTimer.current)
    serial.current++
    wantsPlay.current = false
    touched.current = false
    srcKey.current = ''
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    setIndex(0)
    setTime(0)
    setAudioDur(NaN)
    setNotice('')
    if (!source) {
      setList({ key: '', status: 'idle', songs: NO_SONGS })
      return
    }
    const ctrl = new AbortController()
    setList({ key: sourceKey, status: 'loading', songs: NO_SONGS })
    fetch(metingUrl(source), { signal: ctrl.signal })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(data => {
        const all = normalize(data, source.server)
        setList({ key: sourceKey, status: all.length ? 'ready' : 'empty', songs: all })
      })
      .catch(e => {
        if (e?.name !== 'AbortError') setList({ key: sourceKey, status: 'failed', songs: NO_SONGS })
      })
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey, reloadToken])

  // 歌单读到后先把第一首装上（只读时长，不播放），再在后台逐首试读
  const ready = own && status === 'ready'
  useEffect(() => {
    if (!ready) return
    if (!srcKey.current) load(0, false)
    const ctrl = new AbortController()
    let cursor = 0
    const lane = async () => {
      while (!ctrl.signal.aborted && cursor < Math.min(live.current.songs.length, PROBE_MAX)) {
        // 有歌在放时先停下，别和正在放的歌抢网速（实测会卡在开头几秒）
        if (audioRef.current && !audioRef.current.paused) {
          await new Promise(resolve => setTimeout(resolve, 1000))
          continue
        }
        const song = live.current.songs[cursor++]
        if (!song || Number.isFinite(song.dur) || song.state === 'blocked') continue
        const result = await probe(song.src, ctrl.signal)
        if (ctrl.signal.aborted) return
        patchSong(song.key, classify(live.current.server, result))
      }
    }
    for (let n = 0; n < PROBE_LANES; n++) lane()
    return () => ctrl.abort()
  }, [ready, sourceKey, load, patchSong])

  // 访客还没选歌时，第一首是放不了或只能试听的，就换到第一首能完整播放的
  useEffect(() => {
    if (touched.current || !current) return
    if (current.state !== 'blocked' && current.state !== 'preview') return
    const firstFull = songs.findIndex(s => s.state === 'full')
    if (firstFull >= 0) load(firstFull, false)
  }, [songs, current, load])

  // 换歌：读歌词、大封面和主色
  useEffect(() => {
    if (!current) return
    const ctrl = new AbortController()
    setLyrics({ key: current.key, lines: NO_LINES, state: current.lrc ? 'loading' : 'none' })
    if (current.lrc) {
      fetch(current.lrc, { signal: ctrl.signal })
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          return res.text()
        })
        .then(text => {
          const parsed = parseLrc(text)
          setLyrics({ key: current.key, lines: parsed, state: parsed.length ? 'ok' : 'none' })
        })
        .catch(e => {
          if (e?.name !== 'AbortError') {
            setLyrics({ key: current.key, lines: NO_LINES, state: 'failed' })
          }
        })
    }

    const known = coverCache.get(current.pic)
    setCover(known ? coverAt(known, 800) : current.pic)
    if (current.pic) {
      resolveCover(current.pic, ctrl.signal)
        .then(url => {
          if (ctrl.signal.aborted) return null
          setCover(coverAt(url, 800))
          return readPalette(coverAt(url, 100))
        })
        .then(c => !ctrl.signal.aborted && setColors(c))
        .catch(() => {})
    } else {
      setColors(null)
    }
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey])

  const playAt = useCallback(
    k => {
      const song = live.current.songs[k]
      if (!song) return
      touched.current = true
      if (song.state === 'blocked') {
        say(`「${song.name}」网易云不允许外链播放`)
        return
      }
      if (song.state === 'preview') say(`「${song.name}」是会员歌曲，只能试听 30 秒`)
      const audio = audioRef.current
      if (k === live.current.index && srcKey.current === song.key) {
        if (audio.paused) startPlay()
        else {
          wantsPlay.current = false
          audio.pause()
        }
        return
      }
      load(k, true)
    },
    [load, say, startPlay]
  )

  const toggle = useCallback(() => {
    const song = live.current.songs[live.current.index]
    // 停在一首放不了的歌上时，按播放就去放下一首能放的
    if (song?.state === 'blocked') {
      touched.current = true
      load(neighbor(live.current.index, 1), true)
      return
    }
    playAt(live.current.index)
  }, [load, neighbor, playAt])

  // 上一首 / 下一首保持原来的播放状态：在放就接着放，停着就只换歌
  const next = useCallback(() => {
    const audio = audioRef.current
    touched.current = true
    load(neighbor(live.current.index, 1), !!audio && !audio.paused)
  }, [load, neighbor])

  const prev = useCallback(() => {
    const audio = audioRef.current
    touched.current = true
    if (audio && audio.currentTime > 5) {
      audio.currentTime = 0
      return
    }
    load(neighbor(live.current.index, -1), !!audio && !audio.paused)
  }, [load, neighbor])

  // 跳到某个时间；play=true 时顺便开始播放（点歌词句子用）。时长还没读到就等读到再跳
  const seekTo = useCallback(
    (t, play = false) => {
      const audio = audioRef.current
      if (!audio || !audio.getAttribute('src')) return
      const apply = () => {
        audio.currentTime = Math.max(0, Math.min(audio.duration - 0.25, t))
        setTime(audio.currentTime)
      }
      if (Number.isFinite(audio.duration)) apply()
      else audio.addEventListener('loadedmetadata', apply, { once: true })
      if (play && audio.paused) {
        touched.current = true
        startPlay()
      }
    },
    [startPlay]
  )

  const reload = useCallback(() => setReloadToken(n => n + 1), [])

  // 手机锁屏、耳机线控和电脑键盘的媒体键也能控制
  useEffect(() => {
    if (!current || typeof navigator === 'undefined' || !navigator.mediaSession) return
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: current.name,
      artist: current.artist,
      artwork: cover ? [{ src: coverAt(cover, 512), sizes: '512x512' }] : []
    })
  }, [current, cover])
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaSession) return
    const session = navigator.mediaSession
    const actions = { play: toggle, pause: toggle, previoustrack: prev, nexttrack: next }
    const bind = fn => Object.keys(actions).forEach(name => {
      try {
        session.setActionHandler(name, fn && fn[name])
      } catch (e) {}
    })
    bind(actions)
    return () => {
      bind(null)
      session.metadata = null
    }
  }, [toggle, prev, next])

  const lines = lyrics.key === currentKey ? lyrics.lines : NO_LINES
  const lyricsState = lyrics.key === currentKey ? lyrics.state : 'loading'
  const lineIndex = useMemo(() => findLine(lines, time + 0.15), [lines, time])
  const duration = Number.isFinite(audioDur) ? audioDur : current?.dur

  return {
    songs,
    status,
    index,
    current,
    playing,
    time,
    duration,
    seekable: Number.isFinite(audioDur),
    lines,
    lyricsState,
    lineIndex,
    cover,
    colors,
    notice,
    playAt,
    toggle,
    next,
    prev,
    seekTo,
    reload
  }
}
