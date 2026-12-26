import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './auth.guard';
import { PrismaService } from '../prisma/prisma.module';
import { Permission, ROLE_PERMISSIONS, Role } from './permissions';

export const Perm = (p: Permission) => SetMetadata('perm', p);

/**
 * Valid access token AND the user's CURRENT role (read from the database, not the token) grants the
 * route's permission. So demotions and suspensions take effect immediately. Routes with no @Perm need users.manage.
 */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(private jwt: JwtAuthGuard, private prisma: PrismaService, private reflector: Reflector) {}
  async canActivate(ctx: ExecutionContext) {
    this.jwt.canActivate(ctx);
    const req = ctx.switchToHttp().getRequest();
    const user = await this.prisma.user.findUnique({ where: { id: req.user.sub }, select: { role: true, suspendedAt: true } });
    if (!user || user.suspendedAt) throw new UnauthorizedException();
    const need = this.reflector.getAllAndOverride<Permission>('perm', [ctx.getHandler(), ctx.getClass()]) ?? 'users.manage';
    if (!ROLE_PERMISSIONS[user.role as Role].includes(need)) throw new ForbiddenException('You do not have access to this');
    req.user.role = user.role;
    return true;
  }
}
