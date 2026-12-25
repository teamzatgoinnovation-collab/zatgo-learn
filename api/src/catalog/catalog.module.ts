import { Body, Controller, Get, Module, Param, Post, Put, Query, UseGuards, NotFoundException } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { IsEmail, IsInt, IsOptional, IsString, Min, MaxLength, IsBoolean } from 'class-validator';
import { PrismaService } from '../prisma/prisma.module';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../common/auth.guard';

class ContactDto {
  @IsString() @MaxLength(80) name!: string;
  @IsEmail() email!: string;
  @IsString() @MaxLength(2000) message!: string;
}
class ProgressDto {
  @IsInt() @Min(0) positionSec!: number;
  @IsOptional() @IsBoolean() completed?: boolean;
}

const courseCard = {
  id: true, slug: true, title: true, instructor: true, bannerUrl: true, isFree: true, languageCode: true,
};

@Controller()
class CatalogController {
  constructor(private prisma: PrismaService) {}

  @Get('languages') languages() { return this.prisma.language.findMany({ orderBy: { order: 'asc' } }); }
  @Get('categories') categories() { return this.prisma.category.findMany({ orderBy: { order: 'asc' } }); }

  @Get('home/skills') async home(@Query('lang') lang?: string) {
    const where = { status: 'PUBLISHED' as const, ...(lang ? { languageCode: lang } : {}) };
    const [free, categories, shorts] = await Promise.all([
      this.prisma.course.findMany({ where: { ...where, isFree: true }, select: courseCard, take: 10 }),
      this.prisma.category.findMany({
        orderBy: { order: 'asc' },
        include: { courses: { where, select: courseCard, take: 10 } },
      }),
      this.prisma.short.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
    ]);
    return { freeCourses: free, categories: categories.filter((c) => c.courses.length), shorts };
  }

  @Get('courses') async courses(
    @Query('category') category?: string, @Query('lang') lang?: string, @Query('free') free?: string,
    @Query('q') q?: string, @Query('cursor') cursor?: string,
  ) {
    const take = 20;
    const items = await this.prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        ...(category ? { category: { slug: category } } : {}),
        ...(lang ? { languageCode: lang } : {}),
        ...(free === 'true' ? { isFree: true } : {}),
        ...(q ? { title: { contains: q, mode: 'insensitive' } } : {}),
      },
      select: courseCard,
      orderBy: { createdAt: 'desc' },
      take: take + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const next = items.length > take ? items.pop()!.id : null;
    return { items, nextCursor: next };
  }

  @Get('courses/:slug') async course(@Param('slug') slug: string) {
    const c = await this.prisma.course.findUnique({
      where: { slug },
      include: {
        category: { select: { slug: true, name: true } },
        sections: {
          orderBy: { order: 'asc' },
          include: { lessons: { orderBy: { order: 'asc' }, select: { id: true, title: true, type: true, durationSec: true, thumbUrl: true, isFreePreview: true, order: true } } },
        },
      },
    });
    if (!c || c.status !== 'PUBLISHED') throw new NotFoundException();
    return c;
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Post('courses/:id/enroll')
  enroll(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.prisma.enrollment.upsert({
      where: { userId_courseId: { userId: u.sub, courseId: id } }, update: {}, create: { userId: u.sub, courseId: id },
    });
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Get('lessons/:id/playback')
  async playback(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    const l = await this.prisma.lesson.findUnique({
      where: { id }, include: { section: { include: { course: true } } },
    });
    if (!l) throw new NotFoundException();
    const course = l.section.course;
    if (!course.isFree && !l.isFreePreview) {
      const e = await this.prisma.enrollment.findUnique({ where: { userId_courseId: { userId: u.sub, courseId: course.id } } });
      if (!e) throw new NotFoundException('Enroll to watch this lesson');
    }
    const p = await this.prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: u.sub, lessonId: id } } });
    return { id: l.id, title: l.title, videoUrl: l.videoUrl, durationSec: l.durationSec, resumeAtSec: p?.positionSec ?? 0 };
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Put('lessons/:id/progress')
  progress(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: ProgressDto) {
    return this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: u.sub, lessonId: id } },
      update: { positionSec: d.positionSec, ...(d.completed !== undefined ? { completed: d.completed } : {}) },
      create: { userId: u.sub, lessonId: id, positionSec: d.positionSec, completed: d.completed ?? false },
    });
  }

  @Get('exams') exams() { return this.prisma.exam.findMany({ orderBy: { title: 'asc' } }); }
  @Get('exams/:slug') async exam(@Param('slug') slug: string) {
    const e = await this.prisma.exam.findUnique({ where: { slug } });
    if (!e) throw new NotFoundException();
    return e;
  }

  @Get('shorts') async shorts(@Query('cursor') cursor?: string) {
    const take = 10;
    const items = await this.prisma.short.findMany({
      orderBy: { createdAt: 'desc' }, take: take + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const next = items.length > take ? items.pop()!.id : null;
    return { items, nextCursor: next };
  }

  @Post('contact') async contact(@Body() d: ContactDto) {
    await this.prisma.contactMessage.create({ data: d });
    return { ok: true };
  }

  @Get('legal/:slug') async legal(@Param('slug') slug: string) {
    const p = await this.prisma.legalPage.findUnique({ where: { slug } });
    if (!p) throw new NotFoundException();
    return p;
  }
}

@Module({ controllers: [CatalogController] })
export class CatalogModule {}
