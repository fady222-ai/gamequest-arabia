'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ThemeToggle } from '@/components/theme-toggle'

const NAV_ITEMS = [
  { href: '/admin/games', label: '🗺️ الخرائط والألعاب' },
  { href: '/admin/import', label: '📥 استيراد الأهداف' },
]

export default function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' })
    window.location.href = '/admin/login'
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <nav className="sticky top-0 z-40 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-4">
          <span className="w-7 h-7 bg-amber-500 rounded-lg flex items-center justify-center text-white font-black text-xs shrink-0">G</span>
          <div className="flex items-center gap-1 flex-1">
            {NAV_ITEMS.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                  pathname.startsWith(item.href)
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <ThemeToggle />
          <button onClick={logout} className="text-xs text-zinc-400 hover:text-red-500 transition-colors shrink-0">
            خروج ←
          </button>
        </div>
      </nav>
      {children}
    </div>
  )
}
