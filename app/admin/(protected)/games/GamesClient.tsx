'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'

type GameMap = {
  id: string; nameAr: string; slug: string
  maxNativeZoom: number; width: number; height: number
}
type Game = { id: string; name: string; nameAr: string; slug: string; maps: GameMap[] }

export default function GamesClient({ initialGames }: { initialGames: Game[] }) {
  const [games, setGames] = useState(initialGames)
  const [showNewGame, setShowNewGame] = useState(false)

  const refreshGames = useCallback(() => {
    fetch('/api/admin/games').then(r => r.json()).then(d => setGames(d.games || []))
  }, [])

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">الخرائط والألعاب</h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">
            ارفع صورة الخريطة، والنظام يولّد كل مستويات التكبير تلقائيًا.
          </p>
        </div>
        <button onClick={() => setShowNewGame(v => !v)}
          className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors shrink-0">
          + لعبة جديدة
        </button>
      </div>

      {/* تحذير الاستمرارية — أهم رسالة في الصفحة دي */}
      <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl px-4 py-3.5">
        <p className="text-amber-700 dark:text-amber-400 text-xs font-bold mb-1">⚠️ مهم قبل رفع أي خريطة</p>
        <p className="text-amber-700/80 dark:text-amber-400/80 text-xs leading-relaxed">
          الصور بتتخزن على قرص السيرفر. لو مفيش <strong>Railway Volume</strong> متصل ومظبوط عليه متغيّر <code className="bg-amber-100 dark:bg-amber-500/20 px-1 rounded">TILES_DIR</code>،
          أي خريطة ترفعها هتتمسح مع أول تحديث كود جديد (Redeploy). التفاصيل في <code className="bg-amber-100 dark:bg-amber-500/20 px-1 rounded">RAILWAY_GUIDE.md</code>.
        </p>
      </div>

      {showNewGame && (
        <NewGameForm
          onCreated={() => { setShowNewGame(false); refreshGames() }}
          onCancel={() => setShowNewGame(false)}
        />
      )}

      <div className="space-y-4">
        {games.map(game => (
          <GameCard key={game.id} game={game} onChanged={refreshGames} />
        ))}
        {games.length === 0 && (
          <p className="text-zinc-300 dark:text-zinc-600 text-sm text-center py-12">مفيش ألعاب لسه — ابدأ بإضافة واحدة.</p>
        )}
      </div>
    </div>
  )
}

// ─── New game form ──────────────────────────────────────────────────────────
function NewGameForm({ onCreated, onCancel }: { onCreated: () => void; onCancel: () => void }) {
  const [name, setName] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [slug, setSlug] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setError(null); setLoading(true)
    try {
      const res = await fetch('/api/admin/games', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, nameAr, slug }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error); return }
      onCreated()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <input value={nameAr} onChange={e => setNameAr(e.target.value)} placeholder="الاسم بالعربي"
          className="text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2 focus:outline-none" />
        <input value={name} onChange={e => setName(e.target.value)} placeholder="الاسم بالإنجليزي"
          className="text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2 focus:outline-none" />
        <input value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} placeholder="slug (مثال: gta-5)"
          className="text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2 focus:outline-none" />
      </div>
      {error && <p className="text-red-500 text-xs">{error}</p>}
      <div className="flex gap-2">
        <button onClick={submit} disabled={loading || !name || !nameAr || !slug}
          className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors">
          {loading ? 'جاري الإنشاء...' : 'إنشاء'}
        </button>
        <button onClick={onCancel} className="text-zinc-400 text-xs px-4 py-2">إلغاء</button>
      </div>
    </div>
  )
}

// ─── Game card (with its maps) ──────────────────────────────────────────────
function GameCard({ game, onChanged }: { game: Game; onChanged: () => void }) {
  const [showNewMap, setShowNewMap] = useState(false)

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-zinc-900 dark:text-white">{game.nameAr}</p>
          <p className="text-zinc-400 dark:text-zinc-500 text-[11px]">{game.name} · /{game.slug}</p>
        </div>
        <button onClick={() => setShowNewMap(v => !v)}
          className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline">
          + خريطة جديدة
        </button>
      </div>

      {showNewMap && (
        <NewMapForm gameId={game.id} onCreated={() => { setShowNewMap(false); onChanged() }} onCancel={() => setShowNewMap(false)} />
      )}

      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {game.maps.map(map => (
          <MapRow key={map.id} gameSlug={game.slug} map={map} />
        ))}
        {game.maps.length === 0 && !showNewMap && (
          <p className="text-zinc-300 dark:text-zinc-600 text-xs text-center py-6">مفيش خرائط لسه لهذه اللعبة.</p>
        )}
      </div>
    </div>
  )
}

