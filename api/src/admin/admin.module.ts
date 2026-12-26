import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminUsersController } from './admin-users.controller';
import { StorageService } from './storage.service';
import { StaffGuard } from '../common/staff.guard';

@Module({ controllers: [AdminController, AdminUsersController], providers: [StorageService, StaffGuard] })
export class AdminModule {}
