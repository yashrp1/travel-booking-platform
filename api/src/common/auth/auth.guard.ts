import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { verifyJwt, AuthTokenPayload } from './security.util';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AuthTokenPayload['role'][]) => SetMetadata(ROLES_KEY, roles);

function extractBearerToken(request: any): string | null {
  const authHeader = request?.headers?.authorization || request?.headers?.Authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const token = extractBearerToken(request);
    const payload = token ? verifyJwt(token) : null;
    if (!payload) {
      throw new UnauthorizedException('Authentication token is missing or invalid.');
    }
    request.user = payload;
    return true;
  }
}

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const token = extractBearerToken(request);
    const payload = token ? verifyJwt(token) : null;
    if (payload) {
      request.user = payload;
    }
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AuthTokenPayload['role'][]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const request = context.switchToHttp().getRequest();
    const user: AuthTokenPayload | undefined = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }
    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(`Requires one of roles: ${requiredRoles.join(', ')}`);
    }
    return true;
  }
}
