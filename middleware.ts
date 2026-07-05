import { NextRequest, NextResponse } from 'next/server'
import { verifySession, SESSION_COOKIE } from '@/lib/session'

/**
 * حماية مسارات الإدارة عن طريق جلسة موقّعة (كوكي HttpOnly) بدل مفتاح
 * ثابت في متغيرات البيئة. تسجيل الدخول من /admin/login بيولّد الكوكي.
 *
 * الصفحات دي لازم تفضل مفتوحة دايمًا (وإلا هيحصل Redirect Loop):
 *   /admin/login, /admin/setup, /api/admin/login, /api/admin/logout, /api/admin/setup
 */
const PUBLIC_ADMIN_PATHS = [
  '/admin/login',
  '/admin/setup',
  '/api/admin/login',
  '/api/admin/logout',
  '/api/admin/setup',
]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/api/admin')
  if (!isAdminRoute) return NextResponse.next()
  if (PUBLIC_ADMIN_PATHS.some(p => pathname.startsWith(p))) return NextResponse.next()

  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) {
    // بدون سر التوقيع، مفيش طريقة نتحقق من أي جلسة بأمان — نقفل كل حاجة
    return isApiRoute(pathname)
      ? new NextResponse('Server not configured (NEXTAUTH_SECRET missing).', { status: 503 })
      : NextResponse.redirect(new URL('/admin/login', request.url))
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value
  const session = await verifySession(token, secret)

  if (!session) {
    return isApiRoute(pathname)
      ? new NextResponse('Unauthorized', { status: 401 })
      : NextResponse.redirect(new URL('/admin/login', request.url))
  }

  return NextResponse.next()
}

function isApiRoute(pathname: string) {
  return pathname.startsWith('/api/')
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
