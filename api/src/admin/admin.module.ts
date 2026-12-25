import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { StorageService } from './storage.service';
import { AdminGuard } from '../common/admin.guard';

@Module({ controllers: [AdminController], providers: [StorageService, AdminGuard] })
export class AdminModule {}
