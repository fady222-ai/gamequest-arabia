import { NextRequest, NextResponse } from 'next/server'
import { getTilesRoot } from '@/lib/tiling'
import path from 'path'
import fs from 'fs/promises'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs' // مطلوب — قراءة ملفات من القرص مش متاحة في Edge

const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64'
)

// GET /api/tiles/{game}/{gamemap}/{z}/{x}/{y}.jpg
// بديل ديناميكي عن التقديم الثابت من /public — بيسمح بتخزين التايلز في
// أي مكان (زي Volume دائم في /data) مش مقيّد بمجلد public اللي بيتصفّر
// مع كل Build جديد.
export async function GET(request: NextRequest, { params }: { params: { path: string[] } }) {
  const segments = params.path || []

  // حماية Path Traversal — أي جزء فيه ".." أو "/" مرفوض فورًا
  if (segments.some(s => s.includes('..') || s.includes('/') || s.includes('\\'))) {
    return new NextResponse('Invalid path', { status: 400 })
  }
  if (segments.length !== 5) {
    return new NextResponse('Not found', { status: 404 })
  }

  const filePath = path.join(getTilesRoot(), ...segments)

  try {
    const data = await fs.readFile(filePath)
    return new NextResponse(data, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    // تايل مفقود (منطقة الخريطة دي لسه ماتولّدتش) — نرجّع بكسل شفاف
    // بدل خطأ 404 عشان مايكسرش شكل الخريطة في Leaflet
    return new NextResponse(TRANSPARENT_GIF, {
      status: 200,
      headers: { 'Content-Type': 'image/gif', 'Cache-Control': 'no-store' },
    })
  }
}
