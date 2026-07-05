# 🗺️ GameQuest Arabia — دليل التشغيل الكامل على Railway

> **المشروع:** موقع خرائط تفاعلية للألعاب (نظام Tiles + استيراد بيانات + إدارة)
> **التقنيات:** Next.js 14.2 · Prisma ORM · PostgreSQL · Tailwind CSS · Leaflet · Sharp
> **الـ Hosting:** Railway.app فقط — بدون أي تشغيل على جهازك ولا CLI

---

## 📁 هيكل المشروع الحالي

```
gamequest-arabia/
├── app/
│   ├── layout.tsx                    ← الـ Layout الرئيسي + مانع وميض الثيم
│   ├── page.tsx                      ← الصفحة الرئيسية
│   ├── globals.css                   ← الـ CSS العام (نهاري/ليلي)
│   ├── games/[slug]/
│   │   ├── page.tsx                  ← صفحة اللعبة (Server Component)
│   │   └── GameMapClient.tsx         ← الخريطة التفاعلية (Tiles + فلاتر + بحث)
│   ├── admin/
│   │   ├── setup/page.tsx            ← إعداد أول حساب إدارة (يقفل نفسه تلقائيًا)
│   │   ├── login/page.tsx            ← تسجيل دخول الإدارة
│   │   └── (protected)/              ← صفحات محمية بالجلسة (Layout مشترك بنافيجيشن)
│   │       ├── layout.tsx
│   │       ├── games/                ← رفع صور الخرائط + توليد Tiles تلقائيًا
│   │       └── import/               ← استيراد أهداف من مصادر خارجية
│   └── api/
│       ├── games/route.ts
│       ├── markers/route.ts          ← محمي بجلسة الإدارة
│       ├── tiles/[...path]/route.ts  ← تقديم التايلز (بديل عن /public الثابت)
│       └── admin/
│           ├── setup/route.ts
│           ├── login/route.ts
│           ├── logout/route.ts
│           ├── games/                ← إنشاء ألعاب وخرائط
│           ├── maps/[mapId]/
│           │   ├── upload/route.ts   ← رفع صورة + توليد Tiles
│           │   └── status/route.ts   ← هل الخريطة جاهزة؟
│           └── import/               ← تشغيل + مراجعة عمليات الاستيراد
├── lib/
│   ├── prisma.ts                     ← Prisma Client Singleton
│   ├── session.ts                    ← توقيع/تحقق جلسات الإدارة (Web Crypto)
│   ├── tiling.ts                     ← منطق تقسيم الصورة لـ Tiles (مُختبر)
│   ├── theme-provider.tsx            ← حالة الوضع الليلي/النهاري
│   └── importers/                    ← أدوات الاستيراد (Fandom, MediaWiki, يدوي)
├── components/
│   └── theme-toggle.tsx
├── prisma/
│   ├── schema.prisma                 ← Game → GameMap → Marker + AdminUser + Import*
│   └── seed.js                       ← بيانات GTA V الأولية (45 هدف)
├── scripts/
│   ├── generate-tiles.js             ← بديل CLI لرفع الخريطة (للي مفضّل الـ Shell)
│   └── generate-placeholder.js       ← Tiles وهمية للاختبار السريع
├── middleware.ts                     ← حماية /admin و /api/admin بجلسة موقّعة
├── IMPORT_SYSTEM.md                  ← شرح تفصيلي لنظام الاستيراد
├── .env.example
├── next.config.js                    ← Security Headers + rewrite لمسار /tiles
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## 🐙 الخطوة 1 — رفع الكود على GitHub

> كل الخطوات هنا من المتصفح، بدون أي Terminal على جهازك.

### 1.1 إنشاء Repository جديد
1. افتح **[github.com](https://github.com)** وسجّل دخول
2. اضغط **"+"** أعلى الصفحة ← **"New repository"**
3. اسم الـ Repository: `gamequest-arabia`
4. **لا تضف** README أو .gitignore (موجودين أصلاً في الملفات)
5. اضغط **"Create repository"**

### 1.2 رفع الملفات
فك ضغط `gamequest-arabia.zip`، ثم من أي طريقة تفضّلها:

**أ) من واجهة GitHub مباشرة (drag & drop):**
افتح صفحة الـ Repository الفاضية → اسحب كل الملفات والمجلدات → اكتب رسالة Commit → **"Commit changes"**

**ب) لو مرتاح بالـ CLI:**
```bash
cd gamequest-arabia
git init
git add .
git commit -m "Initial commit - GameQuest Arabia"
git branch -M main
git remote add origin https://github.com/USERNAME/gamequest-arabia.git
git push -u origin main
```

---

## 🛤️ الخطوة 2 — إعداد مشروع Railway

### 2.1 إنشاء حساب وربط الـ Repo
1. **[railway.app](https://railway.app)** ← **"Login with GitHub"**
2. **"New Project"** ← **"Deploy from GitHub repo"**
3. امنح Railway صلاحية الوصول لـ `gamequest-arabia` واختاره
4. أول Deploy هيفشل دلوقتي (مفيش Database لسه) — طبيعي جدًا، كمّل

### 2.2 إضافة PostgreSQL
داخل نفس المشروع: **"+ New"** ← **"Database"** ← **"Add PostgreSQL"**، وانتظر لحد ما تبقى **"Running"** ✅

---

## 🔑 الخطوة 3 — متغيرات البيئة

اضغط على خدمة **gamequest-arabia** ← تبويب **"Variables"**:

| المتغير | القيمة | ملاحظة |
|---|---|---|
| `DATABASE_URL` | اضغط **"Add Reference"** ← `Postgres` ← `DATABASE_URL` | يتحدّث تلقائيًا لو الداتابيز اتغيّرت |
| `NEXTAUTH_SECRET` | أي نص عشوائي طويل (32+ حرف) | **مطلوب** — بيوقّع جلسات دخول الإدارة. بدونه، صفحات `/admin` هتترفض تلقائيًا |
| `NODE_ENV` | `production` | |

> 💡 `NEXTAUTH_SECRET` هنا **مش اسم مكتبة NextAuth** — إحنا مستخدمينه كاسم تقليدي لمتغيّر توقيع الجلسات بتاعنا الخاص (`lib/session.ts`). مفيش أي مكتبة NextAuth مثبّتة فعليًا في المشروع.

---

## ⚙️ الخطوة 4 — أوامر البناء والتشغيل

تبويب **"Settings"** في خدمة gamequest-arabia:

- **Build Command:** `npm install && npx prisma generate && npm run build`
- **Start Command:** `npm start`

اضغط **"Redeploy"** من تبويب **"Deployments"**.

> ملاحظة: المشروع بيستخدم `sharp` (لتوليد Tiles) و`bcryptjs` (لتشفير كلمات السر) — الاتنين بيتثبّتوا تلقائيًا مع `npm install`، مفيش إعداد إضافي مطلوب.

---

## 🗄️ الخطوة 5 — إعداد قاعدة البيانات (من Railway Shell)

اضغط على خدمة **gamequest-arabia** ← تبويب **"Shell"**:

```bash
npx prisma db push
```
```
✔ Your database is now in sync with your Prisma schema.
```

```bash
node prisma/seed.js
```
```
🌱 Starting seed...
✅ Game ready: جراند ثيفت أوتو 5
✅ Created 45 markers across all districts
🎮 Seed مكتمل!
```

---

## 💾 الخطوة 6 — إعداد تخزين دائم (Railway Volume) — مهم جدًا

> ⚠️ **اقرأ الخطوة دي قبل ما ترفع أي خريطة.** بدونها، أي صورة أو Tiles ترفعها من لوحة الإدارة هتتمسح تلقائيًا مع أول Redeploy جديد، لأن Railway بيبني الـ Container من الصفر من GitHub في كل مرة.

### 6.1 إنشاء الـ Volume
1. داخل مشروعك في Railway، اضغط على خدمة **gamequest-arabia**
2. اضغط **"+ New"** (أو من قائمة الخدمة) ← اختار **"Volume"**
3. حدد مسار التركيب (Mount Path): `/data`
4. احفظ — Railway هيربط قرص دائم في المسار ده، وهيفضل موجود مهما عملت Redeploy

### 6.2 توجيه التطبيق لاستخدامه
في تبويب **"Variables"** لنفس الخدمة، أضف:

| المتغير | القيمة |
|---|---|
| `TILES_DIR` | `/data/tiles` |

بمجرد إضافة المتغير ده، أي خريطة ترفعها من لوحة الإدارة أو أي تايلز تولّدها بالـ CLI هتتخزن في `/data/tiles` بدل مجلد المشروع المؤقت — وتفضل موجودة للأبد.

> بدون `TILES_DIR`، النظام بيستخدم `public/tiles` كافتراضي (يشتغل تمام للتجربة السريعة، لكن مش دائم في الإنتاج).

---

## 🖼️ الخطوة 7 — رفع خريطة اللعبة من لوحة الإدارة (الطريقة الجديدة)

بعد ما تعمل حساب الإدارة (الخطوة التالية)، هتقدر ترفع أي خريطة من المتصفح مباشرة:

1. افتح `https://your-app.railway.app/admin/games`
2. **"+ لعبة جديدة"** — لو اللعبة مش موجودة أصلاً
3. جوه اللعبة، **"+ خريطة جديدة"** (اسم + slug، مثلاً `main`)
4. اضغط **"رفع صورة"** واختار صورة الخريطة من جهازك (حتى Ultra Quality، حد أقصى 30MB)
5. النظام بيولّد كل مستويات التكبير تلقائيًا (ممكن تاخد دقيقة لصور كبيرة) ويظهرلك 🟢 **جاهزة**
6. اضغط **"استورد الأهداف ←"** — بيوديك مباشرة لصفحة الاستيراد بنفس الخريطة محددة تلقائيًا

