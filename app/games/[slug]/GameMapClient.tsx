'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTheme } from '@/lib/theme-provider'
import { ThemeToggle } from '@/components/theme-toggle'

// ─── Constants ────────────────────────────────────────────────────────────────
const CRS_SPAN    = 256
const COORD_SCALE = 8

// Each marker type carries a light-mode and dark-mode color for good contrast
// on white vs. dark backgrounds (badges, pin fills, text labels, etc.)
const TYPE_CFG: Record<string, { label: string; icon: string; light: string; dark: string }> = {
  STORY:      { label: 'مهمة رئيسية', icon: '⭐', light: '#B45309', dark: '#FBBF24' },
  SIDE:       { label: 'مهمة جانبية', icon: '⚡', light: '#0F766E', dark: '#2DD4BF' },
  HEIST:      { label: 'سطو',          icon: '💰', light: '#BE123C', dark: '#FB7185' },
  WEAPON:     { label: 'سلاح',          icon: '🔫', light: '#7C3AED', dark: '#C4B5FD' },
  CAR:        { label: 'سيارة نادرة',  icon: '🚗', light: '#15803D', dark: '#4ADE80' },
  TREASURE:   { label: 'كنز مخفي',     icon: '💎', light: '#A16207', dark: '#FDE047' },
  EASTER_EGG: { label: 'سر خفي',       icon: '🥚', light: '#B91C1C', dark: '#F87171' },
}

const DIFF_CFG: Record<string, { label: string; light: string; dark: string }> = {
  EASY:   { label: 'سهل',   light: '#15803D', dark: '#4ADE80' },
  MEDIUM: { label: 'متوسط', light: '#B45309', dark: '#FBBF24' },
  HARD:   { label: 'صعب',   light: '#B91C1C', dark: '#F87171' },
}

// ─── Types ────────────────────────────────────────────────────────────────────
type Marker = {
  id: string; titleAr: string; titleEn: string | null; descriptionAr: string | null
  lat: number; lng: number; type: string; character: string | null; difficulty: string | null
}
type MapMeta = { id: string; nameAr: string; slug: string; order: number }
type ActiveMap = {
  id: string; nameAr: string; slug: string
  maxNativeZoom: number; tileSize: number; width: number; height: number
  markers: Marker[]
}
type Game = { id: string; name: string; nameAr: string; slug: string }

