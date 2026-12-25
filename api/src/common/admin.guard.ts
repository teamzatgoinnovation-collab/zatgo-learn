import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { JwtAuthGuard } from './auth.guard';

/** Valid access token AND role === ADMIN. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private jwt: JwtAuthGuard) {}
  canActivate(ctx: ExecutionContext) {
    this.jwt.canActivate(ctx);
    if (ctx.switchToHttp().getRequest().user?.role !== 'ADMIN') throw new ForbiddenException('Admin only');
    return true;
  }
}