function NewMapForm({ gameId, onCreated, onCancel }: { gameId: string; onCreated: () => void; onCancel: () => void }) {
  const [nameAr, setNameAr] = useState('')
  const [slug, setSlug] = useState('main')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setError(null); setLoading(true)
    try {
      const res = await fetch(`/api/admin/games/${gameId}/maps`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameAr, slug, maxNativeZoom: 4, width: 2048, height: 2048 }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error); return }
      onCreated()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="px-5 py-4 bg-zinc-50 dark:bg-zinc-950/50 border-b border-zinc-100 dark:border-zinc-800 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <input value={nameAr} onChange={e => setNameAr(e.target.value)} placeholder="اسم الخريطة (مثال: لوس سانتوس)"
          className="text-sm bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2 focus:outline-none border border-zinc-200 dark:border-zinc-700" />
        <input value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} placeholder="slug (مثال: main)"
          className="text-sm bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2 focus:outline-none border border-zinc-200 dark:border-zinc-700" />
      </div>
      {error && <p className="text-red-500 text-xs">{error}</p>}
      <div className="flex gap-2">
        <button onClick={submit} disabled={loading || !nameAr || !slug}
          className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors">
          {loading ? 'جاري الإنشاء...' : 'إنشاء الخريطة'}
        </button>
        <button onClick={onCancel} className="text-zinc-400 text-xs px-4 py-2">إلغاء</button>
      </div>
    </div>
  )
}

// ─── Map row (upload + status + jump to import) ────────────────────────────
function MapRow({ gameSlug, map }: { gameSlug: string; map: GameMap }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [ready, setReady] = useState<boolean | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const checkStatus = useCallback(() => {
    fetch(`/api/admin/maps/${map.id}/status`).then(r => r.json()).then(d => setReady(d.ready))
  }, [map.id])

  useEffect(() => { checkStatus() }, [checkStatus])

  const handleFile = async (file: File) => {
    setUploading(true); setError(null); setProgress('جاري رفع الصورة...')
    try {
      const formData = new FormData()
      formData.append('image', file)
      setProgress('جاري توليد التايلز... (ممكن تاخد دقيقة لصور كبيرة)')
      const res = await fetch(`/api/admin/maps/${map.id}/upload`, { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'فشل الرفع'); return }
      setProgress(`✅ تم توليد ${data.totalTiles} تايل بنجاح`)
      checkStatus()
    } catch {
      setError('خطأ غير متوقع أثناء الرفع')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="px-5 py-3.5 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-zinc-800 dark:text-zinc-100 text-sm font-semibold">{map.nameAr}</p>
          {ready === true && <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">🟢 جاهزة</span>}
          {ready === false && <span className="text-zinc-400 text-[10px]">⚪ محتاجة صورة</span>}
        </div>
        <p className="text-zinc-400 dark:text-zinc-500 text-[11px]">/{map.slug} · zoom حتى {map.maxNativeZoom}</p>
        {progress && <p className="text-emerald-600 dark:text-emerald-400 text-[10px] mt-1">{progress}</p>}
        {error && <p className="text-red-500 text-[10px] mt-1">{error}</p>}
      </div>

      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
      <button onClick={() => fileRef.current?.click()} disabled={uploading}
        className="text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-50 text-zinc-700 dark:text-zinc-200 px-3 py-1.5 rounded-lg transition-colors shrink-0">
        {uploading ? '...جاري الرفع' : ready ? 'استبدال الصورة' : 'رفع صورة'}
      </button>

      {ready && (
        <Link href={`/admin/import?gameMapId=${map.id}`}
          className="text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg transition-colors shrink-0">
          استورد الأهداف ←
        </Link>
      )}
    </div>
  )
}
