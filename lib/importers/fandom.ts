import { ImportUserError } from './types'
import type { ImportAdapter, ImportResult, NormalizedItem } from './types'

/**
 * يسحب بيانات من "Interactive Maps" الخاصة بمواقع Fandom.
 * موثّق رسميًا من Fandom نفسها:
 *   https://{wiki}.fandom.com/wiki/Map:{اسم الخريطة}?action=raw
 * بيرجع JSON فيه كل الـ markers مع إحداثياتهم الأصلية ومجموعتهم (category).
 *
 * ⚠️ ملاحظة مهمة: مواقع Fandom عادةً خلف Cloudflare، وبتحجب كتير من
 * الطلبات الآلية الجاية من سيرفرات (Datacenter IPs زي Railway) حتى لو
 * الرابط نفسه عام ومتاح للجميع في المتصفح العادي. عشان كده الأداة دي
 * بتدعم طريقتين:
 *   أ) محاولة تلقائية (fetch من السيرفر) — بتنجح أحيانًا وتتحجب أحيانًا
 *   ب) لصق يدوي (rawJson) — تفتح رابط ?action=raw في متصفحك أنت (جلسة
 *      حقيقية، مش محجوبة أبدًا)، تنسخ اللي يظهرلك، وتلصقه هنا مباشرة
 *
 * الترخيص: محتوى Fandom عادةً CC-BY-SA — يجب ذكر المصدر عند العرض
 * (بنحفظ sourceUrl مع كل عنصر لنفس الغرض).
 */

const CATEGORY_TYPE_HINTS: Record<string, NormalizedItem['suggestedType']> = {
  weapon: 'WEAPON', gun: 'WEAPON', rifle: 'WEAPON',
  vehicle: 'CAR', car: 'CAR',
  heist: 'HEIST', robbery: 'HEIST',
  mission: 'STORY', story: 'STORY',
  side: 'SIDE', collectible: 'SIDE', jump: 'SIDE', stunt: 'SIDE',
  treasure: 'TREASURE', money: 'TREASURE', hidden: 'TREASURE',
  easter: 'EASTER_EGG', secret: 'EASTER_EGG', egg: 'EASTER_EGG',
}

function guessType(groupName: string): NormalizedItem['suggestedType'] {
  const lower = groupName.toLowerCase()
  for (const [key, type] of Object.entries(CATEGORY_TYPE_HINTS)) {
    if (lower.includes(key)) return type
  }
  return undefined
}

// User-Agent وHeaders تشبه متصفح حقيقي — بتقلل احتمالية الحجب لكن
// مش ضمان (لو الحماية Cloudflare Challenge حقيقي، محتاج طريقة (ب))
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8',
}

export const fandomAdapter: ImportAdapter = {
  key: 'fandom',
  label: 'خريطة تفاعلية من Fandom',
  description: 'يسحب النقاط من خريطة تفاعلية على أي ويكي Fandom. لو الجلب التلقائي اتحجب (403)، استخدم خيار "لصق يدوي".',

  async run(config): Promise<ImportResult> {
    // ── الوضع ب: لصق يدوي — يتخطى الحجب تمامًا لأن مفيش fetch من السيرفر أصلًا ──
    if (config.rawJson && String(config.rawJson).trim()) {
      let data: any
      try {
        data = JSON.parse(config.rawJson)
      } catch {
        throw new ImportUserError('النص الملصوق مش JSON صحيح — تأكد إنك نسخت المحتوى كامل من صفحة الـ ?action=raw')
      }
      const hint = config.sourceUrlHint ? String(config.sourceUrlHint) : undefined
      return parseFandomMapJson(data, hint)
    }

    // ── الوضع أ: محاولة تلقائية ──
    const wikiDomain: string = config.wikiDomain
    const mapName: string = config.mapName

    if (!wikiDomain || !mapName) {
      throw new ImportUserError('محتاج wikiDomain و mapName، أو الصق rawJson مباشرة')
    }
    if (!/^[a-z0-9-]+$/i.test(wikiDomain)) {
      throw new ImportUserError('اسم الويكي غير صالح — حروف وأرقام وشرطة بس')
    }

    const url = `https://${wikiDomain}.fandom.com/wiki/Map:${encodeURIComponent(mapName)}?action=raw`
    const res = await fetch(url, { headers: BROWSER_HEADERS })

    if (!res.ok) {
      if (res.status === 403) {
        throw new ImportUserError(
          `الموقع رفض الطلب الآلي (403) — على الأرجح Cloudflare بيحجب سيرفرنا. ` +
          `افتح الرابط ده في متصفحك: ${url} — وانسخ اللي يظهر والصقه في خيار "لصق يدوي" تحت.`
        )
      }
      throw new ImportUserError(`تعذّر الوصول للخريطة (${res.status}) — تأكد من اسم الويكي واسم الخريطة`)
    }

    const data = await res.json()
    return parseFandomMapJson(data, url)
  },
}

/** منطق التحويل المشترك — نفس الشكل سواء البيانات جاية من fetch أو من لصق يدوي */
function parseFandomMapJson(data: any, sourceUrl?: string): ImportResult {
  const markers: any[] = data.markers || []
  const groups: Record<string, any> = data.markerGroups || {}
  const bounds = data.image?.bounds as [[number, number], [number, number]] | undefined

  if (markers.length === 0) {
    return { items: [], sourceUrl, note: 'الخريطة موجودة لكن مفيهاش أي نقاط مسجّلة.' }
  }

  const [[latMin, lngMin], [latMax, lngMax]] = bounds ?? [[0, 0], [100, 100]]
  const latSpan = latMax - latMin || 1
  const lngSpan = lngMax - lngMin || 1

  const items: NormalizedItem[] = markers.map((m: any) => {
    const group = groups[m.type]
    const groupName = group?.name || m.type || ''
    const relY = (m.lat - latMin) / latSpan
    const relX = (m.lon - lngMin) / lngSpan

    return {
      titleEn: m.popup?.name || m.article || groupName || 'بدون اسم',
      descriptionEn: stripWikitext(m.popup?.description),
      sourceUrl: m.link || sourceUrl,
      relX: clamp01(relX),
      relY: clamp01(1 - relY),
      suggestedType: guessType(groupName),
    }
  })

  return {
    items,
    sourceUrl,
    note: `تم السحب من مجموعة "${data.name || 'بدون اسم'}" — ${items.length} عنصر. تذكّر ذكر المصدر (CC-BY-SA).`,
  }
}

function stripWikitext(text?: string): string | undefined {
  if (!text) return undefined
  return text.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, (_m, p1, p2) => (p2 ? p2.slice(1) : p1))
    .replace(/'''?/g, '')
    .trim()
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n))
}
