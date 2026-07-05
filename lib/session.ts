/**
 * توقيع/تحقق جلسات بسيط باستخدام Web Crypto API (crypto.subtle) —
 * متوفرة في بيئة الـ Edge Runtime (اللي middleware.ts بيشتغل فيها)
 * وفي Node.js العادي في نفس الوقت، فمفيش مشكلة توافق بين الاتنين.
 *
 * السر المستخدم للتوقيع هو NEXTAUTH_SECRET (نفس المتغير المخطط له
 * أصلاً في .env.example) — مفيش أي متغير بيئة جديد مطلوب.
 */

const encoder = new TextEncoder()

async function getKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

export type SessionPayload = { sub: string; exp: number }

export async function signSession(payload: SessionPayload, secret: string): Promise<string> {
  const payloadB64 = btoa(JSON.stringify(payload))
  const key = await getKey(secret)
  const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64))
  const sigHex = Array.from(new Uint8Array(sigBuffer)).map(b => b.toString(16).padStart(2, '0')).join('')
  return `${payloadB64}.${sigHex}`
}

export async function verifySession(token: string | undefined | null, secret: string): Promise<SessionPayload | null> {
  if (!token) return null
  const [payloadB64, sigHex] = token.split('.')
  if (!payloadB64 || !sigHex) return null

  try {
    const key = await getKey(secret)
    const sigBytes = new Uint8Array((sigHex.match(/.{1,2}/g) || []).map(b => parseInt(b, 16)))
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payloadB64))
    if (!valid) return null

    const payload = JSON.parse(atob(payloadB64)) as SessionPayload
    if (!payload.exp || Date.now() > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

export const SESSION_COOKIE = 'gq_admin_session'
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 أيام
