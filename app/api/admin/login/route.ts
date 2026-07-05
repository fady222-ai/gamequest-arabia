import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { signSession, SESSION_COOKIE, SESSION_TTL_MS } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'الموقع غير مُعدّ بشكل صحيح (NEXTAUTH_SECRET مفقود)' }, { status: 503 })
  }

  const { username, password } = await request.json()
  if (!username || !password) {
    return NextResponse.json({ error: 'اسم المستخدم والباسورد مطلوبين' }, { status: 400 })
  }

  const admin = await prisma.adminUser.findUnique({ where: { username } })
  // رسالة موحّدة لأي فشل — تمنع أي حد من معرفة هل اسم المستخدم موجود أصلاً أم لا
  const genericError = NextResponse.json({ error: 'بيانات الدخول غير صحيحة' }, { status: 401 })

  if (!admin) return genericError
  const valid = await bcrypt.compare(password, admin.passwordHash)
  if (!valid) return genericError

  const token = await signSession({ sub: admin.id, exp: Date.now() + SESSION_TTL_MS }, secret)

  const res = NextResponse.json({ ok: true })
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  })
  return res
}