### بديل CLI (لو مفضّل الـ Shell)
لسه متاح لمين عايز يشتغل بالسكربتات القديمة:
```bash
npm run tiles:placeholder -- --game gta-5 --gamemap main --maxzoom 4
npm run tiles:generate -- --input input/gta5-map.jpg --game gta-5 --gamemap main --maxzoom 5
```

> ⚠️ تفاصيل قانونية حول استخدام صور خرائط الألعاب الحقيقية اتناقشت سابقًا في المحادثة — راجعها قبل رفع أي صورة محمية بحقوق نشر.

---

## 👤 الخطوة 8 — إنشاء حساب الإدارة الأول

1. افتح `https://your-app.railway.app/admin/setup`
2. حدد اسم مستخدم وباسورد (8 أحرف على الأقل)
3. الصفحة دي **تقفل نفسها تلقائيًا** بعد أول استخدام — أي محاولة دخول تانية هترفض

بعدها ادخل من `https://your-app.railway.app/admin/login` في أي وقت.

---

## 🌐 الخطوة 9 — توليد رابط الموقع

تبويب **"Settings"** ← **"Networking"** ← **"Generate Domain"**

---

## ✅ الخطوة 10 — التحقق النهائي

```
[ ] الصفحة الرئيسية فتحت وتظهر GTA V
[ ] /games/gta-5 يفتح الخريطة مع الأهداف
[ ] الفلاتر والبحث شغالين
[ ] الوضع الليلي/النهاري بيتبدّل من الزرار وبيفتكر الاختيار
[ ] /admin/setup اشتغل وعمل الحساب الأول
[ ] /admin/setup بعد كده بيرفض (يقول "الإعداد اتقفل بالفعل")
[ ] /admin/login بيدخلك على /admin/import
[ ] /admin/games ظاهر في القائمة العلوية وبتقدر تتنقل بينه وبين /admin/import
[ ] رفع صورة خريطة من /admin/games بيولّد Tiles وبيظهر 🟢 جاهزة
[ ] بعد Redeploy تجريبي، الخريطة المرفوعة لسه موجودة (يعني الـ Volume شغال صح)
[ ] تسجيل الدخول من غير كوكي صحيح بيرجّع لصفحة /admin/login تلقائيًا
[ ] /api/games بيرجع JSON صحيح
```

