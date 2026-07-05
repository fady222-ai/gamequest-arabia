import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'

export const dynamic = 'force-dynamic'

const LEGEND = [
  { icon: '⭐', label: 'مهمة رئيسية' },
  { icon: '⚡', label: 'مهمة جانبية' },
  { icon: '💰', label: 'سطو' },
  { icon: '🔫', label: 'سلاح' },
  { icon: '🚗', label: 'سيارة نادرة' },
  { icon: '💎', label: 'كنز مخفي' },
  { icon: '🥚', label: 'سر خفي' },
]

export default async function HomePage() {
  const gamesRaw = await prisma.game.findMany({
    where: { isActive: true },
    include: { maps: { include: { _count: { select: { markers: true } } } } },
  })

  const games = gamesRaw.map((g: any) => ({
    ...g,
    markerCount: g.maps.reduce((s: number, m: any) => s + m._count.markers, 0),
  }))

  const total = games.reduce((s: number, g: any) => s + g.markerCount, 0)

  return (
    <main className="min-h-screen bg-zinc-50 dark:bg-zinc-950">

      {/* ── Nav ── */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 bg-amber-500 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-sm">G</span>
            <span className="font-bold text-zinc-900 dark:text-zinc-50 text-base tracking-tight">
              GameQuest <span className="text-amber-600 dark:text-amber-400">Arabia</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/games" className="hidden sm:block text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 text-sm transition-colors">
              كل الألعاب
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="py-20 sm:py-28 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <p className="inline-flex items-center gap-2 text-xs font-medium mb-6 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 px-3.5 py-1.5 rounded-full">
            🎮 أول موقع عربي متخصص في خرائط الألعاب التفاعلية
          </p>
          <h1 className="text-4xl sm:text-6xl font-black text-zinc-900 dark:text-white mb-5 leading-[1.15] tracking-tight">
            كل هدف، في مكانه الصح
            <br />
            <span className="text-amber-600 dark:text-amber-400">بالعربي</span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-base sm:text-lg mb-10 leading-relaxed">
            خرائط تفاعلية كاملة للألعاب — مواقع المهمات، الأسلحة، السيارات النادرة، والأسرار المخفية.
            <span className="block mt-1 text-sm">{total}+ هدف موثّق حتى الآن.</span>
          </p>
          {games[0] && (
            <Link
              href={`/games/${games[0].slug}`}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm px-7 py-3.5 rounded-2xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              افتح الخريطة التفاعلية
              <span className="text-lg">🗺️</span>
            </Link>
          )}
        </div>
      </section>

      {/* ── Legend ── */}
      <div className="border-y border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {LEGEND.map(l => (
            <span key={l.label} className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="text-sm">{l.icon}</span>{l.label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Games grid ── */}
      <section className="py-16 sm:py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-baseline gap-3 mb-8">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">الألعاب المتاحة</h2>
            <span className="text-zinc-400 dark:text-zinc-600 text-sm">({games.length})</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {games.map((game: any) => (
              <Link
                key={game.id}
                href={`/games/${game.slug}`}
                className="group bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden transition-all hover:shadow-xl hover:shadow-zinc-200/50 dark:hover:shadow-none hover:border-amber-300 dark:hover:border-amber-500/40 hover:-translate-y-0.5"
              >
                <div className="h-32 relative flex items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-50 dark:from-zinc-800 dark:to-zinc-900">
                  <span className="text-5xl">🗺️</span>
                  <span className="absolute top-3 right-3 flex items-center gap-1 bg-white/90 dark:bg-zinc-950/80 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold px-2 py-1 rounded-full shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />متاح الآن
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                    {game.nameAr}
                  </h3>
                  <p className="text-zinc-400 dark:text-zinc-500 text-xs mt-0.5">{game.name}</p>
                  <div className="flex items-center justify-between mt-3.5 pt-3.5 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="text-zinc-400 dark:text-zinc-500 text-xs">{game.markerCount} هدف</span>
                    <span className="text-amber-600 dark:text-amber-400 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity">استكشف ←</span>
                  </div>
                </div>
              </Link>
            ))}

            {['Red Dead Redemption 2', 'Elden Ring', 'GTA San Andreas'].map(name => (
              <div key={name} className="bg-zinc-50 dark:bg-zinc-900/40 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden opacity-60">
                <div className="h-32 flex items-center justify-center text-4xl grayscale text-zinc-300 dark:text-zinc-700">🗺️</div>
                <div className="p-4">
                  <h3 className="text-sm font-bold text-zinc-400 dark:text-zinc-600">{name}</h3>
                  <span className="inline-block text-[10px] text-zinc-400 dark:text-zinc-600 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full mt-2">قيد الإعداد</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 py-16 sm:py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-8">ليه GameQuest Arabia؟</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: '🗺️', title: 'خرائط تفاعلية كاملة', desc: 'كل هدف موثّق بإحداثيات دقيقة — ادوّر، فلتر، وابحث بسهولة.' },
              { icon: '🇸🇦', title: 'عربي بالكامل',        desc: 'كل عنوان ووصف باللغة العربية — أول موقع من نوعه للاعب العربي.' },
              { icon: '🌗', title: 'وضع ليلي ونهاري',      desc: 'استخدم الموقع بالوضع المريح لعينك، ليلاً أو نهاراً.' },
            ].map(f => (
              <div key={f.title} className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5">
                <div className="text-2xl mb-3">{f.icon}</div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-1.5">{f.title}</h3>
                <p className="text-zinc-500 dark:text-zinc-400 text-xs leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer + Disclaimer ── */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8 px-4">
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl px-4 py-3.5">
            <p className="text-amber-600 dark:text-amber-400 text-[11px] font-bold mb-1">⚠️ إخلاء مسؤولية</p>
            <p className="text-zinc-500 dark:text-zinc-400 text-[11px] leading-relaxed">
              هذا الموقع مصنوع من المتابعين (Fan-made) وهو مشروع غير ربحي تطوعي بالكامل.
              الموقع <strong className="text-zinc-700 dark:text-zinc-300">غير تابع</strong> لأي شركة ألعاب رسمية وليس له أي علاقة رسمية بها.
              جميع العلامات التجارية والشعارات المرتبطة بالألعاب المعروضة هي ملكية أصحابها الرسميين.
              جميع المحتويات المستخدمة هي لأغراض المعجبين التعليمية غير التجارية.
            </p>
          </div>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-zinc-400 dark:text-zinc-600 text-[11px]">🎮 GameQuest Arabia — Fan Site · {new Date().getFullYear()}</p>
            <p className="text-zinc-400 dark:text-zinc-600 text-[11px]">Not affiliated with any official game publisher</p>
          </div>
        </div>
      </footer>
    </main>
  )
}
