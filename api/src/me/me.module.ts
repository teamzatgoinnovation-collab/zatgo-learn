import { Body, Controller, Delete, Get, Module, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.module';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../common/auth.guard';

class UpdateMeDto {
  @IsOptional() @IsString() @MaxLength(80) name?: string;
  @IsOptional() @IsString() courseLanguage?: string;
  @IsOptional() @IsString() appLanguage?: string;
  @IsOptional() @IsBoolean() acceptTerms?: boolean;
}

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me')
class MeController {
  constructor(private prisma: PrismaService) {}

  @Get() get(@CurrentUser() u: AuthUser) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: u.sub },
      select: { id: true, name: true, email: true, phone: true, avatarUrl: true, role: true, courseLanguage: true, appLanguage: true },
    });
  }

  @Patch() update(@CurrentUser() u: AuthUser, @Body() d: UpdateMeDto) {
    const { acceptTerms, ...rest } = d;
    return this.prisma.user.update({
      where: { id: u.sub },
      data: { ...rest, ...(acceptTerms ? { acceptedTermsAt: new Date() } : {}) },
      select: { id: true, name: true, email: true, courseLanguage: true, appLanguage: true },
    });
  }

  @Delete() async remove(@CurrentUser() u: AuthUser) {
    await this.prisma.user.delete({ where: { id: u.sub } });
    return { ok: true };
  }

  @Get('continue-learning') cont(@CurrentUser() u: AuthUser) {
    return this.prisma.lessonProgress.findMany({
      where: { userId: u.sub, completed: false },
      orderBy: { updatedAt: 'desc' },
      take: 10,
      include: { lesson: { select: { id: true, title: true, thumbUrl: true, durationSec: true, section: { select: { course: { select: { slug: true, title: true } } } } } } },
    });
  }
}

@Module({ controllers: [MeController] })
export class MeModule {}
