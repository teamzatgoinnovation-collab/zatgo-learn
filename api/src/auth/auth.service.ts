import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.module';
import { EmailOtpChannel } from './email-otp.channel';

const OTP_TTL_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const REFRESH_TTL_MS = 30 * 86_400_000;

@Injectable()
export class AuthService {
  private google = new OAuth2Client();
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private cfg: ConfigService,
    private email: EmailOtpChannel,
  ) {}

  private hashOtp(email: string, code: string) {
    return createHmac('sha256', this.cfg.getOrThrow('JWT_ACCESS_SECRET')).update(`${email}:${code}`).digest('hex');
  }

  async requestEmailOtp(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    // throttle: max 3 active codes per 10 minutes per email
    const recent = await this.prisma.emailOtp.count({
      where: { email, createdAt: { gt: new Date(Date.now() - OTP_TTL_MS) } },
    });
    if (recent >= 5) throw new BadRequestException('Too many codes requested. Try again later.');
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.prisma.emailOtp.create({
      data: { email, codeHash: this.hashOtp(email, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
    });
    await this.email.send(email, code);
    return { sent: true };
  }

  async verifyEmailOtp(emailRaw: string, code: string) {
    const email = emailRaw.trim().toLowerCase();
    const otp = await this.prisma.emailOtp.findFirst({
      where: { email, consumed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp || otp.attempts >= MAX_ATTEMPTS) throw new UnauthorizedException('Invalid or expired code');
    const a = Buffer.from(otp.codeHash), b = Buffer.from(this.hashOtp(email, code));
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      await this.prisma.emailOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new UnauthorizedException('Invalid or expired code');
    }
    await this.prisma.emailOtp.update({ where: { id: otp.id }, data: { consumed: true } });
    const user = await this.prisma.user.upsert({
      where: { email },
      update: { emailVerified: true },
      create: { email, emailVerified: true, provider: 'EMAIL' },
    });
    return this.issueTokens(user.id, user.role);
  }

  async googleLogin(idToken: string) {
    const audience = (this.cfg.get<string>('GOOGLE_CLIENT_IDS') ?? '').split(',').filter(Boolean);
    if (!audience.length) throw new BadRequestException('Google login not configured');
    let payload;
    try {
      const ticket = await this.google.verifyIdToken({ idToken, audience });
      payload = ticket.getPayload();
    } catch { throw new UnauthorizedException('Invalid Google token'); }
    if (!payload?.email || !payload.email_verified) throw new UnauthorizedException('Google email not verified');
    const email = payload.email.toLowerCase();
    const user = await this.prisma.user.upsert({
      where: { email },
      update: { emailVerified: true, avatarUrl: payload.picture ?? undefined },
      create: { email, emailVerified: true, provider: 'GOOGLE', name: payload.name, avatarUrl: payload.picture },
    });
    return this.issueTokens(user.id, user.role);
  }

  private async issueTokens(userId: string, role: string) {
    const accessToken = this.jwt.sign({ sub: userId, role }, {
      secret: this.cfg.getOrThrow('JWT_ACCESS_SECRET'), expiresIn: '15m',
    });
    const refreshToken = randomBytes(48).toString('base64url');
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: createHash('sha256').update(refreshToken).digest('hex'),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });
    return { accessToken, refreshToken, expiresIn: 900 };
  }

  async refresh(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const rt = await this.prisma.refreshToken.findUnique({ where: { tokenHash }, include: { user: true } });
    if (!rt || rt.revokedAt || rt.expiresAt < new Date()) throw new UnauthorizedException();
    await this.prisma.refreshToken.update({ where: { id: rt.id }, data: { revokedAt: new Date() } }); // rotate
    return this.issueTokens(rt.userId, rt.user.role);
  }

  async logout(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.prisma.refreshToken.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });
    return { ok: true };
  }
}
