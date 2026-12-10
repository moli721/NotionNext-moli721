import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getPageCollection } from '../../lib/notionCollection'
import { COLOR_FAMILIES, getPalette } from './album/analyze'
import InfoPanel from './album/InfoPanel'
import Masonry, { seeded } from './album/Masonry'
import Toolbar, { SORTS } from './album/Toolbar'
import Viewer from './album/Viewer'
import { formatDate, PageNotes } from './Shared'

// 搜索日期时，「2026 年 5 月 1 日」「2026-05-01」「2026/5/1」「2026.5.1」都能搜到
const dateTexts = time => {
  if (!time) return []
  const d = new Date(time + 8 * 3600 * 1000)
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]
  const pad = n => String(n).padStart(2, '0')
  return [formatDate(time), `${y}-${pad(m)}-${pad(day)}`, `${y}/${m}/${day}`, `${y}.${m}.${day}`]
}

// 和样式里手机布局的断点一致：手机上没有信息面板
const useNarrow = () => {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const read = () => setNarrow(media.matches)
    read()
    media.addEventListener('change', read)
    return () => media.removeEventListener('change', read)
  }, [])
  return narrow
}

/**
 * 相册页（参考 Sooty 图库）：深色面板里一面瀑布流照片墙。
 * 工具条：数量和搜索；颜色、相册、排序、布局四个小面板；右侧信息面板开关。
 * 点开照片是全屏查看。数据库每一行是一本相册，字段：名称、照片（文件，可多张）、简介、日期、地点、排序。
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
  const albumId = albums.some(a => a.id === router.query.album) ? router.query.album : null
  const current = albums.find(a => a.id === albumId)

  const [query, setQuery] = useState('')
  const [color, setColor] = useState(null)
  const [sort, setSort] = useState('default')
  const [shuffle, setShuffle] = useState(1)
  const [layout, setLayout] = useState('masonry')
  const [size, setSize] = useState(220)
  const [gap, setGap] = useState(6)
  const [panel, setPanel] = useState(false)
  const [selected, setSelected] = useState(null)
  const [opened, setOpened] = useState(null)
  const [ratios, setRatios] = useState({})
  const [families, setFamilies] = useState({})
  const [failed, setFailed] = useState({})
  const [colorRun, setColorRun] = useState(0)
  const closeViewer = useCallback(() => setOpened(null), [])
  const narrow = useNarrow()
  const selecting = panel && !narrow

  // 按颜色筛选要先知道每张照片的主色：打开颜色面板时才开始分析，三张三张地来，分析出一张就能用一张。
  // 读不到的照片记下来，下次打开颜色面板时再试
  useEffect(() => {
    if (!colorRun) return
    let alive = true
    const queue = photos.filter(p => !families[p.key])
    const worker = async () => {
      while (alive && queue.length) {
        const p = queue.shift()
        const result = await getPalette(p.src)
        if (!alive) return
        if (result) {
          setFamilies(prev => ({ ...prev, [p.key]: result.families }))
          setFailed(prev => {
            if (!prev[p.key]) return prev
            const next = { ...prev }
            delete next[p.key]
            return next
          })
        } else {
          setFailed(prev => ({ ...prev, [p.key]: true }))
        }
      }
    }
    Promise.all([worker(), worker(), worker()])
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorRun, photos])

  const colorProgress = useMemo(() => {
    const analyzed = photos.filter(p => families[p.key]).length
    const failedCount = photos.filter(p => failed[p.key]).length
    return {
      total: photos.length,
      analyzed,
      failed: failedCount,
      done: colorRun > 0 && analyzed + failedCount >= photos.length
    }
  }, [photos, families, failed, colorRun])

  // 先按相册和搜索词筛，颜色的张数在这个范围里数
  const base = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = photos.filter(p => !albumId || p.album.id === albumId)
    if (q) {
      list = list.filter(({ album }) =>
        [album.name, album.location, album.description, ...dateTexts(album.time)]
          .filter(Boolean)
          .some(text => String(text).toLowerCase().includes(q))
      )
    }
    return list
  }, [photos, albumId, query])

  const colorCounts = useMemo(() => {
    const counts = {}
    base.forEach(p => (families[p.key] || []).forEach(f => (counts[f] = (counts[f] || 0) + 1)))
    return counts
  }, [base, families])

  const visible = useMemo(() => {
    let list = base
    if (color) list = list.filter(p => families[p.key]?.includes(color))
    if (sort === 'new' || sort === 'old') {
      const dir = sort === 'new' ? -1 : 1
      const index = new Map(photos.map((p, i) => [p.key, i]))
      // 先比相册日期，没填日期的相册不管哪个方向都排在最后；
      // 日期一样（或都没填）时按照片放进去的先后，当作拍摄先后：新到旧就倒过来
      list = [...list].sort((a, b) => {
        const [ta, tb] = [a.album.time, b.album.time]
        if (ta !== tb) {
          if (!ta || !tb) return !ta - !tb
          return (ta - tb) * dir
        }
        return (index.get(a.key) - index.get(b.key)) * dir
      })
    } else if (sort === 'shuffle') {
      list = [...list].sort((a, b) => seeded(a.key, shuffle) - seeded(b.key, shuffle))
    }
    return list
  }, [photos, base, color, families, sort, shuffle])

  // 信息面板开着时总要有一张选中的照片
  useEffect(() => {
    if (!selecting) return
    if (!visible.some(p => p.key === selected)) setSelected(visible[0]?.key || null)
  }, [selecting, visible, selected])

  const selectedIndex = visible.findIndex(p => p.key === selected)
  const selectedPhoto = selectedIndex >= 0 ? visible[selectedIndex] : null

  // 切换相册只改网址里的 album 参数，不重新加载页面
  const chooseAlbum = id => {
    if (id === albumId) return
    const q = { ...router.query }
    delete q.prefix
    if (id) q.album = id
    else delete q.album
    router.replace({ pathname: router.asPath.split('?')[0], query: q }, undefined, {
      shallow: true,
      scroll: false
    })
  }

  const clearFilters = () => {
    setQuery('')
    setColor(null)
    chooseAlbum(null)
  }

  const closePanel = () => {
    setPanel(false)
    document.querySelector('[data-tool="panel"]')?.focus({ preventScroll: true })
  }

  const chips = [
    current && { key: 'album', icon: 'fas fa-folder', text: current.name, clear: () => chooseAlbum(null) },
    query.trim() && { key: 'query', icon: 'fas fa-magnifying-glass', text: `“${query.trim()}”`, clear: () => setQuery('') },
    color && {
      key: 'color',
      icon: 'fas fa-palette',
      text: COLOR_FAMILIES.find(f => f.key === color)?.name,
      clear: () => setColor(null)
    },
    sort !== 'default' && {
      key: 'sort',
      icon: 'fas fa-arrow-down-wide-short',
      text: SORTS.find(s => s.key === sort)?.name,
      clear: () => setSort('default')
    }
  ].filter(Boolean)
  const meta = current
    ? [current.time && formatDate(current.time), current.location, current.description].filter(Boolean)
    : []

  return (
    <div id='moli-album'>
      <div className='moli-gallery-head'>
        <h1>{post?.title}</h1>
        {photos.length > 0 && (
          <p>
            {albums.length} 本相册 · {photos.length} 张照片
          </p>
        )}
      </div>

      {photos.length === 0 ? (
        <section className='moli-gallery'>
          <div className='moli-gallery-empty'>
            <i className='far fa-images' aria-hidden='true' />
            <p>相册暂时还没有照片</p>
          </div>
        </section>
      ) : (
        <section className={`moli-gallery ${panel ? 'has-panel' : ''}`}>
          <Toolbar
            total={photos.length}
            shown={visible.length}
            albums={albums}
            albumId={albumId}
            onAlbum={chooseAlbum}
            query={query}
            onQuery={setQuery}
            colorCounts={colorCounts}
            colorProgress={colorProgress}
            color={color}
            onColor={setColor}
            onOpenColors={() => {
              if (!colorProgress.done || colorProgress.failed) setColorRun(n => n + 1)
            }}
            sort={sort}
            onSort={key => {
              if (key === 'shuffle') setShuffle(s => s + 1)
              setSort(key)
            }}
            layout={layout}
            onLayout={setLayout}
            size={size}
            onSize={setSize}
            gap={gap}
            onGap={setGap}
            panel={panel}
            onPanel={() => setPanel(p => !p)}
          />

          {(chips.length > 0 || meta.length > 0) && (
            <div className='moli-gallery-chips'>
              {chips.map(c => (
                <button key={c.key} type='button' onClick={c.clear} title='点一下取消'>
                  <i className={c.icon} />
                  {c.text}
                  <i className='fas fa-xmark' />
                </button>
              ))}
              {meta.length > 0 && <span>{meta.join(' · ')}</span>}
            </div>
          )}

          <div className='moli-gallery-body'>
            <div className='moli-gallery-grid'>
              {visible.length === 0 && (
                <div className='moli-gallery-empty'>
                  <p>没有符合条件的照片</p>
                  <button type='button' onClick={clearFilters}>
                    清除筛选
                  </button>
                </div>
              )}
              <Masonry
                photos={photos}
                visible={visible}
                layout={layout}
                size={size}
                gap={gap}
                ratios={ratios}
                setRatios={setRatios}
                selectedKey={selecting ? selected : null}
                selecting={selecting}
                onSelect={setSelected}
                onOpen={setOpened}
              />
            </div>
            <aside className='moli-gallery-panel' aria-label='照片信息' aria-hidden={!selecting}>
              {selecting && (
                <InfoPanel
                  photo={selectedPhoto}
                  index={selectedIndex}
                  total={visible.length}
                  ratio={selectedPhoto ? ratios[selectedPhoto.key] : null}
                  onOpen={() => setOpened(selectedIndex)}
                  onClose={closePanel}
                />
              )}
            </aside>
          </div>
        </section>
      )}

      <PageNotes post={post} />

      {opened !== null && visible[opened] && (
        <Viewer
          list={visible}
          index={opened}
          ratios={ratios}
          onIndex={i => {
            setOpened(i)
            if (selecting) setSelected(visible[i].key)
          }}
          onClose={closeViewer}
        />
      )}
    </div>
  )
}

export default AlbumPage
