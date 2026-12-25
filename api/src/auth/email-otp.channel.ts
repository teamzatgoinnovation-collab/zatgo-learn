import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { OtpChannel } from './otp-channel';

@Injectable()
export class EmailOtpChannel implements OtpChannel {
  private log = new Logger('EmailOtp');
  constructor(private cfg: ConfigService) {}

  async send(to: string, code: string) {
    if (this.cfg.get('OTP_DEV_LOG') === 'true') {
      this.log.warn(`[DEV] OTP for ${to}: ${code}`);
      return;
    }
    const port = Number(this.cfg.get('SMTP_PORT') ?? 465);
    const t = nodemailer.createTransport({
      host: this.cfg.getOrThrow('SMTP_HOST'),
      port,
      secure: port === 465,
      auth: { user: this.cfg.getOrThrow('SMTP_USER'), pass: this.cfg.getOrThrow('SMTP_PASS') },
    });
    await t.sendMail({
      from: this.cfg.get('SMTP_FROM') ?? this.cfg.get('SMTP_USER'),
      to,
      subject: `${code} is your ZatGo Learn verification code`,
      text: `Your ZatGo Learn verification code is ${code}. It expires in 10 minutes.`,
      html: `<div style="font-family:Inter,Arial,sans-serif;max-width:420px;margin:auto;padding:24px">
        <h2 style="color:#0060B5">ZatGo Learn</h2><p>Your verification code:</p>
        <p style="font-size:32px;letter-spacing:8px;font-weight:700">${code}</p>
        <p style="color:#666">Expires in 10 minutes. If you didn't request this, ignore this email.</p></div>`,
    });
  }
}
