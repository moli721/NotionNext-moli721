import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getPageCollection } from '../../lib/notionCollection'
import { COLOR_FAMILIES, getPalette } from './album/analyze'
import InfoPanel from './album/InfoPanel'
import Masonry, { seeded } from './album/Masonry'
import Toolbar, { SORTS } from './album/Toolbar'
import Viewer from './album/Viewer'
import { formatDate, PageNotes } from './Shared'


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
  const [needColors, setNeedColors] = useState(false)
  const closeViewer = useCallback(() => setOpened(null), [])

  // 按颜色筛选要先知道每张照片的主色：第一次打开颜色面板时才开始分析，三张三张地来
  useEffect(() => {
    if (!needColors) return
    let alive = true
    const queue = photos.filter(p => !families[p.key])
    const worker = async () => {
      while (alive && queue.length) {
        const p = queue.shift()
        const result = await getPalette(p.src)
        if (alive) setFamilies(prev => ({ ...prev, [p.key]: result?.families || [] }))
      }
    }
    Promise.all([worker(), worker(), worker()])
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needColors, photos])

  const analyzed = photos.length > 0 && photos.every(p => families[p.key])
  const colorCounts = useMemo(() => {
    if (!analyzed) return null
    const counts = {}
    photos
      .filter(p => !albumId || p.album.id === albumId)
      .forEach(p => families[p.key].forEach(f => (counts[f] = (counts[f] || 0) + 1)))
    return counts
  }, [analyzed, photos, families, albumId])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = photos.filter(p => !albumId || p.album.id === albumId)
    if (q) {
      list = list.filter(({ album }) =>
        [album.name, album.location, album.description, album.time && formatDate(album.time)]
          .filter(Boolean)
          .some(text => String(text).toLowerCase().includes(q))
      )
    }
    if (color) list = list.filter(p => families[p.key]?.includes(color))
    if (sort === 'new' || sort === 'old') {
      const dir = sort === 'new' ? -1 : 1
      list = [...list].sort((a, b) => ((a.album.time || 0) - (b.album.time || 0)) * dir)
    } else if (sort === 'shuffle') {
      list = [...list].sort((a, b) => seeded(a.key, shuffle) - seeded(b.key, shuffle))
    }
    return list
  }, [photos, albumId, query, color, families, sort, shuffle])

  // 信息面板开着时总要有一张选中的照片
  useEffect(() => {
    if (!panel) return
    if (!visible.some(p => p.key === selected)) setSelected(visible[0]?.key || null)
  }, [panel, visible, selected])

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

  // 信息面板开着时：左右键换选中的照片，空格全屏查看
  const onKeyDown = e => {
    if (!panel || opened !== null || e.target.tagName === 'INPUT') return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const step = e.key === 'ArrowRight' ? 1 : -1
      const next = visible[(selectedIndex + step + visible.length) % visible.length]
      if (next) setSelected(next.key)
    } else if (e.key === ' ' && selectedIndex >= 0) {
      e.preventDefault()
      setOpened(selectedIndex)
    }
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
        <p>
          {albums.length} 本相册 · {photos.length} 张照片
        </p>
      </div>

      <section className={`moli-gallery ${panel ? 'has-panel' : ''}`} onKeyDown={onKeyDown}>
        <Toolbar
          total={photos.length}
          albums={albums}
          albumId={albumId}
          onAlbum={chooseAlbum}
          query={query}
          onQuery={setQuery}
          colorCounts={colorCounts}
          color={color}
          onColor={setColor}
          onOpenColors={() => setNeedColors(true)}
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
            {photos.length === 0 && <div className='moli-gallery-empty'>还没有照片</div>}
            {photos.length > 0 && visible.length === 0 && (
              <div className='moli-gallery-empty'>没有符合条件的照片</div>
            )}
            {photos.length > 0 && (
              <Masonry
                photos={photos}
                visible={visible}
                layout={layout}
                size={size}
                gap={gap}
                ratios={ratios}
                setRatios={setRatios}
                selectedKey={panel ? selected : null}
                selecting={panel}
                onSelect={setSelected}
                onOpen={setOpened}
              />
            )}
          </div>
          <aside className='moli-gallery-panel' aria-hidden={!panel}>
            {panel && (
              <InfoPanel
                photo={selectedPhoto}
                index={selectedIndex}
                total={visible.length}
                ratio={selectedPhoto ? ratios[selectedPhoto.key] : null}
                onOpen={() => setOpened(selectedIndex)}
              />
            )}
          </aside>
        </div>
      </section>

      <PageNotes post={post} />

      {opened !== null && visible[opened] && (
        <Viewer
          list={visible}
          index={opened}
          ratios={ratios}
          onIndex={i => {
            setOpened(i)
            if (panel) setSelected(visible[i].key)
          }}
          onClose={closeViewer}
        />
      )}
    </div>
  )
}

export default AlbumPage
