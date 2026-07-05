'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setError(null); setLoading(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'فشل تسجيل الدخول'); return }
      router.push('/admin/import')
      router.refresh()
    } catch {
      setError('خطأ غير متوقع')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <span className="w-8 h-8 bg-amber-500 rounded-xl flex items-center justify-center text-white font-black text-sm">G</span>
          <span className="font-bold text-zinc-900 dark:text-white text-sm">لوحة الإدارة</span>
        </div>

        <div className="space-y-3">
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="اسم المستخدم"
            onKeyDown={e => e.key === 'Enter' && submit()}
            className="w-full text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2.5 focus:outline-none" />
          <input value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="الباسورد"
            onKeyDown={e => e.key === 'Enter' && submit()}
            className="w-full text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2.5 focus:outline-none" />
        </div>

        {error && <p className="text-red-500 text-xs mt-3">{error}</p>}

        <button onClick={submit} disabled={loading || !username || !password}
          className="w-full mt-5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-sm py-2.5 rounded-xl transition-colors">
          {loading ? 'جاري الدخول...' : 'تسجيل الدخول'}
        </button>
      </div>
    </div>
  )
}
