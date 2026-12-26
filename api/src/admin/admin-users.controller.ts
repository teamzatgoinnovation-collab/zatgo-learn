import { BadRequestException, Body, Controller, ForbiddenException, Get, Logger, NotFoundException, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { PrismaService } from '../prisma/prisma.module';
import { Perm, StaffGuard } from '../common/staff.guard';
import { ROLE_PERMISSIONS, Role } from '../common/permissions';

class UserUpdateDto {
  @IsOptional() @IsIn(['LEARNER', 'SUPPORT', 'EDITOR', 'ADMIN']) role?: Role;
  @IsOptional() @IsBoolean() suspended?: boolean;
}

const USER_SELECT = {
  id: true, name: true, email: true, phone: true, provider: true, role: true, createdAt: true, suspendedAt: true,
} as const;

@ApiBearerAuth()
@UseGuards(StaffGuard)
@Controller('admin')
export class AdminUsersController {
  private log = new Logger('AdminAudit');
  constructor(private prisma: PrismaService) {}

  /** The signed-in staff member's role and permissions (drives the admin menu). */
  @Perm('staff')
  @Get('me')
  async me(@Req() req: any) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: req.user.sub }, select: { id: true, name: true, email: true, role: true } });
    return { ...u, permissions: ROLE_PERMISSIONS[u.role as Role] };
  }

  @Perm('users.view')
  @Get('users')
  async list(@Query('q') q?: string, @Query('role') role?: string, @Query('skip') skip?: string) {
    const term = q?.trim();
    const where: any = {};
    if (role && ['LEARNER', 'SUPPORT', 'EDITOR', 'ADMIN'].includes(role)) where.role = role;
    if (term) where.OR = [
      { email: { contains: term, mode: 'insensitive' } },
      { name: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term } },
    ];
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ where, select: USER_SELECT, orderBy: { createdAt: 'desc' }, take: 50, skip: Math.max(0, Number(skip) || 0) }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total };
  }

  @Perm('users.manage')
  @Patch('users/:id')
  async update(@Param('id') id: string, @Body() d: UserUpdateDto, @Req() req: any) {
    const target = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true, email: true, phone: true } });
    if (!target) throw new NotFoundException();
    if (id === req.user.sub) throw new ForbiddenException('You cannot change your own role or suspend yourself');
    if (d.role === undefined && d.suspended === undefined) throw new BadRequestException('Nothing to change');

    // never leave the platform without an active admin
    const losesAdmin = target.role === 'ADMIN' && ((d.role && d.role !== 'ADMIN') || d.suspended === true);
    if (losesAdmin && (await this.prisma.user.count({ where: { role: 'ADMIN', suspendedAt: null, id: { not: id } } })) < 1)
      throw new BadRequestException('There must be at least one active admin');

    const data: any = {};
    if (d.role) data.role = d.role;
    if (d.suspended !== undefined) data.suspendedAt = d.suspended ? new Date() : null;
    const user = await this.prisma.user.update({ where: { id }, data, select: USER_SELECT });
    if (d.suspended) await this.prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    this.log.log(`${req.user.sub} changed ${id} (${target.email ?? target.phone}): ${JSON.stringify(d)}`);
    return user;
  }
}
