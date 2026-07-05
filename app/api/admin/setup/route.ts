import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'

export const dynamic = 'force-dynamic'

// GET: هل الإعداد لسه متاح؟ (يعني مفيش أي admin موجود لحد دلوقتي)
export async function GET() {
  const count = await prisma.adminUser.count()
  return NextResponse.json({ setupAvailable: count === 0 })
}

// POST: إنشاء أول حساب إدارة — بيترفض تلقائيًا لو فيه حساب موجود بالفعل
export async function POST(request: NextRequest) {
  const existing = await prisma.adminUser.count()
  if (existing > 0) {
    return NextResponse.json({ error: 'تم إعداد حساب إدارة بالفعل — استخدم صفحة تسجيل الدخول' }, { status: 403 })
  }

  const { username, password } = await request.json()

  if (!username || typeof username !== 'string' || username.length < 3) {
    return NextResponse.json({ error: 'اسم المستخدم لازم يكون 3 أحرف على الأقل' }, { status: 400 })
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    return NextResponse.json({ error: 'الباسورد لازم يكون 8 أحرف على الأقل' }, { status: 400 })
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.adminUser.create({ data: { username, passwordHash } })

  return NextResponse.json({ ok: true })
}
