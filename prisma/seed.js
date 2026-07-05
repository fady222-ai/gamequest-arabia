const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// ─── Marker data ─────────────────────────────────────────────────────────────
// lat = distance from TOP of map image (0-2048)
// lng = distance from LEFT of map image (0-2048)
const GTA5_MARKERS = [
  // HILLS (north-west)
  { titleAr: 'سيارة سباق في الممر الخاص',   titleEn: 'Race Car at Private Drive',  descriptionAr: 'سيارة رياضية فاخرة متوقفة في ممر فيلا مهجورة أعلى التلال الشمالية.', lat: 220, lng: 220, type: 'CAR',     character: null,       difficulty: 'EASY' },
  { titleAr: 'سرقة لوحة فنية',               titleEn: 'Art Heist',                  descriptionAr: 'مهمة جانبية: تسلل لمعرض خاص واسرق لوحة أصلية قبل وصول الحراسة.',     lat: 300, lng: 320, type: 'SIDE',    character: 'Franklin', difficulty: 'MEDIUM' },
  { titleAr: 'زيارة العميل الغامض',          titleEn: 'The Mysterious Client',       descriptionAr: 'مايكل يلتقي عميلاً سابقاً في فيلا منعزلة لعقد صفقة محفوفة بالمخاطر.',  lat: 260, lng: 420, type: 'STORY',  character: 'Michael',  difficulty: 'EASY' },
  { titleAr: 'تعقب هارب',                    titleEn: 'Fugitive Chase',              descriptionAr: 'مطاردة سريعة عبر الطرق المتعرجة لتلال الشمال للقبض على هارب.',          lat: 420, lng: 260, type: 'SIDE',    character: 'Trevor',   difficulty: 'HARD' },
  { titleAr: 'دراجة نارية رياضية',           titleEn: 'Sports Bike Spawn',           descriptionAr: 'دراجة نارية نادرة تظهر بشكل عشوائي قرب أحد الفلل الفخمة.',              lat: 380, lng: 500, type: 'CAR',     character: null,       difficulty: 'EASY' },
  { titleAr: 'اجتماع في الفيلا',             titleEn: 'Villa Meeting',               descriptionAr: 'اجتماع سري بين قادة العصابات لتقسيم المناطق قبل بدء الخطة الكبرى.',     lat: 260, lng: 600, type: 'STORY',  character: 'Michael',  difficulty: 'MEDIUM' },
  { titleAr: 'مخزن أسلحة سري',              titleEn: 'Hidden Weapon Cache',         descriptionAr: 'قبو مخفي تحت أحد المنازل المهجورة يحتوي على ترسانة أسلحة كاملة.',       lat: 500, lng: 380, type: 'WEAPON', character: null,       difficulty: 'MEDIUM' },
  { titleAr: 'حراسة قافلة',                 titleEn: 'Convoy Escort',               descriptionAr: 'رافق قافلة شحن ثمينة عبر الطرق الجبلية وادفع عن أي هجوم مفاجئ.',       lat: 380, lng: 160, type: 'SIDE',    character: 'Franklin', difficulty: 'MEDIUM' },

  // MOUNTAIN (north-east)
  { titleAr: 'بندقية قنص القمة',             titleEn: 'Summit Sniper Rifle',         descriptionAr: 'بندقية قنص مجانية مخبأة عند نقطة المراقبة في أعلى الجبل.',               lat: 200, lng: 1620, type: 'WEAPON', character: null,       difficulty: 'EASY' },
  { titleAr: 'ظاهرة غامضة فوق القمة',       titleEn: 'Summit Mystery',              descriptionAr: 'أضواء غريبة تظهر فوق قمة الجبل في ساعات محددة من الليل.',                 lat: 320, lng: 1750, type: 'EASTER_EGG', character: null,  difficulty: 'HARD' },
  { titleAr: 'تسلق المنحدر الصعب',          titleEn: 'Hard Slope Climb',            descriptionAr: 'مسار تسلق خطير يؤدي إلى منصة مخفية بإطلالة كاملة على المدينة.',          lat: 450, lng: 1550, type: 'SIDE',    character: 'Trevor',   difficulty: 'HARD' },
  { titleAr: 'كنز الكهف المنسي',            titleEn: 'Forgotten Cave Treasure',     descriptionAr: 'كهف قديم في عمق الجبل يخبئ صندوقاً مليئاً بالمال من جريمة قديمة.',       lat: 500, lng: 1850, type: 'TREASURE', character: null,    difficulty: 'HARD' },
  { titleAr: 'كمين الممر الجبلي',           titleEn: 'Mountain Pass Ambush',        descriptionAr: 'تيرفور يقع في كمين أثناء عبوره الممر الضيق المؤدي لأعلى الجبل.',          lat: 560, lng: 1480, type: 'STORY',  character: 'Trevor',   difficulty: 'HARD' },

  // DOWNTOWN (center)
  { titleAr: 'بداية الخطة',                 titleEn: 'The Plan Begins',             descriptionAr: 'مايكل وفرانكلين يضعان أساس أول عملية مشتركة بينهما في وسط المدينة.',      lat: 750, lng: 900, type: 'STORY',  character: 'Michael',  difficulty: 'EASY' },
  { titleAr: 'اجتماع العصابة',              titleEn: 'Gang Meeting',                descriptionAr: 'لقاء متوتر بين أعضاء العصابة لتحديد الأدوار قبل السطو الكبير.',            lat: 800, lng: 1050, type: 'STORY',  character: null,      difficulty: 'EASY' },
  { titleAr: 'سطو متجر المجوهرات',          titleEn: 'The Jewel Store Job',         descriptionAr: 'أول سطو كبير، فريق مايكل يقتحم متجر مجوهرات فاخر وسط المدينة.',           lat: 780, lng: 1180, type: 'HEIST',  character: 'Michael',  difficulty: 'MEDIUM' },
  { titleAr: 'ملاحقة في الشوارع',           titleEn: 'Street Chase',                descriptionAr: 'مطاردة عالية السرعة عبر شوارع وسط المدينة المزدحمة.',                       lat: 900, lng: 950, type: 'SIDE',    character: 'Franklin', difficulty: 'MEDIUM' },
  { titleAr: 'تبادل في الزقاق',             titleEn: 'Alley Exchange',              descriptionAr: 'صفقة سرية تنتهي بشكل غير متوقع في أحد أزقة وسط المدينة.',                  lat: 950, lng: 1100, type: 'STORY',  character: 'Michael',  difficulty: 'MEDIUM' },
  { titleAr: 'رشاش في السقيفة',            titleEn: 'Shed Rifle',                  descriptionAr: 'سلاح رشاش قوي مخبأ داخل سقيفة صيانة مهجورة وسط المدينة.',                  lat: 1000, lng: 1250, type: 'WEAPON', character: null,      difficulty: 'MEDIUM' },
  { titleAr: 'سيارة الموقف السري',          titleEn: 'Underground Parking Car',     descriptionAr: 'سيارة نادرة تظهر في موقف سيارات تحت الأرض وسط المدينة.',                   lat: 1050, lng: 850, type: 'CAR',    character: null,       difficulty: 'EASY' },
  { titleAr: 'الفخ',                        titleEn: 'The Trap',                    descriptionAr: 'خطة تبدو مثالية تتحول إلى فخ محكم في قلب وسط المدينة.',                     lat: 1100, lng: 1000, type: 'STORY',  character: null,      difficulty: 'HARD' },
  { titleAr: 'حماية شاهد',                 titleEn: 'Witness Protection',          descriptionAr: 'مهمة مرافقة شاهد مهم عبر شوارع المدينة المزدحمة.',                          lat: 1130, lng: 1150, type: 'SIDE',    character: 'Michael', difficulty: 'MEDIUM' },
  { titleAr: 'نهاية الفصل الأول',           titleEn: 'End of Act One',              descriptionAr: 'مهمة قصة محورية تغلق الفصل الأول وتمهد لتحالف الشخصيات الثلاث.',           lat: 1150, lng: 1280, type: 'STORY',  character: null,       difficulty: 'MEDIUM' },

  // SUBURBS (south-center)
  { titleAr: 'عودة فرانكلين للحي',          titleEn: 'Franklin Returns',            descriptionAr: 'فرانكلين يعود لحيه القديم لتسوية حساب عالق منذ سنوات.',                    lat: 1280, lng: 650, type: 'STORY',  character: 'Franklin', difficulty: 'EASY' },
  { titleAr: 'سباق شوارع ليلي',             titleEn: 'Night Street Race',           descriptionAr: 'سباق غير رسمي بين سيارات معدلة في شوارع الضواحي بعد منتصف الليل.',         lat: 1320, lng: 750, type: 'SIDE',    character: null,       difficulty: 'MEDIUM' },
  { titleAr: 'سيارة الجيران',               titleEn: 'Neighbor\'s Car',             descriptionAr: 'سيارة عائلية معدلة بمحرك قوي، مركونة أمام أحد منازل الحي.',                lat: 1360, lng: 850, type: 'CAR',     character: null,       difficulty: 'EASY' },
  { titleAr: 'توصيل بضاعة مشبوهة',         titleEn: 'Suspicious Delivery',         descriptionAr: 'مهمة توصيل سريعة عبر شوارع الضواحي قبل وصول الشرطة.',                      lat: 1480, lng: 620, type: 'SIDE',    character: null,       difficulty: 'MEDIUM' },
  { titleAr: 'خيانة قديمة',                titleEn: 'Old Betrayal',                descriptionAr: 'سر قديم يطفو على السطح ويهدد بتفكيك تحالف الأصدقاء الثلاثة.',               lat: 1460, lng: 900, type: 'STORY',  character: 'Franklin', difficulty: 'HARD' },

  // AIRPORT (south-west)
  { titleAr: 'سرقة شحنة جوية',              titleEn: 'Air Cargo Heist',             descriptionAr: 'سطو معقد يستهدف طائرة شحن قبل إقلاعها من المطار مباشرة.',                  lat: 1350, lng: 300, type: 'HEIST',  character: 'Trevor',   difficulty: 'HARD' },
  { titleAr: 'هروب عبر المدرج',             titleEn: 'Runway Escape',               descriptionAr: 'مطاردة متوترة على مدرج المطار تنتهي بقفزة محفوفة بالمخاطر.',                lat: 1400, lng: 450, type: 'STORY',  character: 'Trevor',   difficulty: 'HARD' },
  { titleAr: 'صندوق أسلحة عسكري',          titleEn: 'Military Weapon Crate',       descriptionAr: 'صندوق ذخيرة وأسلحة عسكرية ثقيلة بالقرب من حظائر الطائرات.',               lat: 1500, lng: 550, type: 'WEAPON', character: null,       difficulty: 'MEDIUM' },
  { titleAr: 'تهريب عبر الحدود',            titleEn: 'Border Smuggling',            descriptionAr: 'نقل بضاعة حساسة عبر نقطة تفتيش قريبة من المطار.',                          lat: 1550, lng: 250, type: 'SIDE',    character: 'Trevor',   difficulty: 'MEDIUM' },

  // HARBOR (south-east)
  { titleAr: 'سطو شحنة الميناء',            titleEn: 'Port Cargo Heist',            descriptionAr: 'سطو ضخم يستهدف شحنة أسلحة مخفية في عمق المياه قرب الميناء.',               lat: 1600, lng: 1600, type: 'HEIST', character: 'Trevor',   difficulty: 'HARD' },
  { titleAr: 'حقيبة غارقة',                titleEn: 'Sunken Bag',                  descriptionAr: 'حقيبة مليئة بالمال مخبأة تحت الماء قرب أحد أرصفة الميناء.',                 lat: 1620, lng: 1750, type: 'TREASURE', character: null,    difficulty: 'MEDIUM' },
  { titleAr: 'اللقاء الأخير',               titleEn: 'The Final Meeting',           descriptionAr: 'اجتماع حاسم بين الشخصيات الثلاث يحدد مصير التحالف بينهم.',                  lat: 1680, lng: 1550, type: 'STORY',  character: null,       difficulty: 'MEDIUM' },
  { titleAr: 'تهريب بحري',                  titleEn: 'Maritime Smuggling',          descriptionAr: 'نقل بضاعة عبر قارب سريع بعيداً عن أنظار خفر السواحل.',                      lat: 1670, lng: 1820, type: 'SIDE',    character: null,       difficulty: 'MEDIUM' },

  // DESERT (east)
  { titleAr: 'مخبأ في الصحراء',             titleEn: 'Desert Hideout',              descriptionAr: 'تيرفور يقود نحو مخبأ نائي وسط الكثبان الرملية لإخفاء أدلة مهمة.',         lat: 850, lng: 1550, type: 'STORY',  character: 'Trevor',   difficulty: 'MEDIUM' },
  { titleAr: 'سباق صحراوي',                titleEn: 'Desert Race',                 descriptionAr: 'سباق دراجات رباعية عبر الكثبان الرملية بمكافأة مالية كبيرة للفائز.',        lat: 900, lng: 1700, type: 'SIDE',    character: null,       difficulty: 'MEDIUM' },
  { titleAr: 'سطو القافلة الصحراوية',       titleEn: 'Desert Convoy Heist',         descriptionAr: 'كمين محكم لاعتراض قافلة شاحنات تنقل بضاعة ثمينة عبر الصحراء.',             lat: 1050, lng: 1480, type: 'HEIST',  character: 'Trevor',   difficulty: 'HARD' },
  { titleAr: 'قاذفة صواريخ مخفية',         titleEn: 'Hidden RPG',                  descriptionAr: 'سلاح ثقيل نادر مدفون قرب حطام طائرة قديمة في عمق الصحراء.',                lat: 1100, lng: 1800, type: 'WEAPON', character: null,       difficulty: 'HARD' },
  { titleAr: 'إشارة راديو غريبة',           titleEn: 'Strange Radio Signal',        descriptionAr: 'إشارة راديو مشفرة تتكرر من نقطة واحدة وسط الصحراء كل ليلة.',               lat: 1180, lng: 1600, type: 'EASTER_EGG', character: null,  difficulty: 'MEDIUM' },
  { titleAr: 'شاحنة معدلة نادرة',          titleEn: 'Rare Modified Truck',         descriptionAr: 'شاحنة صحراوية معدلة بإطارات ضخمة، تظهر بالقرب من محطة وقود مهجورة.',       lat: 1200, lng: 1750, type: 'CAR',     character: null,       difficulty: 'EASY' },

  // SCATTERED
  { titleAr: 'كنز الشاطئ المنسي',          titleEn: 'Forgotten Beach Treasure',    descriptionAr: 'صندوق دفن قديم على الشاطئ الجنوبي يظهر فقط وقت الجزر.',                    lat: 1700, lng: 1000, type: 'TREASURE', character: null,    difficulty: 'MEDIUM' },
  { titleAr: 'نقطة تفتيش مشبوهة',          titleEn: 'Suspicious Checkpoint',       descriptionAr: 'حاجز غير رسمي يقطع الطريق الرئيسي، يستحق التحقيق فيه بحذر.',               lat: 900, lng: 430, type: 'STORY',   character: null,       difficulty: 'EASY' },
]

