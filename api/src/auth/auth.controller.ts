import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, Length, MinLength } from 'class-validator';
import { AuthService } from './auth.service';

class EmailDto { @IsEmail() email!: string; }
class VerifyDto { @IsEmail() email!: string; @IsString() @Length(6, 6) code!: string; }
class GoogleDto { @IsString() @MinLength(20) idToken!: string; }
class RefreshDto { @IsString() @MinLength(20) refreshToken!: string; }

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  @Post('email/request-otp') request(@Body() d: EmailDto) { return this.auth.requestEmailOtp(d.email); }

  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('email/verify-otp') verify(@Body() d: VerifyDto) { return this.auth.verifyEmailOtp(d.email, d.code); }

  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('google') google(@Body() d: GoogleDto) { return this.auth.googleLogin(d.idToken); }

  @Post('refresh') refresh(@Body() d: RefreshDto) { return this.auth.refresh(d.refreshToken); }
  @Post('logout') logout(@Body() d: RefreshDto) { return this.auth.logout(d.refreshToken); }
}