function dbToLeaflet(lat: number, lng: number): [number, number] {
  return [CRS_SPAN - lat / COORD_SCALE, lng / COORD_SCALE]
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function GameMapClient({
  game, allMaps, activeMap,
}: { game: Game; allMaps: MapMeta[]; activeMap: ActiveMap }) {
  const router = useRouter()
  const { theme } = useTheme()

  const mapRef       = useRef<HTMLDivElement>(null)
  const mapInst       = useRef<any>(null)
  const tileLayerRef  = useRef<any>(null)
  const leafletMks    = useRef<any[]>([])
  const L             = useRef<any>(null)

  const [activeType, setActiveType] = useState<string | null>(null)
  const [search,     setSearch]     = useState('')
  const [selected,   setSelected]   = useState<Marker | null>(null)
  const [panelOpen,  setPanelOpen]  = useState(false)
  const [mapReady,   setMapReady]   = useState(false)
  const [tileError,  setTileError]  = useState(false)
  const [mapSwitcherOpen, setMapSwitcherOpen] = useState(false)

  useEffect(() => {
    setSelected(null); setActiveType(null); setSearch(''); setTileError(false)
  }, [activeMap.slug])

  const filtered = useMemo(() => activeMap.markers.filter(m => {
    const matchType = !activeType || m.type === activeType
    const q = search.trim()
    return matchType && (!q || m.titleAr.includes(q) || m.titleEn?.toLowerCase().includes(q.toLowerCase()))
  }), [activeMap.markers, activeType, search])

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    activeMap.markers.forEach(m => { c[m.type] = (c[m.type] || 0) + 1 })
    return c
  }, [activeMap.markers])

  // ─── Init Leaflet (once) ───────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || mapInst.current) return
    import('leaflet').then(leaflet => {
      L.current = leaflet
      const map = leaflet.map(mapRef.current!, {
        crs: leaflet.CRS.Simple,
        minZoom: -3,
        maxZoom: activeMap.maxNativeZoom,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        zoomControl: false,
        attributionControl: false,
      })
      leaflet.control.zoom({ position: 'bottomright' }).addTo(map)
      mapInst.current = map
      setMapReady(true)
    })
    return () => { mapInst.current?.remove(); mapInst.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ─── Swap tile layer on map change ──────────────────────────────
  useEffect(() => {
    if (!mapReady || !mapInst.current || !L.current) return
    const leaflet = L.current
    const map = mapInst.current

    if (tileLayerRef.current) { map.removeLayer(tileLayerRef.current); tileLayerRef.current = null }
    map.setMaxZoom(activeMap.maxNativeZoom)
    setTileError(false)

    const tileUrl = `/tiles/${game.slug}/${activeMap.slug}/{z}/{x}/{y}.jpg`
    const layer = leaflet.tileLayer(tileUrl, {
      tileSize: activeMap.tileSize,
      noWrap: true,
      minNativeZoom: 0,
      maxNativeZoom: activeMap.maxNativeZoom,
      keepBuffer: 2,
      updateWhenIdle: false,
      errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
    })
    layer.on('tileerror', () => setTileError(true))
    layer.addTo(map)
    tileLayerRef.current = layer

    map.fitBounds([[0, 0], [CRS_SPAN, CRS_SPAN]], { padding: [0, 0] })
  }, [mapReady, game.slug, activeMap.slug, activeMap.maxNativeZoom, activeMap.tileSize])

  // ─── Sync markers (also depends on theme for dual-tone colors) ─
  useEffect(() => {
    if (!mapReady || !mapInst.current || !L.current) return
    const leaflet = L.current
    const map = mapInst.current

    leafletMks.current.forEach(m => map.removeLayer(m))
    leafletMks.current = []

    filtered.forEach(marker => {
      const t = TYPE_CFG[marker.type] || TYPE_CFG.STORY
      const color = theme === 'dark' ? t.dark : t.light
      const isSelected = selected?.id === marker.id
      const s = isSelected ? 40 : 28

      const html = `
        <div style="position:relative;width:${s}px;height:${s}px;cursor:pointer;">
          ${isSelected ? `<div style="position:absolute;inset:-10px;border-radius:50%;border:2px solid ${color};opacity:.7;animation:ring 1.4s ease-out infinite;"></div>` : ''}
          <div style="width:${s}px;height:${s}px;border-radius:50%;background:${color};
            display:flex;align-items:center;justify-content:center;
            border:2.5px solid ${theme === 'dark' ? 'rgba(9,9,11,.9)' : 'rgba(255,255,255,.95)'};
            box-shadow:0 0 ${isSelected?14:6}px ${color}66,0 2px 8px rgba(0,0,0,.35);
            font-size:${Math.round(s*.45)}px;transition:all .2s ease;">${t.icon}</div>
        </div>`

      const icon = leaflet.divIcon({ html, className: '', iconSize: [s, s], iconAnchor: [s/2, s/2] })
      const [llat, llng] = dbToLeaflet(marker.lat, marker.lng)
      const lm = leaflet.marker([llat, llng], { icon })
        .addTo(map)
        .on('click', () => { setSelected(marker); setPanelOpen(true) })
      leafletMks.current.push(lm)
    })
  }, [mapReady, filtered, selected, theme])

  const flyTo = useCallback((marker: Marker) => {
    setSelected(marker); setPanelOpen(true)
    const [llat, llng] = dbToLeaflet(marker.lat, marker.lng)
    mapInst.current?.flyTo([llat, llng], 1, { duration: .55 })
  }, [])

  const switchMap = useCallback((slug: string) => {
    setMapSwitcherOpen(false)
    router.push(`/games/${game.slug}?map=${slug}`)
  }, [game.slug, router])

  const typeInfo = selected ? (TYPE_CFG[selected.type] || TYPE_CFG.STORY) : null
  const diffInfo = selected?.difficulty ? DIFF_CFG[selected.difficulty] : null
  const hasMultipleMaps = allMaps.length > 1

  return (
    <div className="h-[100dvh] flex flex-col bg-zinc-100 dark:bg-zinc-950">

      {/* ─── Top bar ─────────────────────────────────────────────── */}
      <header className="shrink-0 z-30 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-3 px-3 h-14">
        <Link href="/" className="text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors text-sm shrink-0">← رجوع</Link>
        <div className="w-px h-5 bg-zinc-200 dark:bg-zinc-800 shrink-0" />
        <h1 className="text-sm font-bold text-zinc-900 dark:text-white shrink-0">{game.nameAr}</h1>

        {hasMultipleMaps && (
          <div className="relative shrink-0">
            <button onClick={() => setMapSwitcherOpen(v => !v)}
              className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-3 py-1.5 rounded-lg text-xs transition-colors">
              🗂️ {activeMap.nameAr} <span className="text-zinc-400">▾</span>
            </button>
            {mapSwitcherOpen && (
              <div className="absolute top-full mt-1.5 right-0 z-40 rounded-xl overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-panel dark:shadow-panel-dark min-w-40">
                {allMaps.map(m => (
                  <button key={m.slug} onClick={() => switchMap(m.slug)}
                    className={`w-full text-right px-3.5 py-2.5 text-xs transition-colors ${
                      m.slug === activeMap.slug
                        ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 font-semibold'
                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                    }`}>
                    {m.nameAr}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="relative flex-1 max-w-xs">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ابحث في الخريطة…"
            className="w-full rounded-lg px-3 py-2 text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-400/50 text-right"
          />
          <span className="absolute top-1/2 -translate-y-1/2 right-2.5 text-zinc-400 text-xs">🔍</span>
        </div>

        <span className="text-zinc-400 dark:text-zinc-500 text-[11px] mr-auto shrink-0 hidden sm:inline">
          {filtered.length}/{activeMap.markers.length} هدف
        </span>

        <ThemeToggle className="shrink-0" />

        <button onClick={() => setPanelOpen(v => !v)}
          className="md:hidden bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs px-2.5 py-2 rounded-lg shrink-0">☰</button>
      </header>

      {/* ─── Filter chip bar ─────────────────────────────────────── */}
      <div className="shrink-0 z-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-3 py-2.5 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          <button onClick={() => setActiveType(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              !activeType
                ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/30'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}>
            🗺️ الكل ({activeMap.markers.length})
          </button>
          {Object.entries(TYPE_CFG).map(([key, t]) => {
            const isActive = activeType === key
            const color = theme === 'dark' ? t.dark : t.light
            return (
              <button key={key} onClick={() => setActiveType(isActive ? null : key)}
                style={isActive ? { background: color + '1F', color, borderColor: color + '55' } : {}}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                  isActive ? '' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border-transparent hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}>
                {t.icon} {t.label} {counts[key] ? `(${counts[key]})` : ''}
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── Map + floating panel ────────────────────────────────── */}
      <div className="flex-1 relative overflow-hidden">
        <div ref={mapRef} className="absolute inset-0" />

        {!mapReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 z-10 bg-zinc-100 dark:bg-zinc-950">
            <div className="w-10 h-10 rounded-full border-2 border-zinc-300 dark:border-zinc-700 border-t-amber-500 animate-spin" />
            <p className="text-zinc-400 dark:text-zinc-500 text-xs tracking-wide">جاري تحميل الخريطة…</p>
          </div>
        )}

        {tileError && mapReady && (
          <div className="absolute top-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-10 bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-500/40 rounded-2xl shadow-panel dark:shadow-panel-dark px-4 py-3">
            <p className="text-amber-600 dark:text-amber-400 text-xs font-bold mb-1">⚠️ خريطة "{activeMap.nameAr}" غير مضافة بعد</p>
            <p className="text-zinc-500 dark:text-zinc-400 text-[11px] leading-relaxed">
              شغّل: <code className="text-emerald-600 dark:text-emerald-400">npm run tiles:generate -- --input map.jpg --game {game.slug} --gamemap {activeMap.slug}</code>
            </p>
          </div>
        )}

        {/* Desktop: list toggle button (only shows when nothing is selected and panel closed) */}
        {!selected && !panelOpen && (
          <button
            onClick={() => setPanelOpen(true)}
            className="hidden md:flex absolute top-4 left-4 z-10 items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-panel dark:shadow-panel-dark rounded-xl px-4 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-amber-300 dark:hover:border-amber-500/40 transition-colors">
            📋 قائمة الأهداف ({filtered.length})
          </button>
        )}

        {/* Desktop floating panel */}
        <div className={`hidden md:flex flex-col absolute top-4 bottom-4 left-4 w-80 z-20 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-panel dark:shadow-panel-dark overflow-hidden transition-all duration-200 ${
          selected || panelOpen ? 'opacity-100 translate-x-0 pointer-events-auto' : 'opacity-0 -translate-x-2 pointer-events-none'
        }`}>
          {selected && typeInfo ? (
            <DetailPanel marker={selected} typeInfo={typeInfo} diffInfo={diffInfo} theme={theme}
              onClose={() => { setSelected(null); setPanelOpen(false) }} />
          ) : (
            <ListPanel markers={filtered} types={TYPE_CFG} theme={theme}
              onSelect={flyTo} onClose={() => setPanelOpen(false)} />
          )}
        </div>

        {/* Mobile bottom sheet */}
        <div className={`md:hidden fixed inset-x-0 bottom-0 z-40 flex flex-col rounded-t-3xl bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 shadow-2xl transition-transform duration-300 ${
          panelOpen ? 'translate-y-0' : 'translate-y-full'
        }`} style={{ maxHeight: '72dvh' }}>
          <div className="flex justify-center pt-2.5 pb-1 shrink-0">
            <div className="w-9 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-700" />
          </div>
          <div className="overflow-y-auto flex-1">
            {selected && typeInfo ? (
              <DetailPanel marker={selected} typeInfo={typeInfo} diffInfo={diffInfo} theme={theme}
                onClose={() => { setSelected(null); setPanelOpen(false) }} />
            ) : (
              <ListPanel markers={filtered} types={TYPE_CFG} theme={theme}
                onSelect={flyTo} onClose={() => setPanelOpen(false)} />
            )}
          </div>
        </div>
        {panelOpen && <div className="md:hidden fixed inset-0 bg-black/40 z-30" onClick={() => setPanelOpen(false)} />}
      </div>

      {/* ─── Fan Disclaimer ──────────────────────────────────────── */}
      <footer className="shrink-0 z-20 flex items-center justify-center flex-wrap gap-3 px-4 py-1.5 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800">
        <p className="text-zinc-400 dark:text-zinc-600 text-[10px] text-center">
          Fan-made · غير ربحي · غير تابع لأي شركة ألعاب رسمية · جميع العلامات التجارية ملك لأصحابها
        </p>
      </footer>
    </div>
  )
}

// ─── List Panel ───────────────────────────────────────────────────────────────
function ListPanel({ markers, types, theme, onSelect, onClose }: {
  markers: Marker[]; types: typeof TYPE_CFG; theme: 'light' | 'dark'
  onSelect: (m: Marker) => void; onClose: () => void
}) {
  return (
    <>
      <div className="flex items-center justify-between px-4 py-3.5 shrink-0 border-b border-zinc-100 dark:border-zinc-800">
        <span className="text-zinc-500 dark:text-zinc-400 text-xs font-semibold">{markers.length} هدف</span>
        <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 text-sm">✕</button>
      </div>
      <div className="overflow-y-auto">
        {markers.length === 0 && <p className="text-zinc-300 dark:text-zinc-600 text-xs text-center py-12">لا توجد نتائج</p>}
        {markers.map(marker => {
          const t = types[marker.type] || types.STORY
          const color = theme === 'dark' ? t.dark : t.light
          return (
            <button key={marker.id} onClick={() => onSelect(marker)}
              className="w-full flex items-center gap-3 px-4 py-3 text-right group transition-colors border-b border-zinc-50 dark:border-zinc-800/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0" style={{ background: color + '1A' }}>{t.icon}</span>
              <span className="flex-1 min-w-0">
                <p className="text-zinc-800 dark:text-zinc-100 truncate text-xs font-semibold">{marker.titleAr}</p>
                <p className="text-zinc-400 dark:text-zinc-500 text-[10px]">{t.label}{marker.character ? ` · ${marker.character}` : ''}</p>
              </span>
              <span className="text-zinc-300 dark:text-zinc-600 text-xs">←</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────
function DetailPanel({ marker, typeInfo, diffInfo, theme, onClose }: {
  marker: Marker; typeInfo: typeof TYPE_CFG.STORY; diffInfo: typeof DIFF_CFG.EASY | null
  theme: 'light' | 'dark'; onClose: () => void
}) {
  const color = theme === 'dark' ? typeInfo.dark : typeInfo.light
  const diffColor = diffInfo ? (theme === 'dark' ? diffInfo.dark : diffInfo.light) : undefined

  return (
    <div className="flex flex-col animate-fade-up">
      <div className="px-4 py-4 shrink-0 border-b border-zinc-100 dark:border-zinc-800" style={{ background: `linear-gradient(160deg, ${color}12, transparent 70%)` }}>
        <div className="flex items-start justify-between mb-3">
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 text-lg leading-none transition-colors">✕</button>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: color + '1A', color }}>
            {typeInfo.icon} {typeInfo.label}
          </span>
        </div>
        <h2 className="text-sm font-bold text-zinc-900 dark:text-white text-right leading-snug">{marker.titleAr}</h2>
        {marker.titleEn && <p className="text-zinc-400 dark:text-zinc-500 text-[11px] text-right mt-0.5">{marker.titleEn}</p>}
      </div>

      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800">
        {marker.character
          ? <span className="text-zinc-500 dark:text-zinc-400 text-xs">الشخصية: <strong className="text-zinc-800 dark:text-zinc-100">{marker.character}</strong></span>
          : <span />}
        {diffInfo && <span className="text-xs font-bold" style={{ color: diffColor }}>{diffInfo.label}</span>}
      </div>

      <div className="px-4 py-4">
        <p className="text-zinc-500 dark:text-zinc-400 text-xs leading-relaxed text-right">
          {marker.descriptionAr || 'لا يوجد وصف متاح بعد.'}
        </p>
      </div>

      <div className="px-4 pb-4 grid grid-cols-2 gap-2">
        {[['X (أفقي)', marker.lng], ['Y (رأسي)', marker.lat]].map(([label, val]) => (
          <div key={label as string} className="rounded-lg px-3 py-2 text-center bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700">
            <p className="text-zinc-400 dark:text-zinc-500 text-[9px] mb-0.5">{label as string}</p>
            <p className="text-zinc-700 dark:text-zinc-200 text-xs font-bold">{val}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
