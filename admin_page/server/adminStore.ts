/**
 * @file frontend/admin_page/server/adminStore.ts
 * @description Kho lưu trữ JSON bền vững phía server (có khóa ghi tuần tự và ghi nguyên tử) + ghi nhật ký hoạt động.
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { ActivityLogEntry, AdminModuleId, AdminRoleId } from '../types/admin';
import {
  AdminDatabaseSchema,
  createInitialAdminDatabase,
  createInitialArticles,
  createInitialBanners,
  createInitialVideoReviews,
} from './adminSeed';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Thư mục lưu DB nằm ở frontend/.data/ (ngoài public/ và dist/), hỗ trợ cả dev (tsx) và production (esbuild bundle server.js)
const DATA_DIR =
  path.basename(__dirname) === 'server'
    ? path.resolve(__dirname, '../../.data')
    : path.resolve(__dirname, '.data');
const DB_FILE_PATH = path.join(DATA_DIR, 'gpa-admin-db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

let memoryDb: AdminDatabaseSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function ensureDbLoaded(): Promise<AdminDatabaseSchema> {
  if (memoryDb) return memoryDb;

  try {
    const raw = await fs.readFile(DB_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as AdminDatabaseSchema;
    if (parsed && typeof parsed.version === 'number' && Array.isArray(parsed.products)) {
      let migrated = false;
      if (!Array.isArray(parsed.banners)) {
        parsed.banners = createInitialBanners();
        migrated = true;
      }
      if (!Array.isArray(parsed.articles)) {
        parsed.articles = createInitialArticles(parsed.products);
        migrated = true;
      }
      if (!Array.isArray(parsed.videoReviews)) {
        parsed.videoReviews = createInitialVideoReviews(parsed.products);
        migrated = true;
      }
      if (!Array.isArray(parsed.seoPlans)) {
        parsed.seoPlans = [];
        migrated = true;
      }
      if (parsed.seoConfig && !parsed.seoConfig.siteUrl) {
        parsed.seoConfig.siteUrl = 'https://gpa-tools-ecommerce.vercel.app';
        migrated = true;
      }
      memoryDb = parsed;
      if (migrated) {
        await persistDb(memoryDb);
      }
      return memoryDb;
    }
  } catch {
    // Chưa có file DB -> khởi tạo từ seed chuẩn
  }

  memoryDb = createInitialAdminDatabase();
  await persistDb(memoryDb);
  return memoryDb;
}

async function persistDb(db: AdminDatabaseSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${DB_FILE_PATH}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tempPath, DB_FILE_PATH);
}

export async function getDb(): Promise<AdminDatabaseSchema> {
  return ensureDbLoaded();
}

export async function mutateDb<T>(
  mutator: (db: AdminDatabaseSchema) => T | Promise<T>
): Promise<T> {
  let result!: T;
  writeQueue = writeQueue.then(async () => {
    const db = await ensureDbLoaded();
    result = await mutator(db);
    await persistDb(db);
  });
  await writeQueue;
  return result;
}

export function appendActivityLog(
  db: AdminDatabaseSchema,
  entry: {
    actorId: string;
    actorName: string;
    actorRole: AdminRoleId;
    action: string;
    module: AdminModuleId | 'auth';
    targetId?: string;
    targetLabel?: string;
    detail: string;
    severity?: ActivityLogEntry['severity'];
  }
): void {
  const logItem: ActivityLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    actorId: entry.actorId,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    action: entry.action,
    module: entry.module,
    targetId: entry.targetId,
    targetLabel: entry.targetLabel,
    detail: entry.detail,
    severity: entry.severity ?? 'info',
  };
  db.activityLogs.unshift(logItem);
  if (db.activityLogs.length > 500) {
    db.activityLogs = db.activityLogs.slice(0, 500);
  }
}

export async function restoreDbFromBackup(backup: AdminDatabaseSchema): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    memoryDb = backup;
    await persistDb(memoryDb);
  });
  await writeQueue;
}
