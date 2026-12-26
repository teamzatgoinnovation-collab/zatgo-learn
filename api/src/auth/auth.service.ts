import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.module';
import { EmailOtpChannel } from './email-otp.channel';
import { SmsOtpChannel } from './sms-otp.channel';

/** Accepts 10-digit Indian mobiles, with optional +91 / 91 / 0 prefix. Returns "+91XXXXXXXXXX". */
export function normalizeIndianPhone(raw: string): string | null {
  const d = raw.replace(/[\s\-()]/g, '').replace(/^\+/, '');
  const m = d.match(/^(?:91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : null;
}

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
    private sms: SmsOtpChannel,
  ) {}

  methods() {
    return { google: !!this.cfg.get('GOOGLE_CLIENT_IDS'), phone: this.sms.enabled };
  }

  // Phone OTPs reuse the EmailOtp table; the key column holds "tel:+91XXXXXXXXXX" so it can never clash with an email.
  async requestPhoneOtp(raw: string) {
    const phone = normalizeIndianPhone(raw);
    if (!phone) throw new BadRequestException('Enter a valid 10-digit Indian mobile number');
    if (!this.sms.enabled) throw new BadRequestException('Phone login is not available yet');
    const key = `tel:${phone}`;
    const recent = await this.prisma.emailOtp.count({
      where: { email: key, createdAt: { gt: new Date(Date.now() - OTP_TTL_MS) } },
    });
    if (recent >= 5) throw new BadRequestException('Too many codes requested. Try again later.');
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const row = await this.prisma.emailOtp.create({
      data: { email: key, codeHash: this.hashOtp(key, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
    });
    try {
      await this.sms.send(phone, code);
    } catch (e) {
      await this.prisma.emailOtp.delete({ where: { id: row.id } }).catch(() => undefined); // failed sends don't count toward the limit
      throw e;
    }
    return { sent: true };
  }

  async verifyPhoneOtp(raw: string, code: string) {
    const phone = normalizeIndianPhone(raw);
    if (!phone) throw new BadRequestException('Enter a valid 10-digit Indian mobile number');
    const key = `tel:${phone}`;
    await this.checkOtp(key, code);
    const user = await this.prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone, provider: 'PHONE' },
    });
    return this.issueTokens(user.id, user.role);
  }

  private async checkOtp(key: string, code: string) {
    const otp = await this.prisma.emailOtp.findFirst({
      where: { email: key, consumed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp || otp.attempts >= MAX_ATTEMPTS) throw new UnauthorizedException('Invalid or expired code');
    const a = Buffer.from(otp.codeHash), b = Buffer.from(this.hashOtp(key, code));
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      await this.prisma.emailOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new UnauthorizedException('Invalid or expired code');
    }
    await this.prisma.emailOtp.update({ where: { id: otp.id }, data: { consumed: true } });
  }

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
    const u = await this.prisma.user.findUnique({ where: { id: userId }, select: { suspendedAt: true } });
    if (u?.suspendedAt) throw new ForbiddenException('This account has been suspended. Contact support.');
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
