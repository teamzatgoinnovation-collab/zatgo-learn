import {
  BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { mkdirSync } from 'fs';
import { extname, join } from 'path';
import { randomBytes } from 'crypto';
import {
  IsArray, IsBoolean, IsEnum, IsInt, IsIn, IsOptional, IsString, Matches, Min, MinLength, ArrayMaxSize,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.module';
import { Perm, StaffGuard } from '../common/staff.guard';
import { StorageService } from './storage.service';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const UPLOAD_DIR = join(process.cwd(), 'uploads');

class PresignDto {
  @IsIn(['video', 'image']) kind!: 'video' | 'image';
  @IsString() @MinLength(1) filename!: string;
  @IsString() contentType!: string;
}
class CategoryDto {
  @IsOptional() @Matches(SLUG) slug?: string;
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsString() iconUrl?: string;
  @IsOptional() @IsInt() order?: number;
}
class CourseDto {
  @IsOptional() @Matches(SLUG) slug?: string;
  @IsOptional() @IsString() @MinLength(2) title?: string;
  @IsOptional() @IsString() instructor?: string;
  @IsOptional() @IsString() bannerUrl?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsBoolean() isFree?: boolean;
  @IsOptional() @IsEnum({ DRAFT: 'DRAFT', PUBLISHED: 'PUBLISHED' }) status?: 'DRAFT' | 'PUBLISHED';
  @IsOptional() @IsString() languageCode?: string;
  @IsOptional() @IsString() categoryId?: string;
}
class SectionDto {
  @IsOptional() @IsString() @MinLength(1) title?: string;
}
class LessonDto {
  @IsOptional() @IsString() @MinLength(1) title?: string;
  @IsOptional() @IsEnum({ VIDEO: 'VIDEO', PDF: 'PDF', QUIZ: 'QUIZ' }) type?: 'VIDEO' | 'PDF' | 'QUIZ';
  @IsOptional() @IsInt() @Min(0) durationSec?: number;
  @IsOptional() @IsString() videoUrl?: string;
  @IsOptional() @IsString() thumbUrl?: string;
  @IsOptional() @IsBoolean() isFreePreview?: boolean;
}
class ReorderDto {
  @IsIn(['section', 'lesson']) type!: 'section' | 'lesson';
  @IsArray() @ArrayMaxSize(500) @IsString({ each: true }) ids!: string[];
}
class ShortDto {
  @IsOptional() @IsString() @MinLength(1) title?: string;
  @IsOptional() @IsString() videoUrl?: string;
  @IsOptional() @IsString() thumbUrl?: string;
  @IsOptional() @IsString() categoryId?: string;
}
class ExamDto {
  @IsOptional() @Matches(SLUG) slug?: string;
  @IsOptional() @IsString() @MinLength(2) title?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() iconUrl?: string;
  @IsOptional() @IsString() description?: string;
}
class LegalDto {
  @IsString() @MinLength(2) title!: string;
  @IsString() content!: string;
}

mkdirSync(join(UPLOAD_DIR, 'video'), { recursive: true });
mkdirSync(join(UPLOAD_DIR, 'image'), { recursive: true });

@ApiBearerAuth()
@UseGuards(StaffGuard)
@Perm('content') // default for every route here; routes below can override
@Controller('admin')
export class AdminController {
  constructor(private prisma: PrismaService, private storage: StorageService) {}

  // ---------- uploads ----------
  @Post('uploads/presign')
  presign(@Body() d: PresignDto) {
    if (d.kind === 'video' && !d.contentType.startsWith('video/')) throw new BadRequestException('Not a video file');
    if (d.kind === 'image' && !d.contentType.startsWith('image/')) throw new BadRequestException('Not an image file');
    return this.storage.presign(d.kind, d.filename, d.contentType);
  }

  /** Dev fallback when no S3 is configured: multipart upload to local disk. */
  @Post('uploads/local')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 4 * 1024 * 1024 * 1024 },
    storage: diskStorage({
      destination: (req, _f, cb) => cb(null, join(UPLOAD_DIR, (req as any).query.kind === 'image' ? 'image' : 'video')),
      filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 8)}`),
    }),
  }))
  uploadLocal(@UploadedFile() file: Express.Multer.File, @Query('kind') kind?: string) {
    if (!file) throw new BadRequestException('No file');
    const k = kind === 'image' ? 'image' : 'video';
    return { url: `${this.storage.publicApiUrl}/media/${k}/${file.filename}` };
  }

  @Get('storage') storageInfo() { return { mode: this.storage.mode }; }

  // ---------- categories ----------
  @Get('categories') cats() { return this.prisma.category.findMany({ orderBy: { order: 'asc' } }); }
  @Post('categories') async catCreate(@Body() d: CategoryDto) {
    if (!d.slug || !d.name) throw new BadRequestException('slug and name required');
    return this.prisma.category.create({ data: { slug: d.slug, name: d.name, iconUrl: d.iconUrl, order: d.order ?? 0 } });
  }
  @Patch('categories/:id') catUpdate(@Param('id') id: string, @Body() d: CategoryDto) { return this.prisma.category.update({ where: { id }, data: d }); }
  @Delete('categories/:id') async catDelete(@Param('id') id: string) {
    if (await this.prisma.course.count({ where: { categoryId: id } })) throw new BadRequestException('Category has courses');
    await this.prisma.category.delete({ where: { id } });
    return { ok: true };
  }

  // ---------- courses ----------
  @Get('courses') courses() {
    return this.prisma.course.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, slug: true, title: true, status: true, isFree: true, languageCode: true, category: { select: { name: true } }, _count: { select: { sections: true } } },
    });
  }
  @Get('courses/:id') course(@Param('id') id: string) {
    return this.prisma.course.findUniqueOrThrow({
      where: { id },
      include: { sections: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { order: 'asc' } } } } },
    });
  }
  @Post('courses') async courseCreate(@Body() d: CourseDto) {
    if (!d.slug || !d.title || !d.categoryId || !d.languageCode) throw new BadRequestException('slug, title, categoryId, languageCode required');
    return this.prisma.course.create({
      data: {
        slug: d.slug, title: d.title, instructor: d.instructor ?? 'ZatGo', bannerUrl: d.bannerUrl, description: d.description,
        isFree: d.isFree ?? false, status: d.status ?? 'DRAFT', languageCode: d.languageCode, categoryId: d.categoryId,
      },
    });
  }
  @Patch('courses/:id') courseUpdate(@Param('id') id: string, @Body() d: CourseDto) { return this.prisma.course.update({ where: { id }, data: d }); }
  @Delete('courses/:id') async courseDelete(@Param('id') id: string) { await this.prisma.course.delete({ where: { id } }); return { ok: true }; }

  // ---------- sections & lessons ----------
  @Post('courses/:id/sections') async sectionCreate(@Param('id') courseId: string, @Body() d: SectionDto) {
    const order = await this.prisma.section.count({ where: { courseId } });
    return this.prisma.section.create({ data: { courseId, title: d.title ?? 'New section', order } });
  }
  @Patch('sections/:id') sectionUpdate(@Param('id') id: string, @Body() d: SectionDto) { return this.prisma.section.update({ where: { id }, data: d }); }
  @Delete('sections/:id') async sectionDelete(@Param('id') id: string) { await this.prisma.section.delete({ where: { id } }); return { ok: true }; }

  @Post('sections/:id/lessons') async lessonCreate(@Param('id') sectionId: string, @Body() d: LessonDto) {
    const order = await this.prisma.lesson.count({ where: { sectionId } });
    return this.prisma.lesson.create({ data: { sectionId, title: d.title ?? 'New lesson', order, type: d.type ?? 'VIDEO', durationSec: d.durationSec ?? 0, videoUrl: d.videoUrl, thumbUrl: d.thumbUrl, isFreePreview: d.isFreePreview ?? false } });
  }
  @Patch('lessons/:id') lessonUpdate(@Param('id') id: string, @Body() d: LessonDto) { return this.prisma.lesson.update({ where: { id }, data: d }); }
  @Delete('lessons/:id') async lessonDelete(@Param('id') id: string) { await this.prisma.lesson.delete({ where: { id } }); return { ok: true }; }

  @Post('reorder') async reorder(@Body() d: ReorderDto) {
    const model: any = d.type === 'section' ? this.prisma.section : this.prisma.lesson;
    await this.prisma.$transaction(d.ids.map((id, order) => model.update({ where: { id }, data: { order } })));
    return { ok: true };
  }

  // ---------- shorts ----------
  @Get('shorts') shorts() { return this.prisma.short.findMany({ orderBy: { createdAt: 'desc' } }); }
  @Post('shorts') shortCreate(@Body() d: ShortDto) {
    if (!d.title || !d.videoUrl) throw new BadRequestException('title and videoUrl required');
    return this.prisma.short.create({ data: { title: d.title, videoUrl: d.videoUrl, thumbUrl: d.thumbUrl, categoryId: d.categoryId } });
  }
  @Patch('shorts/:id') shortUpdate(@Param('id') id: string, @Body() d: ShortDto) { return this.prisma.short.update({ where: { id }, data: d }); }
  @Delete('shorts/:id') async shortDelete(@Param('id') id: string) { await this.prisma.short.delete({ where: { id } }); return { ok: true }; }

  // ---------- exams ----------
  @Get('exams') exams() { return this.prisma.exam.findMany({ orderBy: { title: 'asc' } }); }
  @Post('exams') examCreate(@Body() d: ExamDto) {
    if (!d.slug || !d.title || !d.category) throw new BadRequestException('slug, title, category required');
    return this.prisma.exam.create({ data: { slug: d.slug, title: d.title, category: d.category, iconUrl: d.iconUrl, description: d.description } });
  }
  @Patch('exams/:id') examUpdate(@Param('id') id: string, @Body() d: ExamDto) { return this.prisma.exam.update({ where: { id }, data: d }); }
  @Delete('exams/:id') async examDelete(@Param('id') id: string) { await this.prisma.exam.delete({ where: { id } }); return { ok: true }; }

  // ---------- legal ----------
  @Get('legal') legal() { return this.prisma.legalPage.findMany(); }
  @Put('legal/:slug') legalPut(@Param('slug') slug: string, @Body() d: LegalDto) {
    return this.prisma.legalPage.upsert({ where: { slug }, update: d, create: { slug, ...d } });
  }

  @Perm('messages')
  @Get('messages') messages() { return this.prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }); }
}
