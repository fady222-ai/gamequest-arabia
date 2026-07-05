import { ImportUserError } from './types'
import type { ImportAdapter, ImportResult, NormalizedItem } from './types'

/**
 * محوّل عام يشتغل مع أي ويكي مبني على MediaWiki — مش بس Fandom.
 * ده بيغطي مواقع كتير زي wiki.gg وويكيات مستقلة كتير من ألعاب مختلفة،
 * لأن api.php هو معيار قياسي، مش حاجة خاصة بموقع معيّن.
 *
 * الطريقة: نديله اسم تصنيف (Category) زي "Missions" أو "Weapons"،
 * وهو يجيب كل صفحات التصنيف ده + أول فقرة من كل صفحة كوصف.
 *
 * ملاحظة مهمة: المصدر ده مش دايمًا بيوفر إحداثيات دقيقة (معظم صفحات
 * الويكي نص ووصف بس) — فالعناصر الناتجة غالبًا هتحتاج تحديد يدوي
 * لمكانها على الخريطة من قائمة المراجعة.
 *
 * ⚠️ حماية SSRF: baseUrl مُدخل من المستخدم وبيُستخدم في fetch من السيرفر —
 * لازم نتأكد إنه رابط https عام ومش بيشاور على شبكة داخلية (localhost,
 * 169.254.x.x metadata endpoints, 10.x/172.16-31.x/192.168.x الشبكات
 * الخاصة) قبل ما نعمل أي طلب بيه.
 */

function assertSafePublicUrl(rawUrl: string): URL {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new ImportUserError('baseUrl مش رابط صحيح')
  }

  if (parsed.protocol !== 'https:') {
    throw new ImportUserError('baseUrl لازم يبدأ بـ https://')
  }

  const hostname = parsed.hostname.toLowerCase()
  const blockedExact = ['localhost', '0.0.0.0', '::1', 'metadata.google.internal']
  if (blockedExact.includes(hostname)) {
    throw new ImportUserError('رابط غير مسموح به')
  }

  // منع أي IP خاص/داخلي (شبكات خاصة، loopback، link-local بما فيها AWS/GCP metadata)
  const ipPatterns = [
    /^127\./, /^10\./, /^192\.168\./,
    /^172\.(1[6-9]|2\d|3[0-1])\./,
    /^169\.254\./, // link-local — بيغطي endpoints الميتاداتا في كل مزودي السحابة
    /^0\./, /^::1$/, /^fc00:/, /^fe80:/,
  ]
  if (ipPatterns.some(re => re.test(hostname))) {
    throw new ImportUserError('رابط غير مسموح به (عنوان شبكة داخلية)')
  }

  return parsed
}

export const mediawikiAdapter: ImportAdapter = {
  key: 'mediawiki',
  label: 'تصنيف من أي ويكي (MediaWiki)',
  description: 'يجيب أسماء ووصف كل الصفحات في تصنيف معيّن من أي ويكي قياسي — بدون إحداثيات، تحتاج تحديد يدوي.',

  async run(config): Promise<ImportResult> {
    const rawBaseUrl: string = config.baseUrl?.replace(/\/$/, '')
    const category: string = config.category
    const limit: number = Math.min(config.limit || 50, 200)

    if (!rawBaseUrl || !category) {
      throw new ImportUserError('محتاج baseUrl و category')
    }

    const validated = assertSafePublicUrl(rawBaseUrl)
    const baseUrl = validated.origin

    const listUrl = `${baseUrl}/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent('Category:' + category)}&cmlimit=${limit}&format=json&origin=*`
    const listRes = await fetch(listUrl, { headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
      } })
    if (!listRes.ok) throw new ImportUserError(`تعذّر الوصول للويكي (${listRes.status})`)
    const listData = await listRes.json()
    const pages: { pageid: number; title: string }[] = listData.query?.categorymembers || []

    if (pages.length === 0) {
      return { items: [], note: 'مفيش صفحات في التصنيف ده — تأكد من الاسم بالظبط (حساس لحالة الأحرف).' }
    }

    // نجيب مقتطف (extract) قصير لكل صفحة في طلب واحد
    const titles = pages.map(p => p.title).join('|')
    const extractUrl = `${baseUrl}/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exchars=300&titles=${encodeURIComponent(titles)}&format=json&origin=*`
    const extractRes = await fetch(extractUrl, { headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
      } })
    const extractData = extractRes.ok ? await extractRes.json() : { query: { pages: {} } }
    const extractPages: Record<string, any> = extractData.query?.pages || {}
    const extractByTitle = new Map<string, string>()
    Object.values(extractPages).forEach((p: any) => {
      if (p.title && p.extract) extractByTitle.set(p.title, p.extract)
    })

    const items: NormalizedItem[] = pages.map(p => ({
      titleEn: p.title,
      descriptionEn: extractByTitle.get(p.title),
      sourceUrl: `${baseUrl}/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      // مفيش إحداثيات من المصدر ده — هتتحدد وقت المراجعة
    }))

    return {
      items,
      note: `${items.length} عنصر من تصنيف "${category}" — كلهم محتاجين تحديد مكانهم على الخريطة يدويًا.`,
    }
  },
}
