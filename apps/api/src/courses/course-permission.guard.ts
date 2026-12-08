import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest } from '../auth/auth.guard';
import { CoursesService } from './courses.service';

/**
 * Kiểm tra người dùng có quyền đối tác còn hiệu lực (`course_permissions.revoked_at IS NULL`)
 * trên `:courseId` hay không (BR-07, conventions mục 7).
 */
@Injectable()
export class CoursePermissionGuard implements CanActivate {
  constructor(private readonly courses: CoursesService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest & { params?: Record<string, string> }>();
    if (!req.auth) throw ApiError.unauthenticated();
    if (!req.auth.roles.includes('partner')) {
      throw ApiError.forbidden('Chỉ tài khoản đối tác sân mới được thực hiện thao tác này.');
    }
    const courseId = req.params?.courseId;
    if (!courseId || !(await this.courses.hasCoursePermission(req.auth.userId, courseId))) {
      throw ApiError.forbidden('Bạn không có quyền quản lý sân này.');
    }
    return true;
  }
}
