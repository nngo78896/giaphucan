/**
 * @file frontend/admin_page/server/adminAuth.ts
 * @description Xác thực server-side bằng scrypt + timingSafeEqual, HMAC-SHA256 Bearer token và middleware RBAC.
 */

import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import {
  AdminEmployee,
  AdminModuleId,
  AdminRoleId,
  PermissionAction,
  RolePermissionMatrix,
} from '../types/admin';
import { hasPermission, resolveEffectivePermissions } from '../utils/permissions';
import { getDb } from './adminStore';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 giờ
const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : RUNTIME_FALLBACK_SECRET;
}

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(plainPassword, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

interface TokenPayload {
  sub: string;
  roleId: AdminRoleId;
  exp: number;
  isEnvSuperAdmin?: boolean;
}

export function signAdminToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthenticatedAdminContext {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleId: AdminRoleId;
  effectivePermissions: RolePermissionMatrix;
}

export interface AdminAuthedRequest extends Request {
  adminUser?: AuthenticatedAdminContext;
}

export function getEnvBootstrapPasscode(): string | null {
  const val = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
  return val && val.length >= 6 ? val : null;
}

export function timingSafeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sanitizeEmployee(emp: AdminEmployee & { passwordHash?: string | null }): AdminEmployee {
  return {
    id: emp.id,
    name: emp.name,
    email: emp.email,
    phone: emp.phone,
    roleId: emp.roleId,
    customPermissions: emp.customPermissions,
    isActive: emp.isActive,
    lastLoginAt: emp.lastLoginAt,
    createdAt: emp.createdAt,
  };
}

export async function requireAdminAuth(
  req: AdminAuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Phiên đăng nhập Admin không hợp lệ hoặc đã hết hạn.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Token xác thực không hợp lệ hoặc đã hết hạn.' });
    return;
  }

  if (payload.isEnvSuperAdmin) {
    req.adminUser = {
      id: 'env-super-admin',
      name: 'Quản trị viên cấp cao (Env)',
      email: 'admin@gpatools.local',
      phone: '1800-6868',
      roleId: 'super_admin',
      effectivePermissions: resolveEffectivePermissions('super_admin'),
    };
    next();
    return;
  }

  const db = await getDb();
  const emp = db.employees.find((e) => e.id === payload.sub);
  if (!emp || !emp.isActive) {
    res.status(401).json({ error: 'Tài khoản nhân viên đã bị khóa hoặc không tồn tại.' });
    return;
  }

  req.adminUser = {
    id: emp.id,
    name: emp.name,
    email: emp.email,
    phone: emp.phone,
    roleId: emp.roleId,
    effectivePermissions: resolveEffectivePermissions(emp.roleId, emp.customPermissions),
  };
  next();
}

export function requirePermission(moduleId: AdminModuleId, action: PermissionAction) {
  return (req: AdminAuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      res.status(401).json({ error: 'Chưa xác thực phiên quản trị.' });
      return;
    }
    if (!hasPermission(req.adminUser.effectivePermissions, moduleId, action)) {
      res.status(403).json({
        error: `Bạn không có quyền "${action}" trên phân hệ "${moduleId}".`,
      });
      return;
    }
    next();
  };
}
