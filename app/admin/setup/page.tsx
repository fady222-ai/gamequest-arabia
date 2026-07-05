'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function SetupPage() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [available, setAvailable] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/admin/setup')
      .then(r => r.json())
      .then(d => setAvailable(d.setupAvailable))
      .finally(() => setChecking(false))
  }, [])

  const submit = async () => {
    setError(null)
    if (password !== confirm) { setError('الباسورد غير متطابق'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'فشل الإنشاء'); return }
      router.push('/admin/login')
    } catch {
      setError('خطأ غير متوقع')
    } finally {
      setLoading(false)
    }
  }

  if (checking) {
    return <Centered><p className="text-zinc-400 text-sm">جاري التحقق...</p></Centered>
  }

  if (!available) {
    return (
      <Centered>
        <div className="text-center">
          <p className="text-2xl mb-3">🔒</p>
          <p className="text-zinc-700 dark:text-zinc-200 text-sm font-bold mb-1">الإعداد اتقفل بالفعل</p>
          <p className="text-zinc-400 text-xs">فيه حساب إدارة متسجّل من قبل — روح لصفحة تسجيل الدخول.</p>
          <a href="/admin/login" className="inline-block mt-4 text-amber-600 dark:text-amber-400 text-xs font-bold">تسجيل الدخول ←</a>
        </div>
      </Centered>
    )
  }

  return (
    <Centered>
      <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6">
        <h1 className="text-lg font-bold text-zinc-900 dark:text-white mb-1">إعداد حساب الإدارة الأول</h1>
        <p className="text-zinc-400 dark:text-zinc-500 text-xs mb-5">هذه الصفحة هتقفل نفسها تلقائيًا بعد إنشاء الحساب.</p>

        <div className="space-y-3">
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="اسم المستخدم"
            className="w-full text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2.5 focus:outline-none" />
          <input value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="الباسورد (8 أحرف على الأقل)"
            className="w-full text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2.5 focus:outline-none" />
          <input value={confirm} onChange={e => setConfirm(e.target.value)} type="password" placeholder="تأكيد الباسورد"
            className="w-full text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 rounded-lg px-3 py-2.5 focus:outline-none" />
        </div>

        {error && <p className="text-red-500 text-xs mt-3">{error}</p>}

        <button onClick={submit} disabled={loading || !username || !password}
          className="w-full mt-5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-sm py-2.5 rounded-xl transition-colors">
          {loading ? 'جاري الإنشاء...' : 'إنشاء الحساب'}
        </button>
      </div>
    </Centered>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      {children}
    </div>
  )
}