---

## 🔁 لو عدّلت الكود لاحقًا
عدّل مباشرة على GitHub أو ادفع Commit جديد — Railway بيعمل Deploy تلقائي، صفر تدخل يدوي.

---

## 📥 نظام استيراد الأهداف

تفاصيل كاملة في **`IMPORT_SYSTEM.md`** المرفق في المشروع. باختصار:
- `/admin/import` (محمي بتسجيل الدخول) — يسحب بيانات من Fandom Wiki، أي MediaWiki تاني، أو JSON يدوي
- العناصر بتدخل "طابور مراجعة" — تعتمدها أو تحدد مكانها بالضغط على الخريطة قبل ما تظهر للعموم

---

## ❌ حل المشاكل الشائعة

### الـ Deploy فشل (Build Failed)
تبويب **"Deployments"** ← افتح الفاشل (أحمر) ← **"View Logs"** ← دوّر على أول سطر فيه `Error`

### صفحات `/admin` بترجع 503
`NEXTAUTH_SECRET` مش متظبط في Variables — الموقع بيقفل الإدارة تلقائيًا بدونه (أمان افتراضي)

### `/admin/setup` بيقول "الإعداد اتقفل بالفعل" ونسيت الباسورد
من **Shell**:
```bash
npx prisma studio
```
افتح جدول `AdminUser` واحذف الصف، وهتقدر تعمل `/admin/setup` من الأول

