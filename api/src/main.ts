import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  if (process.env.NODE_ENV === 'production') {
    const bad = (v?: string) => !v || v.length < 32 || v.includes('change-me') || v.includes('dev-');
    if (process.env.OTP_DEV_LOG === 'true') throw new Error('OTP_DEV_LOG must be false in production');
    if (bad(process.env.JWT_ACCESS_SECRET)) throw new Error('JWT_ACCESS_SECRET must be a strong secret (>=32 chars) in production');
    app.set('trust proxy', 1); // behind Caddy/nginx: real client IP for rate limiting
  }
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/media' });
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean),
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_DOCS === 'true') {
  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('ZatGo Learn API').setVersion('0.1').addBearerAuth().build(),
  );
  SwaggerModule.setup('docs', app, doc);
  }
  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