async function main() {
  console.log('🌱 Starting seed...')

  // ── GTA 5 ────────────────────────────────────────────────────────
  const gta5 = await prisma.game.upsert({
    where: { slug: 'gta-5' },
    update: { isActive: true },
    create: {
      name: 'Grand Theft Auto V',
      nameAr: 'جراند ثيفت أوتو 5',
      slug: 'gta-5',
      isActive: true,
    },
  })

  // GTA 5 has ONE map (Los Santos)
  // Tiles path: /tiles/gta-5/main/{z}/{x}/{y}.jpg
  const gta5Map = await prisma.gameMap.upsert({
    where: { gameId_slug: { gameId: gta5.id, slug: 'main' } },
    update: {},
    create: {
      gameId:        gta5.id,
      nameAr:        'لوس سانتوس',
      slug:          'main',
      order:         0,
      maxNativeZoom: 4,
      tileSize:      256,
      width:         2048,
      height:        2048,
    },
  })

  // Clear and recreate markers
  await prisma.userProgress.deleteMany({ where: { marker: { gameMapId: gta5Map.id } } })
  await prisma.marker.deleteMany({ where: { gameMapId: gta5Map.id } })

  for (const m of GTA5_MARKERS) {
    await prisma.marker.create({ data: { ...m, gameMapId: gta5Map.id } })
  }

  console.log(`✅ GTA 5 → 1 خريطة (لوس سانتوس) + ${GTA5_MARKERS.length} هدف`)

  // ── Example: Elden Ring (2 maps) ─────────────────────────────────
  // Uncomment when you add Elden Ring tiles
  /*
  const eldenRing = await prisma.game.upsert({
    where: { slug: 'elden-ring' },
    update: {},
    create: { name: 'Elden Ring', nameAr: 'إلدن رينج', slug: 'elden-ring', isActive: false },
  })

  await prisma.gameMap.upsert({
    where: { gameId_slug: { gameId: eldenRing.id, slug: 'overworld' } },
    update: {},
    create: {
      gameId: eldenRing.id, nameAr: 'العالم الخارجي', slug: 'overworld',
      order: 0, maxNativeZoom: 5, tileSize: 256, width: 2048, height: 2048,
    },
  })

  await prisma.gameMap.upsert({
    where: { gameId_slug: { gameId: eldenRing.id, slug: 'underground' } },
    update: {},
    create: {
      gameId: eldenRing.id, nameAr: 'تحت الأرض', slug: 'underground',
      order: 1, maxNativeZoom: 5, tileSize: 256, width: 2048, height: 2048,
    },
  })
  */

  console.log('\n🎮 Seed مكتمل!\n')
}

main()
  .catch(e => { console.error('❌', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
