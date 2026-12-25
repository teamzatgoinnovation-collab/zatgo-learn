import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const languages = [
  ['ml', 'Malayalam', 'മലയാളം'], ['hi', 'Hindi', 'हिंदी'], ['te', 'Telugu', 'తెలుగు'], ['kn', 'Kannada', 'ಕನ್ನಡ'],
  ['ta', 'Tamil', 'தமிழ்'], ['ur', 'Urdu', 'اُردُو'], ['mr', 'Marathi', 'मराठी'], ['bn', 'Bengali', 'বাংলা'],
  ['gu', 'Gujarati', 'ગુજરાતી'], ['or', 'Odia', 'ଓଡ଼ିଆ'], ['en', 'English', 'English'],
];
const categories = [
  ['teaching-academics', 'Teaching & Academics'], ['language-learning', 'Language Learning'],
  ['coding-development', 'Coding & Development'], ['finance-trading', 'Finance & Trading'],
  ['commerce-ops', 'Commerce & Ops'], ['engineering-upskilling', 'Engineering Upskilling'],
  ['career-development', 'Career Development'], ['marketing-media', 'Marketing and Media'],
  ['aviation', 'Aviation'], ['commerce-professional', 'Commerce Professional'],
  ['healthcare-jobs', 'Healthcare Jobs'], ['artificial-intelligence', 'Artificial Intelligence'],
];
const SAMPLE_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'; // CC0 sample
const OLD_SAMPLE_VIDEO = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'; // now returns 403

async function main() {
  for (const [i, [code, name, nativeName]] of languages.entries())
    await prisma.language.upsert({ where: { code }, update: {}, create: { code, name, nativeName, order: i } });
  for (const [i, [slug, name]] of categories.entries())
    await prisma.category.upsert({ where: { slug }, update: { order: i }, create: { slug, name, order: i } });

  const cat = async (slug: string) => (await prisma.category.findUniqueOrThrow({ where: { slug } })).id;
  const courses = [
    { slug: 'montessori-success-story', title: 'Montessori Success Story', instructor: 'Sample Instructor', cat: 'teaching-academics', free: true, lang: 'ml' },
    { slug: 'german-for-beginners', title: 'German From Zero', instructor: 'Sample Instructor', cat: 'language-learning', free: true, lang: 'ml' },
    { slug: 'basics-of-software-testing', title: 'Basics of Software Testing', instructor: 'Sample Instructor', cat: 'coding-development', free: false, lang: 'ml' },
    { slug: 'coding-for-beginners', title: 'Coding - Start to Skill', instructor: 'ZatGo', cat: 'coding-development', free: false, lang: 'ml' },
    { slug: 'intro-to-ai', title: 'Introduction to AI', instructor: 'ZatGo', cat: 'artificial-intelligence', free: false, lang: 'en' },
    { slug: 'stock-market-basics', title: 'Stock Market Basics', instructor: 'ZatGo', cat: 'finance-trading', free: false, lang: 'hi' },
  ];
  for (const c of courses) {
    if (await prisma.course.findUnique({ where: { slug: c.slug } })) continue;
    await prisma.course.create({
      data: {
        slug: c.slug, title: c.title, instructor: c.instructor, isFree: c.free, languageCode: c.lang,
        categoryId: await cat(c.cat), description: `${c.title} — sample course content.`,
        sections: { create: [{ title: 'Introduction', order: 0, lessons: { create: [
          { title: 'Introduction', order: 0, durationSec: 182, videoUrl: SAMPLE_VIDEO, isFreePreview: true },
          { title: 'Lesson 1', order: 1, durationSec: 496, videoUrl: SAMPLE_VIDEO },
          { title: 'Lesson 2', order: 2, durationSec: 125, videoUrl: SAMPLE_VIDEO },
        ] } }] },
      },
    });
  }
  await prisma.lesson.updateMany({ where: { videoUrl: OLD_SAMPLE_VIDEO }, data: { videoUrl: SAMPLE_VIDEO } });
  await prisma.short.updateMany({ where: { videoUrl: OLD_SAMPLE_VIDEO }, data: { videoUrl: SAMPLE_VIDEO } });
  if ((await prisma.short.count()) === 0)
    await prisma.short.createMany({ data: [1, 2, 3].map((n) => ({ title: `Short ${n}`, videoUrl: SAMPLE_VIDEO })) });
  for (const [slug, title, category] of [['kerala-psc', 'Kerala PSC', 'State PSC'], ['bank-exams', 'Bank Exams', 'Banking'], ['gate', 'GATE', 'Engineering']])
    await prisma.exam.upsert({ where: { slug }, update: {}, create: { slug, title, category } });
  for (const [slug, title] of [['terms', 'Terms of Service'], ['privacy', 'Privacy Policy'], ['disclaimer', 'Disclaimer']])
    await prisma.legalPage.upsert({ where: { slug }, update: {}, create: { slug, title, content: `${title} — placeholder, replace with final legal text.` } });

  if (process.env.ADMIN_EMAIL)
    await prisma.user.upsert({
      where: { email: process.env.ADMIN_EMAIL.toLowerCase() },
      update: { role: 'ADMIN' },
      create: { email: process.env.ADMIN_EMAIL.toLowerCase(), emailVerified: true, provider: 'EMAIL', role: 'ADMIN' },
    });
}
main().finally(() => prisma.$disconnect());
