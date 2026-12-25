import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomBytes } from 'crypto';
import { extname } from 'path';

/**
 * S3-compatible storage (Hetzner Object Storage etc.) when S3_* env is set,
 * otherwise falls back to local disk (dev) served at /media.
 */
@Injectable()
export class StorageService {
  private s3?: S3Client;
  constructor(private cfg: ConfigService) {
    if (this.cfg.get('S3_BUCKET') && this.cfg.get('S3_ENDPOINT')) {
      this.s3 = new S3Client({
        region: this.cfg.get('S3_REGION') ?? 'eu-central',
        endpoint: this.cfg.get('S3_ENDPOINT'),
        forcePathStyle: true,
        credentials: { accessKeyId: this.cfg.getOrThrow('S3_ACCESS_KEY'), secretAccessKey: this.cfg.getOrThrow('S3_SECRET_KEY') },
      });
    }
  }

  get mode() { return this.s3 ? 's3' : 'local'; }
  get publicApiUrl() { return (this.cfg.get('PUBLIC_API_URL') ?? `http://localhost:${this.cfg.get('PORT') ?? 3001}`).replace(/\/$/, ''); }

  newKey(kind: string, filename: string) {
    const ext = extname(filename).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 8);
    return `${kind}/${Date.now()}-${randomBytes(6).toString('hex')}${ext}`;
  }

  async presign(kind: 'video' | 'image', filename: string, contentType: string) {
    const key = this.newKey(kind, filename);
    if (!this.s3) return { mode: 'local' as const, uploadUrl: `${this.publicApiUrl}/admin/uploads/local?kind=${kind}`, key };
    const bucket = this.cfg.getOrThrow<string>('S3_BUCKET');
    const uploadUrl = await getSignedUrl(this.s3, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }), { expiresIn: 3600 });
    const base = (this.cfg.get('S3_PUBLIC_URL') ?? `${this.cfg.get('S3_ENDPOINT')}/${bucket}`).replace(/\/$/, '');
    return { mode: 's3' as const, uploadUrl, publicUrl: `${base}/${key}`, key, headers: { 'Content-Type': contentType } };
  }
}
