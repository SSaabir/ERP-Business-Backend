import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MODULE_KEY } from '../decorators/required-module.decorator';

@Injectable()
export class ModuleAccessGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredModule = this.reflector.getAllAndOverride<string>(MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredModule) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    if (!user || !user.enabledModules) {
      throw new ForbiddenException('Access denied: No modules enabled');
    }

    if (user.enabledModules.includes(requiredModule)) {
      return true;
    }

    throw new ForbiddenException(`Access denied: Module '${requiredModule}' is not enabled for your organization`);
  }
}
