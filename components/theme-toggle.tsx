'use client'

import { useTheme } from '@/lib/theme-provider'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      aria-label="تبديل الوضع الليلي والنهاري"
      title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
      className={`w-9 h-9 rounded-lg flex items-center justify-center text-base
        bg-zinc-100 hover:bg-zinc-200 border border-zinc-200
        dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:border-zinc-700
        transition-colors ${className}`}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  )
}
