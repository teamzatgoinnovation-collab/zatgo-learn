import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, createParamDecorator, SetMetadata } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

export interface AuthUser { sub: string; role: 'LEARNER' | 'SUPPORT' | 'EDITOR' | 'ADMIN' }

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private cfg: ConfigService) {}
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const h: string | undefined = req.headers['authorization'];
    if (!h?.startsWith('Bearer ')) throw new UnauthorizedException();
    try {
      req.user = this.jwt.verify<AuthUser>(h.slice(7), { secret: this.cfg.getOrThrow('JWT_ACCESS_SECRET') });
    } catch { throw new UnauthorizedException(); }
    return true;
  }
}

export const CurrentUser = createParamDecorator((_d, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user as AuthUser);
export const Public = () => SetMetadata('public', true);
