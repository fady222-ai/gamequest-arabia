'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'

// ─── Types ────────────────────────────────────────────────────────────────────
type GameMap = { id: string; nameAr: string; slug: string; width: number; height: number }
type Game = { id: string; nameAr: string; slug: string; maps: GameMap[] }
type Adapter = { key: string; label: string; description: string }
type ImportedItem = {
  id: string; titleEn: string; titleAr: string | null
  descriptionEn: string | null; descriptionAr: string | null
  sourceUrl: string | null; hasCoords: boolean
  lat: number | null; lng: number | null
  suggestedType: string | null
  importRun: { label: string; adapter: string }
}

const TYPE_OPTIONS = [
  ['STORY', '⭐ مهمة رئيسية'], ['SIDE', '⚡ مهمة جانبية'], ['HEIST', '💰 سطو'],
  ['WEAPON', '🔫 سلاح'], ['CAR', '🚗 سيارة نادرة'], ['TREASURE', '💎 كنز مخفي'], ['EASTER_EGG', '🥚 سر خفي'],
]

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ImportClient({ games }: { games: Game[] }) {
  const searchParams = useSearchParams()
  const preselectMapId = searchParams.get('gameMapId')
  const preselectedGame = preselectMapId
    ? games.find(g => g.maps.some(m => m.id === preselectMapId))
    : undefined

  const [gameId, setGameId] = useState(preselectedGame?.id ?? games[0]?.id ?? '')
  const game = games.find(g => g.id === gameId)
  const [mapId, setMapId] = useState(preselectMapId ?? game?.maps[0]?.id ?? '')
  const activeMap = game?.maps.find(m => m.id === mapId)

  const [adapters, setAdapters] = useState<Adapter[]>([])
  const [adapterKey, setAdapterKey] = useState('fandom')
  const [config, setConfig] = useState<Record<string, string>>({})
  const [running, setRunning] = useState(false)
  const [resultMsg, setResultMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [queue, setQueue] = useState<ImportedItem[]>([])
  const [loadingQueue, setLoadingQueue] = useState(false)
  const [placingItem, setPlacingItem] = useState<ImportedItem | null>(null)

  useEffect(() => {
    fetch('/api/admin/import').then(r => r.json()).then(d => setAdapters(d.adapters || []))
  }, [])

  const loadQueue = useCallback(() => {
    if (!activeMap) return
    setLoadingQueue(true)
    fetch(`/api/admin/import/queue?gameMapId=${activeMap.id}`)
      .then(r => r.json())
      .then(d => setQueue(d.items || []))
      .finally(() => setLoadingQueue(false))
  }, [activeMap])

  useEffect(() => { loadQueue() }, [loadQueue])

  const runImport = async () => {
    if (!activeMap) return
    setRunning(true); setResultMsg(null); setErrorMsg(null)
    try {
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameMapId: activeMap.id, adapterKey, config }),
      })
      const data = await res.json()
      if (!res.ok) { setErrorMsg(data.error || 'فشل الاستيراد'); return }
      setResultMsg(`تم جلب ${data.itemsFound} عنصر. ${data.note || ''}`)
      loadQueue()
    } catch (e: any) {
      setErrorMsg(e.message || 'خطأ غير متوقع')
    } finally {
      setRunning(false)
    }
  }

  const rejectItem = async (id: string) => {
    await fetch(`/api/admin/import/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reject' }),
    })
    setQueue(q => q.filter(i => i.id !== id))
  }

  const confirmItem = async (item: ImportedItem, type: string, lat: number, lng: number) => {
    await fetch(`/api/admin/import/${item.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'place', type, lat, lng }),
    })
    setQueue(q => q.filter(i => i.id !== item.id))
    setPlacingItem(null)
  }

  return (
    <div className="px-4 py-8">
      <div className="max-w-3xl mx-auto space-y-6">

        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">استيراد الأهداف</h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">
            اسحب بيانات جاهزة من مصادر خارجية بدل الكتابة اليدوية بالكامل.
          </p>
        </div>

        {/* ── Game / Map picker ── */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 grid grid-cols-2 gap-3">
          <Select label="اللعبة" value={gameId} onChange={v => { setGameId(v); const g = games.find(x => x.id === v); setMapId(g?.maps[0]?.id ?? '') }}
            options={games.map(g => [g.id, g.nameAr])} />
          <Select label="الخريطة" value={mapId} onChange={setMapId}
            options={(game?.maps ?? []).map(m => [m.id, m.nameAr])} />
        </div>

        {/* ── Adapter form ── */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4">
          <Select label="مصدر البيانات" value={adapterKey} onChange={k => { setAdapterKey(k); setConfig({}) }}
            options={adapters.map(a => [a.key, a.label])} />
          {adapters.find(a => a.key === adapterKey) && (
            <p className="text-zinc-400 dark:text-zinc-500 text-xs -mt-2">
              {adapters.find(a => a.key === adapterKey)!.description}
            </p>
          )}

          <AdapterFields adapterKey={adapterKey} config={config} setConfig={setConfig} />

          <button
            onClick={runImport}
            disabled={running || !activeMap}
            className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-sm py-2.5 rounded-xl transition-colors"
          >
            {running ? 'جاري السحب...' : 'ابدأ السحب'}
          </button>

          {resultMsg && <p className="text-emerald-600 dark:text-emerald-400 text-xs">{resultMsg}</p>}
          {errorMsg && <p className="text-red-600 dark:text-red-400 text-xs">{errorMsg}</p>}
        </div>

        {/* ── Review queue ── */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">طابور المراجعة</h2>
            <span className="text-zinc-400 dark:text-zinc-500 text-xs">{queue.length} عنصر معلّق</span>
          </div>

          {loadingQueue && <p className="text-zinc-400 text-xs text-center py-8">جاري التحميل...</p>}
          {!loadingQueue && queue.length === 0 && (
            <p className="text-zinc-300 dark:text-zinc-600 text-xs text-center py-10">مفيش عناصر معلّقة حاليًا.</p>
          )}

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {queue.map(item => (
              <QueueRow key={item.id} item={item} onReject={() => rejectItem(item.id)}
                onQuickConfirm={(type) => item.lat != null && item.lng != null && confirmItem(item, type, item.lat, item.lng)}
                onPlaceClick={() => setPlacingItem(item)} />
            ))}
          </div>
        </div>
      </div>

      {/* ── Placement modal ── */}
      {placingItem && activeMap && (
        <PlacementModal
          item={placingItem}
          gameSlug={game!.slug}
          gameMap={activeMap}
          onClose={() => setPlacingItem(null)}
          onConfirm={(type, lat, lng) => confirmItem(placingItem, type, lat, lng)}
        />
      )}
    </div>
  )
}

// ─── Adapter-specific config fields ────────────────────────────────────────────
function AdapterFields({ adapterKey, config, setConfig }: {
  adapterKey: string; config: Record<string, string>; setConfig: (c: Record<string, string>) => void
}) {
  const set = (k: string, v: string) => setConfig({ ...config, [k]: v })
  const [showPaste, setShowPaste] = useState(false)

  if (adapterKey === 'fandom') {
    const wikiDomain = config.wikiDomain || 'gta'
    const mapName = config.mapName || 'اسم_الخريطة'
    const rawUrl = `https://${wikiDomain}.fandom.com/wiki/Map:${mapName}?action=raw`

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="اسم الويكي (subdomain)" placeholder="gta" value={config.wikiDomain || ''} onChange={v => set('wikiDomain', v)} />
          <Field label="اسم الخريطة (Map:)" placeholder="GTA_V_Collectibles" value={config.mapName || ''} onChange={v => set('mapName', v)} />
        </div>

        <button type="button" onClick={() => setShowPaste(v => !v)}
          className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
          {showPaste ? '▲ إخفاء اللصق اليدوي' : '▼ الطريقة التلقائية فشلت؟ (403) — الصق البيانات يدويًا'}
        </button>

        {showPaste && (
          <div className="bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 space-y-2">
            <ol className="text-[11px] text-zinc-500 dark:text-zinc-400 space-y-1 list-decimal list-inside">
              <li>افتح الرابط ده في متصفحك: <span className="font-mono text-amber-600 dark:text-amber-400 break-all">{rawUrl}</span></li>
              <li>حدد كل اللي ظهرلك (Ctrl+A) وانسخه (Ctrl+C)</li>
              <li>الصقه في المربع تحت</li>
            </ol>
            <textarea
              value={config.rawJson || ''}
              onChange={e => set('rawJson', e.target.value)}
              placeholder='{"markers": [...], "markerGroups": {...}, "image": {...}}'
              rows={4}
              className="w-full rounded-lg px-3 py-2 text-[11px] font-mono bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none border border-zinc-200 dark:border-zinc-700"
            />
          </div>
        )}
      </div>
    )
  }
  if (adapterKey === 'mediawiki') {
    return (
      <div className="space-y-3">
        <Field label="رابط الويكي الأساسي" placeholder="https://gta.fandom.com" value={config.baseUrl || ''} onChange={v => set('baseUrl', v)} />
        <Field label="اسم التصنيف (Category)" placeholder="Weapons_in_GTA_V" value={config.category || ''} onChange={v => set('category', v)} />
      </div>
    )
  }
  if (adapterKey === 'manual') {
    return (
      <div>
        <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">JSON</label>
        <textarea
          value={config.json || ''}
          onChange={e => set('json', e.target.value)}
          placeholder='[{"titleEn": "Sniper Rifle", "relX": 0.4, "relY": 0.2}]'
          rows={5}
          className="w-full rounded-lg px-3 py-2 text-xs font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none"
        />
      </div>
    )
  }
  return null
}

// ─── Queue row ──────────────────────────────────────────────────────────────
function QueueRow({ item, onReject, onQuickConfirm, onPlaceClick }: {
  item: ImportedItem; onReject: () => void
  onQuickConfirm: (type: string) => void; onPlaceClick: () => void
}) {
  const [type, setType] = useState(item.suggestedType || 'STORY')

  return (
    <div className="px-5 py-3.5 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-zinc-800 dark:text-zinc-100 text-sm font-semibold truncate">{item.titleEn}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-zinc-400 dark:text-zinc-500 text-[10px]">{item.importRun.label}</span>
          {item.hasCoords
            ? <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">✓ إحداثيات جاهزة</span>
            : <span className="text-amber-600 dark:text-amber-400 text-[10px]">⚠ محتاج تحديد يدوي</span>}
        </div>
      </div>

      <select value={type} onChange={e => setType(e.target.value)}
        className="text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 rounded-lg px-2 py-1.5 focus:outline-none">
        {TYPE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>

      {item.hasCoords ? (
        <button onClick={() => onQuickConfirm(type)}
          className="text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg transition-colors">
          اعتماد
        </button>
      ) : (
        <button onClick={onPlaceClick}
          className="text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg transition-colors">
          📍 حدد على الخريطة
        </button>
      )}

      <button onClick={onReject} className="text-zinc-300 dark:text-zinc-600 hover:text-red-500 text-sm">✕</button>
    </div>
  )
}

// ─── Placement modal (click-on-map) ────────────────────────────────────────────
function PlacementModal({ item, gameSlug, gameMap, onClose, onConfirm }: {
  item: ImportedItem; gameSlug: string; gameMap: GameMap
  onClose: () => void; onConfirm: (type: string, lat: number, lng: number) => void
}) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInst = useRef<any>(null)
  const markerRef = useRef<any>(null)
  const [type, setType] = useState(item.suggestedType || 'STORY')
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(
    item.lat != null && item.lng != null ? { lat: item.lat, lng: item.lng } : null
  )

  useEffect(() => {
    if (!mapRef.current || mapInst.current) return
    import('leaflet').then(leaflet => {
      const CRS_SPAN = 256
      const map = leaflet.map(mapRef.current!, {
        crs: leaflet.CRS.Simple, minZoom: -3, maxZoom: gameMap.height ? 4 : 4,
        zoomSnap: 0.25, zoomControl: true, attributionControl: false,
      })
      leaflet.tileLayer(`/tiles/${gameSlug}/${gameMap.slug}/{z}/{x}/{y}.jpg`, {
        tileSize: 256, noWrap: true, maxNativeZoom: 4,
        errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
      }).addTo(map)
      map.fitBounds([[0, 0], [CRS_SPAN, CRS_SPAN]])

      map.on('click', (e: any) => {
        const dbLat = (CRS_SPAN - e.latlng.lat) * (gameMap.height / CRS_SPAN)
        const dbLng = e.latlng.lng * (gameMap.width / CRS_SPAN)
        setPicked({ lat: Math.round(dbLat), lng: Math.round(dbLng) })

        if (markerRef.current) map.removeLayer(markerRef.current)
        const icon = leaflet.divIcon({
          html: `<div style="width:28px;height:28px;border-radius:50%;background:#F59E0B;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.4);"></div>`,
          className: '', iconSize: [28, 28], iconAnchor: [14, 14],
        })
        markerRef.current = leaflet.marker(e.latlng, { icon }).addTo(map)
      })

      mapInst.current = map
    })
    return () => { mapInst.current?.remove(); mapInst.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden w-full max-w-2xl shadow-2xl">
        <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-zinc-900 dark:text-white">{item.titleEn}</p>
            <p className="text-zinc-400 dark:text-zinc-500 text-xs">دوس على الخريطة عشان تحدد مكانه</p>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">✕</button>
        </div>

        <div ref={mapRef} style={{ height: 380 }} className="bg-zinc-100 dark:bg-zinc-950" />

        <div className="px-5 py-3.5 flex items-center gap-3 border-t border-zinc-100 dark:border-zinc-800">
          <select value={type} onChange={e => setType(e.target.value)}
            className="flex-1 text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 rounded-lg px-3 py-2 focus:outline-none">
            {TYPE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <span className="text-zinc-400 text-[10px] font-mono">
            {picked ? `X:${picked.lng} Y:${picked.lat}` : 'لسه ما اتحددش'}
          </span>
          <button
            disabled={!picked}
            onClick={() => picked && onConfirm(type, picked.lat, picked.lng)}
            className="bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors"
          >
            حفظ
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Small form primitives ──────────────────────────────────────────────────
function Select({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: [string, string][]
}) {
  return (
    <div>
      <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 focus:outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  )
}

function Field({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string
}) {
  return (
    <div>
      <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2 focus:outline-none" />
    </div>
  )
}