### الخريطة مش ظاهرة / رمادي فاضي
لسه ما ولّدتش الـ Tiles (من `/admin/games` أو CLI) — جرب `npm run tiles:placeholder` الأول للتأكد إن المشكلة مش في حاجة تانية

### الخريطة كانت شغالة واختفت بعد تحديث كود جديد
أكيد مفيش Volume متصل، أو `TILES_DIR` مش متظبط عليه — راجع الخطوة 6. من غيره، أي صورة بتتخزن على قرص مؤقت بيتصفّر مع كل Redeploy.

### رفع الصورة من `/admin/games` بيفشل أو بياخد وقت طويل جدًا
- تأكد إن الصورة JPEG/PNG/WebP وأصغر من 30MB
- صور بدقة Ultra + مستوى zoom عالي (5+) ممكن تاخد دقيقة أو أكتر — ده طبيعي، سيب الصفحة مفتوحة لحد ما ترجع رسالة النجاح
- Railway بيقفل أي طلب أطول من 5 دقائق تقريبًا — لو الصورة ضخمة جدًا، قلّل `maxNativeZoom` أو استخدم CLI بدل المتصفح

### `npx prisma db push` بيدي Error
تأكد إن خدمة **Postgres** حالتها **"Running"** (دائرة خضراء)

### عايز تشوف بيانات الـ Database بصريًا
من تبويب **Postgres** ← **"Data"**، أو من **Shell**: `npx prisma studio`

---

## 📋 Checklist سريع

```
[ ] الكود اترفع على GitHub
[ ] Railway اتربط بالـ Repo + PostgreSQL اتضاف
[ ] DATABASE_URL (Reference) + NEXTAUTH_SECRET + NODE_ENV مضافين
[ ] Build/Start Commands مظبوطين
[ ] npx prisma db push + node prisma/seed.js اشتغلوا
[ ] Volume متصل + TILES_DIR مظبوط (خطوة 6)
[ ] Tiles اتولّدت (من /admin/games أو CLI)
[ ] حساب الإدارة الأول اتعمل من /admin/setup
[ ] Domain اتولد
[ ] كل بنود خطوة 10 ✅
```

---

## 🔜 الخطوات القادمة

- [ ] إضافة ألعاب جديدة (GTA San Andreas, RDR2...) — الآن من `/admin/games` مباشرة، بدون CLI
- [ ] Rate Limiting على الـ API routes العامة
- [ ] نظام صلاحيات متعدد المستويات (Admin/Editor) بدل حساب واحد
- [ ] ترقية Next.js لإصدار 15 (بعد اختبار التوافق) — راجع تقرير الفحص الأمني

---

*دليل GameQuest Arabia — محدّث ليعكس نظام الـ Tiles، الاستيراد، والإدارة*
