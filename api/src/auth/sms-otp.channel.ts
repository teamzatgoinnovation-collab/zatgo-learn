import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OtpChannel } from './otp-channel';

/**
 * SMS OTP via MSG91 (https://docs.msg91.com/otp). We generate/hash the code ourselves and pass it
 * to MSG91 as the `otp` parameter, so the template must contain the ##OTP## variable.
 * India only for now: destination is E.164 "+91XXXXXXXXXX".
 */
@Injectable()
export class SmsOtpChannel implements OtpChannel {
  private log = new Logger('SmsOtp');
  constructor(private cfg: ConfigService) {}

  /** True when real SMS can be sent (or dev-log mode is on). */
  get enabled() {
    return this.cfg.get('OTP_DEV_LOG') === 'true' || (!!this.cfg.get('MSG91_AUTH_KEY') && !!this.cfg.get('MSG91_TEMPLATE_ID'));
  }

  async send(phone: string, code: string) {
    if (this.cfg.get('OTP_DEV_LOG') === 'true') {
      this.log.warn(`[DEV] SMS OTP for ${phone}: ${code}`);
      return;
    }
    const authkey = this.cfg.get<string>('MSG91_AUTH_KEY');
    const template = this.cfg.get<string>('MSG91_TEMPLATE_ID');
    if (!authkey || !template) throw new ServiceUnavailableException('Phone login is not available yet');

    const qs = new URLSearchParams({
      template_id: template,
      mobile: phone.replace(/^\+/, ''), // MSG91 wants country code without "+"
      otp: code,
      otp_expiry: '10',
    });
    let body: any;
    try {
      const res = await fetch(`https://control.msg91.com/api/v5/otp?${qs}`, {
        method: 'POST',
        headers: { authkey, 'content-type': 'application/json', accept: 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(10_000),
      });
      body = await res.json().catch(() => ({}));
    } catch (e: any) {
      this.log.error(`MSG91 request failed: ${e.message}`);
      throw new ServiceUnavailableException('Could not send SMS. Try again.');
    }
    if (body?.type !== 'success') {
      this.log.error(`MSG91 rejected send: ${JSON.stringify(body)}`); // never logs the code
      throw new BadRequestException('Could not send SMS. Check the number and try again.');
    }
  }
}
