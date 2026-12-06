import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db, isSqlConfigured } from './src/db/index.ts';
import { memoryStore } from './src/db/memoryStore.ts';
import {
  announcements,
  collectionItems,
  lugatEntries,
  members,
  notifications,
  orders,
  posts,
  products,
} from './src/db/schema.ts';
import { getUsers } from './src/db/users.ts';
import { ensureSeededDatabase } from './src/db/seed.ts';
import {
  computeAuthKey,
  computePasswordHash,
  computePhoneKey,
  sha256Hex,
} from './src/db/crypto.ts';
import {
  requireAdmin,
  requireAuth,
  requireSession,
  signSessionToken,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  buildDailyNotificationsForDay,
  getIstanbulDateParts,
  normalizeDailyNotificationConfig,
  normalizeNotificationPool,
} from './src/utils/dailyNotifications.ts';
import { parseWeddingDateKey } from './src/utils/weddingCalendar.ts';
import type {
  DailyNotificationConfig,
  NotificationPoolItem,
  ServicePanelTab,
} from './src/types/sihli.ts';

const VALID_ADMIN_PASS_DIGESTS = new Set([
  '8faa021612f3e5697220b208409b87b91527c8fb55876877eacf11abd5c75da9',
  'a2f52ced4137fb89fd29ab18a8617336b31080705f88bf38b1f80d0239a0dcea',
]);

const PUBLIC_COLLECTIONS = new Set([
  'promoSlides',
  'adBanners',
  'busSchedules',
  'dolmusStops',
  'boardMembers',
  'importantPhones',
  'cultureStories',
  'galleryPhotos',
  'officialInstitutions',
  'surveys',
]);

const SUBMISSION_COLLECTIONS = new Set([
  'eventApplications',
  'jobApplications',
  'contactMessages',
  'aidRequests',
  'volunteers',
  'reports',
  'villageIssues',
]);

const ADMIN_COLLECTIONS = new Set([
  ...PUBLIC_COLLECTIONS,
  ...SUBMISSION_COLLECTIONS,
  'scheduledNotifications',
]);

function sanitizeId(raw: unknown, prefix = 'item'): string {
  const str = typeof raw === 'string' ? raw : '';
  const cleaned = str.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `${prefix}-${Date.now()}`;
}

function serializeMemberSafe(row: typeof members.$inferSelect) {
  return {
    id: row.id,
    fullName: row.fullName,
    firstName: row.firstName || undefined,
    lastName: row.lastName || undefined,
    phone: row.phone,
    authKey: row.authKey,
    phoneKey: row.phoneKey,
    neighborhood: row.neighborhood,
    villageAddress: row.villageAddress || undefined,
    adanaAddress: row.adanaAddress || undefined,
    role: row.role as 'Üye' | 'Yönetici',
    status: row.status as 'Aktif' | 'Onaylandı' | 'Onay Bekliyor',
    joinedDate: row.joinedDate,
    avatar: row.avatar || undefined,
    readAnnouncementIds: Array.isArray(row.readAnnouncementIds)
      ? row.readAnnouncementIds
      : [],
  };
}

function serializeAnnouncement(row: typeof announcements.$inferSelect) {
  return {
    ...(row.data || {}),
    id: row.id,
    category: row.category,
    title: row.title,
    summary: row.summary,
    description: row.description,
    dateLabel: row.dateLabel,
    timeLabel: row.timeLabel || undefined,
    location: row.location,
    approvalStatus: row.approvalStatus,
    published: row.published,
    submittedBy: row.submittedBy || undefined,
    createdAt: row.createdAtLabel,
    createdTimestamp: row.createdTimestamp || undefined,
  };
}

function serializeProduct(row: typeof products.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    description: row.description,
    image: row.image || undefined,
    accentTone: row.accentTone,
    inStock: row.inStock,
    sizes: row.sizes || undefined,
  };
}

function serializeOrder(row: typeof orders.$inferSelect) {
  return {
    id: row.id,
    customerName: row.customerName,
    customerPhone: row.customerPhone || undefined,
    ownerAuthKey: row.ownerAuthKey || undefined,
    itemsSummary: row.itemsSummary,
    totalAmount: row.totalAmount,
    paymentMethod: row.paymentMethod,
    paymentVerified: row.paymentVerified,
    transferReference: row.transferReference || undefined,
    deliveryLocation: row.deliveryLocation,
    status: row.status,
    date: row.dateLabel,
  };
}

function serializePost(row: typeof posts.$inferSelect) {
  return {
    id: row.id,
    authorName: row.authorName,
    authorLocation: row.authorLocation,
    authorAvatar: row.authorAvatar || undefined,
    content: row.content,
    image: row.image || undefined,
    createdAt: row.createdAtLabel,
    likes: row.likes,
    likedByMe: false,
    comments: Array.isArray(row.comments) ? row.comments : [],
    approvalStatus: row.approvalStatus,
  };
}

function serializeNotification(row: typeof notifications.$inferSelect) {
  let targetServiceTab: ServicePanelTab | undefined;
  if (row.targetTab === 'services') {
    const combined = `${row.title} ${row.detail}`;
    if (row.id.startsWith('not-daily-')) {
      if (row.id.endsWith('-1') || /kelime|sözcük|sözlük|lügat/i.test(combined)) {
        targetServiceTab = 'dictionary';
      } else if (/namaz|ezan|vakit/i.test(combined)) {
        targetServiceTab = 'prayer';
      } else if (/otobüs|dolmuş|ulaşım/i.test(combined)) {
        targetServiceTab = 'transport';
      } else if (/kültür|hikaye|türkü/i.test(combined)) {
        targetServiceTab = 'culture';
      } else if (/fotoğraf|galeri/i.test(combined)) {
        targetServiceTab = 'gallery';
      } else if (/gönüllü/i.test(combined)) {
        targetServiceTab = 'volunteer';
      }
    } else if (/anket|oyla/i.test(combined) || row.id.startsWith('not-survey-')) {
      targetServiceTab = 'surveys';
    } else if (/sorun|resmi birime/i.test(combined) || row.id.startsWith('not-issue-')) {
      targetServiceTab = 'village-issues';
    } else if (/resmi kurum|kaymakam|belediye|valilik/i.test(combined)) {
      targetServiceTab = 'officials';
    }
  }
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    timeLabel: row.timeLabel,
    read: row.read,
    targetTab: row.targetTab,
    targetServiceTab,
    recipientMemberId: row.recipientMemberId || undefined,
    recipientPhone: row.recipientPhone || undefined,
    isBroadcast: row.isBroadcast,
  };
}

function sortLugatEntries(rows: Array<typeof lugatEntries.$inferSelect>) {
  return [...rows]
    .sort((a, b) => {
      const aMatch = /^lug-pdf-(\d+)$/.exec(a.id);
      const bMatch = /^lug-pdf-(\d+)$/.exec(b.id);
      if (aMatch && bMatch) return Number(aMatch[1]) - Number(bMatch[1]);
      if (aMatch) return -1;
      if (bMatch) return 1;
      return a.sortOrder - b.sortOrder;
    })
    .map((r) => ({
      id: r.id,
      word: r.word,
      meaning: r.meaning,
      example: r.example,
      contributor: r.contributor || 'Yönetici',
      approvalStatus: r.approvalStatus as 'approved' | 'pending' | 'rejected',
    }));
}

function sortProductsForDisplay<T extends { id: string; createdAt?: Date | null }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const aSeed = /^prod-(\d{1,2})$/.exec(a.id);
    const bSeed = /^prod-(\d{1,2})$/.exec(b.id);
    if (!aSeed && bSeed) return -1;
    if (aSeed && !bSeed) return 1;
    if (aSeed && bSeed) return Number(aSeed[1]) - Number(bSeed[1]);
    const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
    const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
    if (bTime !== aTime) return bTime - aTime;
    return b.id.localeCompare(a.id);
  });
}

const NEWEST_FIRST_COLLECTION_SEED_REGEX = /^(slide|ad|gal|cul|phone)-(\d{1,2})$/;
const NEWEST_FIRST_COLLECTIONS = new Set([
  'promoSlides',
  'adBanners',
  'galleryPhotos',
  'cultureStories',
  'importantPhones',
]);

function sortCollectionGroup<
  T extends { docId: string; createdAt?: Date | null; updatedAt?: Date | null; data: Record<string, unknown> },
>(colName: string, rows: T[]): Record<string, unknown>[] {
  if (colName === 'officialInstitutions') {
    return [...rows]
      .sort((a, b) => {
        const orderA = Number(a.data.order) || 9999;
        const orderB = Number(b.data.order) || 9999;
        if (orderA !== orderB) return orderA - orderB;
        const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
        const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
        return aTime - bTime;
      })
      .map((r) => r.data);
  }
  if (colName === 'surveys') {
    return [...rows]
      .sort((a, b) => {
        const tsA = Number(a.data.createdTimestamp) || (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
        const tsB = Number(b.data.createdTimestamp) || (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
        if (tsB !== tsA) return tsB - tsA;
        return b.docId.localeCompare(a.docId);
      })
      .map((r) => r.data);
  }
  if (!NEWEST_FIRST_COLLECTIONS.has(colName)) {
    return rows.map((r) => r.data);
  }
  return [...rows]
    .sort((a, b) => {
      if (colName === 'adBanners') {
        const aMain = a.data.isMainSponsor ? 1 : 0;
        const bMain = b.data.isMainSponsor ? 1 : 0;
        if (bMain !== aMain) return bMain - aMain;
      }
      const aSeed = NEWEST_FIRST_COLLECTION_SEED_REGEX.exec(a.docId);
      const bSeed = NEWEST_FIRST_COLLECTION_SEED_REGEX.exec(b.docId);
      if (!aSeed && bSeed) return -1;
      if (aSeed && !bSeed) return 1;
      if (aSeed && bSeed) return Number(aSeed[2]) - Number(bSeed[2]);
      const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
      const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
      if (bTime !== aTime) return bTime - aTime;
      return b.docId.localeCompare(a.docId);
    })
    .map((r) => r.data);
}

function formatServerTurkishTimestamp(date: Date): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      timeZone: 'Europe/Istanbul',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

async function getNextMonotonicAnnouncementTimestamp(clientRequested?: unknown): Promise<number> {
  const requested = Number(clientRequested) || 0;
  let maxExisting = 0;
  if (!isSqlConfigured) {
    memoryStore.ensureSeeded();
    for (const row of memoryStore.announcements.values()) {
      const ts = Number(row.createdTimestamp) || 0;
      if (ts > maxExisting) maxExisting = ts;
    }
  } else {
    const existingRows = await db
      .select({ createdTimestamp: announcements.createdTimestamp })
      .from(announcements);
    for (const row of existingRows) {
      const ts = Number(row.createdTimestamp) || 0;
      if (ts > maxExisting) maxExisting = ts;
    }
  }
  return Math.max(Date.now(), requested, maxExisting + 1000);
}

let dailySyncPromise: Promise<void> | null = null;
async function ensureDailyNotificationsForToday(): Promise<void> {
  if (dailySyncPromise) return dailySyncPromise;
  dailySyncPromise = (async () => {
    try {
      const today = getIstanbulDateParts();

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const cfgKey = memoryStore.collectionKey('appSettings', 'dailyNotificationConfig');
        const existingItem = memoryStore.collectionItems.get(cfgKey);
        let config: DailyNotificationConfig;
        if (!existingItem) {
          config = normalizeDailyNotificationConfig(null, today.dayNumber);
          const now = new Date();
          memoryStore.collectionItems.set(cfgKey, {
            collection: 'appSettings',
            docId: 'dailyNotificationConfig',
            ownerAuthKey: null,
            approvalStatus: null,
            isPublic: true,
            data: config as unknown as Record<string, unknown>,
            createdAt: now,
            updatedAt: now,
          });
        } else {
          config = normalizeDailyNotificationConfig(
            existingItem.data as Partial<DailyNotificationConfig>,
            today.dayNumber
          );
        }
        if (!config.enabled) return;
        const poolKey = memoryStore.collectionKey('appSettings', 'notificationPool');
        const poolItem = memoryStore.collectionItems.get(poolKey);
        const poolItems: NotificationPoolItem[] = normalizeNotificationPool(
          (poolItem?.data as { items?: unknown } | undefined)?.items
        );
        const lugatRows = Array.from(memoryStore.lugatEntries.values()).filter(
          (l) => l.approvalStatus === 'approved'
        );
        const sortedWords = sortLugatEntries(lugatRows as Array<typeof lugatEntries.$inferSelect>);
        const daySpecs = buildDailyNotificationsForDay(
          sortedWords,
          today.dayNumber,
          config,
          poolItems
        );
        for (const spec of daySpecs) {
          if (today.minutesOfDay < spec.slotMinutes) continue;
          if (!memoryStore.notifications.has(spec.id)) {
            memoryStore.notifications.set(spec.id, {
              id: spec.id,
              title: spec.title,
              detail: spec.detail,
              timeLabel: `Bugün · ${spec.slotTime}`,
              read: false,
              targetTab: spec.targetTab,
              recipientMemberId: null,
              recipientPhone: null,
              isBroadcast: true,
              createdAt: new Date(),
            });
          }
        }
        return;
      }

      const existingRows = await db
        .select()
        .from(collectionItems)
        .where(
          and(
            eq(collectionItems.collection, 'appSettings'),
            eq(collectionItems.docId, 'dailyNotificationConfig')
          )
        );

      let config: DailyNotificationConfig;
      if (existingRows.length === 0) {
        config = normalizeDailyNotificationConfig(null, today.dayNumber);
        await db
          .insert(collectionItems)
          .values({
            collection: 'appSettings',
            docId: 'dailyNotificationConfig',
            isPublic: true,
            data: config as unknown as Record<string, unknown>,
          })
          .onConflictDoNothing();
      } else {
        config = normalizeDailyNotificationConfig(
          existingRows[0].data as Partial<DailyNotificationConfig>,
          today.dayNumber
        );
      }

      if (!config.enabled) return;

      const [poolRows, lugatRows] = await Promise.all([
        db
          .select()
          .from(collectionItems)
          .where(
            and(
              eq(collectionItems.collection, 'appSettings'),
              eq(collectionItems.docId, 'notificationPool')
            )
          ),
        db
          .select()
          .from(lugatEntries)
          .where(eq(lugatEntries.approvalStatus, 'approved'))
          .orderBy(asc(lugatEntries.sortOrder)),
      ]);

      const poolItems: NotificationPoolItem[] = normalizeNotificationPool(
        (poolRows[0]?.data as { items?: unknown } | undefined)?.items
      );
      const sortedWords = sortLugatEntries(lugatRows);
      const daySpecs = buildDailyNotificationsForDay(
        sortedWords,
        today.dayNumber,
        config,
        poolItems
      );

      for (const spec of daySpecs) {
        if (today.minutesOfDay < spec.slotMinutes) continue;
        await db
          .insert(notifications)
          .values({
            id: spec.id,
            title: spec.title,
            detail: spec.detail,
            timeLabel: `Bugün · ${spec.slotTime}`,
            read: false,
            targetTab: spec.targetTab,
            recipientMemberId: null,
            recipientPhone: null,
            isBroadcast: true,
          })
          .onConflictDoNothing({ target: notifications.id });
      }
    } catch (error) {
      console.error('Daily notification check skipped:', error);
    } finally {
      dailySyncPromise = null;
    }
  })();
  return dailySyncPromise;
}

let scheduledSyncPromise: Promise<void> | null = null;
async function ensureDueScheduledNotificationsPublished(): Promise<void> {
  if (scheduledSyncPromise) return scheduledSyncPromise;
  scheduledSyncPromise = (async () => {
    try {
      const nowMs = Date.now();
      const sentLabel = formatServerTurkishTimestamp(new Date(nowMs));

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        for (const item of memoryStore.collectionItems.values()) {
          if (item.collection !== 'scheduledNotifications') continue;
          const data = item.data || {};
          if (data.status !== 'Bekliyor') continue;
          const targetMs = Date.parse(String(data.scheduledForIso || ''));
          if (!Number.isFinite(targetMs) || targetMs > nowMs) continue;

          const notifId = `not-sched-${item.docId}`;
          const targetTab = String(data.targetTab || 'home');
          if (!memoryStore.notifications.has(notifId)) {
            memoryStore.notifications.set(notifId, {
              id: notifId,
              title: String(data.title || 'Bildirim'),
              detail: String(data.detail || ''),
              timeLabel: 'Şimdi',
              read: false,
              targetTab,
              recipientMemberId: null,
              recipientPhone: null,
              isBroadcast: targetTab !== 'dashboard',
              createdAt: new Date(nowMs),
            });
          }
          item.data = { ...data, status: 'Gönderildi', sentAt: sentLabel };
          item.updatedAt = new Date(nowMs);
        }
        return;
      }

      const schedRows = await db
        .select()
        .from(collectionItems)
        .where(eq(collectionItems.collection, 'scheduledNotifications'));

      for (const row of schedRows) {
        const data = (row.data || {}) as Record<string, unknown>;
        if (data.status !== 'Bekliyor') continue;
        const targetMs = Date.parse(String(data.scheduledForIso || ''));
        if (!Number.isFinite(targetMs) || targetMs > nowMs) continue;

        const notifId = `not-sched-${row.docId}`;
        const targetTab = String(data.targetTab || 'home');
        await db
          .insert(notifications)
          .values({
            id: notifId,
            title: String(data.title || 'Bildirim'),
            detail: String(data.detail || ''),
            timeLabel: 'Şimdi',
            read: false,
            targetTab,
            recipientMemberId: null,
            recipientPhone: null,
            isBroadcast: targetTab !== 'dashboard',
          })
          .onConflictDoNothing({ target: notifications.id });

        await db
          .update(collectionItems)
          .set({
            data: { ...data, status: 'Gönderildi', sentAt: sentLabel },
            updatedAt: new Date(nowMs),
          })
          .where(
            and(
              eq(collectionItems.collection, 'scheduledNotifications'),
              eq(collectionItems.docId, row.docId)
            )
          );
      }
    } catch (error) {
      console.error('Scheduled notification check skipped:', error);
    } finally {
      scheduledSyncPromise = null;
    }
  })();
  return scheduledSyncPromise;
}

async function startServer() {
  const app = express();
  app.set('etag', false);
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    next();
  });
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (
      origin &&
      (origin === 'https://localhost' ||
        origin === 'http://localhost' ||
        origin === 'capacitor://localhost' ||
        origin.includes('.run.app'))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  });
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/users', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const allUsers = await getUsers();
      res.json(allUsers);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Kullanıcı listesi alınamadı.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/auth/google-session', requireAuth, async (req: AuthRequest, res) => {
    const isAdmin = Boolean(req.isAdminUser);
    const token = signSessionToken({
      memberId: req.user?.uid || 'google-user',
      authKey: req.user?.uid || 'google-user',
      phoneKey: (req.user?.email || 'google-user').toLowerCase(),
      role: isAdmin ? 'admin' : 'member',
    });
    res.json({
      ok: true,
      token,
      uid: req.user?.uid,
      email: req.user?.email,
      isAdmin,
    });
  });

  app.post('/api/auth/admin-login', async (req, res) => {
    try {
      await ensureSeededDatabase();
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      const passDigest = sha256Hex(`sihli-admin-v1:${password}`);
      if (
        (email !== 'yonetici@sihli.org' && email !== 'yonetici') ||
        !VALID_ADMIN_PASS_DIGESTS.has(passDigest)
      ) {
        return res.status(401).json({
          ok: false,
          error: 'Yönetici bilgileri hatalı. Lütfen kontrol edip tekrar deneyin.',
        });
      }

      const token = signSessionToken({
        memberId: 'mem-1',
        authKey: 'admin-local',
        phoneKey: 'admin-local',
        role: 'admin',
      });

      return res.json({
        ok: true,
        token,
        session: {
          role: 'admin',
          fullName: 'Mehmet Yılmaz',
          firstName: 'Mehmet',
          lastName: 'Yılmaz',
          phone: '0532 555 12 34',
          neighborhood: 'Yukarı Mahalle',
          villageAddress: 'Şıhlı Köyü, Yukarı Mahalle No: 12',
          adanaAddress: 'Akçatur Cad. No: 8, Seyhan / Adana',
          status: 'Aktif',
        },
      });
    } catch (error) {
      console.error('Admin login failed:', error);
      return res.status(500).json({ ok: false, error: 'Yönetici girişi sırasında hata oluştu.' });
    }
  });

  app.post('/api/auth/member-register', async (req, res) => {
    try {
      await ensureSeededDatabase();
      const body = req.body || {};
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const password = typeof body.password === 'string' ? body.password.trim() : '';
      const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
      const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
      const fullName =
        typeof body.fullName === 'string' && body.fullName.trim()
          ? body.fullName.trim()
          : `${firstName} ${lastName}`.trim();
      const villageAddress =
        typeof body.villageAddress === 'string' ? body.villageAddress.trim() : '';
      const adanaAddress =
        typeof body.adanaAddress === 'string' ? body.adanaAddress.trim() : '';
      const joinedDate =
        typeof body.joinedDate === 'string' && body.joinedDate.trim()
          ? body.joinedDate.trim()
          : new Date().toLocaleDateString('tr-TR');
      const rawAvatar = typeof body.avatar === 'string' ? body.avatar.trim() : '';
      const avatar = rawAvatar && rawAvatar.length <= 260000 ? rawAvatar : null;

      if (!fullName || !phone || password.length < 6) {
        return res.status(400).json({
          ok: false,
          error: 'Ad soyad, geçerli telefon ve en az 6 haneli şifre gereklidir.',
        });
      }

      const phoneKey = computePhoneKey(phone);
      const memberId = sanitizeId(body.id, 'mem');
      const authKey = computeAuthKey(phone, password);
      const passwordHash = computePasswordHash(phone, password);

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existingMem = Array.from(memoryStore.members.values()).find(
          (m) => m.phoneKey === phoneKey
        );
        if (existingMem) {
          return res.status(409).json({
            ok: false,
            error:
              'Bu telefon numarası zaten kayıtlı. "Üye Girişi" sekmesinden giriş yapabilirsiniz.',
          });
        }
        const now = new Date();
        const inserted = {
          id: memberId,
          userId: null,
          fullName,
          firstName: firstName || null,
          lastName: lastName || null,
          phone,
          phoneKey,
          authKey,
          passwordHash,
          neighborhood: villageAddress || 'Şıhlı',
          villageAddress: villageAddress || null,
          adanaAddress: adanaAddress || null,
          role: 'Üye',
          status: 'Onay Bekliyor',
          joinedDate,
          avatar,
          readAnnouncementIds: [] as string[],
          createdAt: now,
          updatedAt: now,
        };
        memoryStore.members.set(memberId, inserted);
        const token = signSessionToken({
          memberId: inserted.id,
          authKey: inserted.authKey,
          phoneKey: inserted.phoneKey,
          role: 'member',
        });
        const safeMember = serializeMemberSafe(inserted as typeof members.$inferSelect);
        return res.json({
          ok: true,
          token,
          member: safeMember,
          session: {
            role: 'member' as const,
            fullName: safeMember.fullName,
            firstName: safeMember.firstName,
            lastName: safeMember.lastName,
            phone: safeMember.phone,
            neighborhood: safeMember.neighborhood,
            villageAddress: safeMember.villageAddress,
            adanaAddress: safeMember.adanaAddress,
            status: safeMember.status,
            avatar: safeMember.avatar,
            memberId: safeMember.id,
            authKey: safeMember.authKey,
            phoneKey: safeMember.phoneKey,
          },
        });
      }

      const existing = await db
        .select({ id: members.id })
        .from(members)
        .where(eq(members.phoneKey, phoneKey));

      if (existing.length > 0) {
        return res.status(409).json({
          ok: false,
          error:
            'Bu telefon numarası zaten kayıtlı. "Üye Girişi" sekmesinden giriş yapabilirsiniz.',
        });
      }

      const [inserted] = await db
        .insert(members)
        .values({
          id: memberId,
          fullName,
          firstName: firstName || null,
          lastName: lastName || null,
          phone,
          phoneKey,
          authKey,
          passwordHash,
          neighborhood: villageAddress || 'Şıhlı',
          villageAddress: villageAddress || null,
          adanaAddress: adanaAddress || null,
          role: 'Üye',
          status: 'Onay Bekliyor',
          joinedDate,
          avatar,
          readAnnouncementIds: [],
        })
        .returning();

      const token = signSessionToken({
        memberId: inserted.id,
        authKey: inserted.authKey,
        phoneKey: inserted.phoneKey,
        role: 'member',
      });

      const safeMember = serializeMemberSafe(inserted);
      return res.json({
        ok: true,
        token,
        member: safeMember,
        session: {
          role: 'member' as const,
          fullName: safeMember.fullName,
          firstName: safeMember.firstName,
          lastName: safeMember.lastName,
          phone: safeMember.phone,
          neighborhood: safeMember.neighborhood,
          villageAddress: safeMember.villageAddress,
          adanaAddress: safeMember.adanaAddress,
          status: safeMember.status,
          avatar: safeMember.avatar,
          memberId: safeMember.id,
          authKey: safeMember.authKey,
          phoneKey: safeMember.phoneKey,
        },
      });
    } catch (error) {
      console.error('Member register failed:', error);
      return res.status(500).json({
        ok: false,
        error: 'Üyelik kaydı oluşturulamadı. Lütfen tekrar deneyin.',
      });
    }
  });

  app.post('/api/auth/member-login', async (req, res) => {
    try {
      await ensureSeededDatabase();
      const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

      if (!phone || !password) {
        return res.status(400).json({
          ok: false,
          error: 'Telefon numarası ve şifre gereklidir.',
        });
      }

      const phoneKey = computePhoneKey(phone);
      const enteredHash = computePasswordHash(phone, password);
      let found: typeof members.$inferSelect | undefined;
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        found = Array.from(memoryStore.members.values()).find(
          (m) => m.phoneKey === phoneKey
        ) as typeof members.$inferSelect | undefined;
      } else {
        [found] = await db
          .select()
          .from(members)
          .where(eq(members.phoneKey, phoneKey));
      }

      if (!found) {
        return res.status(404).json({
          ok: false,
          foundPhoneButWrongPassword: false,
          error:
            'Bu numara ile kayıtlı üyelik bulunamadı. Lütfen "Üye Ol" sekmesinden kayıt oluşturun.',
        });
      }

      if (found.passwordHash !== enteredHash) {
        return res.status(401).json({
          ok: false,
          foundPhoneButWrongPassword: true,
          error: 'Girdiğiniz şifre hatalı. Lütfen kontrol edip tekrar deneyin.',
        });
      }

      const role = found.role === 'Yönetici' ? 'admin' : 'member';
      const token = signSessionToken({
        memberId: found.id,
        authKey: found.authKey,
        phoneKey: found.phoneKey,
        role,
      });

      return res.json({
        ok: true,
        token,
        readAnnouncementIds: Array.isArray(found.readAnnouncementIds)
          ? found.readAnnouncementIds
          : [],
        session: {
          role,
          fullName: found.fullName,
          firstName: found.firstName || undefined,
          lastName: found.lastName || undefined,
          phone: found.phone,
          neighborhood: found.neighborhood,
          villageAddress: found.villageAddress || undefined,
          adanaAddress: found.adanaAddress || undefined,
          status: found.status as 'Aktif' | 'Onaylandı' | 'Onay Bekliyor',
          avatar: found.avatar || undefined,
          memberId: found.id,
          authKey: found.authKey,
          phoneKey: found.phoneKey,
        },
      });
    } catch (error) {
      console.error('Member login failed:', error);
      return res.status(500).json({
        ok: false,
        error: 'Veritabanı bağlantısı sırasında bir hata oluştu. Lütfen tekrar deneyin.',
      });
    }
  });

  app.get('/api/member/status/:memberId', async (req, res) => {
    try {
      await ensureSeededDatabase();
      const memberId = sanitizeId(req.params.memberId, 'mem');
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const found = memoryStore.members.get(memberId);
        if (!found) {
          return res.status(404).json({ error: 'Üye bulunamadı.' });
        }
        return res.json({ memberId: found.id, status: found.status, role: found.role });
      }
      const [found] = await db
        .select({ id: members.id, status: members.status, role: members.role })
        .from(members)
        .where(eq(members.id, memberId));

      if (!found) {
        return res.status(404).json({ error: 'Üye bulunamadı.' });
      }
      return res.json({ memberId: found.id, status: found.status, role: found.role });
    } catch (error) {
      console.error('Status check failed:', error);
      return res.status(500).json({ error: 'Durum sorgulanamadı.' });
    }
  });

  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      await ensureSeededDatabase();
      await ensureDailyNotificationsForToday();
      await ensureDueScheduledNotificationsPublished();

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const annRows = Array.from(memoryStore.announcements.values())
          .filter((a) => a.published && a.approvalStatus === 'approved')
          .sort((a, b) => (Number(b.createdTimestamp) || 0) - (Number(a.createdTimestamp) || 0));
        const postRows = Array.from(memoryStore.posts.values())
          .filter((p) => p.approvalStatus === 'approved')
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const prodRows = sortProductsForDisplay(
          Array.from(memoryStore.products.values()).filter((p) => p.isPublic)
        );
        const lugatRows = Array.from(memoryStore.lugatEntries.values())
          .filter((l) => l.approvalStatus === 'approved')
          .sort((a, b) => a.sortOrder - b.sortOrder);
        const notifRows = Array.from(memoryStore.notifications.values())
          .filter((n) => n.isBroadcast)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const collRows = Array.from(memoryStore.collectionItems.values()).filter(
          (c) => c.isPublic
        );

        const groupedRows: Record<string, typeof collRows> = {};
        const settings: Record<string, Record<string, unknown>> = {};
        for (const item of collRows) {
          if (item.collection === 'appSettings') {
            settings[item.docId] = item.data;
            continue;
          }
          if (
            item.collection === 'galleryPhotos' &&
            item.approvalStatus &&
            item.approvalStatus !== 'approved'
          ) {
            continue;
          }
          if (
            item.collection === 'promoSlides' &&
            item.data &&
            item.data.published === false
          ) {
            continue;
          }
          if (!groupedRows[item.collection]) groupedRows[item.collection] = [];
          groupedRows[item.collection].push(item);
        }

        const grouped: Record<string, Record<string, unknown>[]> = {};
        for (const [colName, items] of Object.entries(groupedRows)) {
          grouped[colName] = sortCollectionGroup(colName, items);
        }

        return res.json({
          announcements: annRows.map((r) => serializeAnnouncement(r as typeof announcements.$inferSelect)),
          posts: postRows.map((r) => serializePost(r as typeof posts.$inferSelect)),
          products: prodRows.map((r) => serializeProduct(r as typeof products.$inferSelect)),
          lugatEntries: sortLugatEntries(lugatRows as Array<typeof lugatEntries.$inferSelect>),
          notifications: notifRows.map((r) => serializeNotification(r as typeof notifications.$inferSelect)),
          promoSlides: grouped.promoSlides || [],
          adBanners: grouped.adBanners || [],
          busSchedules: grouped.busSchedules || [],
          dolmusStops: grouped.dolmusStops || [],
          boardMembers: grouped.boardMembers || [],
          importantPhones: grouped.importantPhones || [],
          cultureStories: grouped.cultureStories || [],
          galleryPhotos: grouped.galleryPhotos || [],
          officialInstitutions: grouped.officialInstitutions || [],
          surveys: grouped.surveys || [],
          settings,
        });
      }

      const [
        annRows,
        postRows,
        prodRows,
        lugatRows,
        notifRows,
        collRows,
      ] = await Promise.all([
        db
          .select()
          .from(announcements)
          .where(
            and(
              eq(announcements.published, true),
              eq(announcements.approvalStatus, 'approved')
            )
          )
          .orderBy(desc(announcements.createdTimestamp)),
        db.select().from(posts).where(eq(posts.approvalStatus, 'approved')).orderBy(desc(posts.createdAt)),
        db.select().from(products).where(eq(products.isPublic, true)).orderBy(asc(products.id)),
        db
          .select()
          .from(lugatEntries)
          .where(eq(lugatEntries.approvalStatus, 'approved'))
          .orderBy(asc(lugatEntries.sortOrder)),
        db
          .select()
          .from(notifications)
          .where(eq(notifications.isBroadcast, true))
          .orderBy(desc(notifications.createdAt)),
        db
          .select()
          .from(collectionItems)
          .where(eq(collectionItems.isPublic, true))
          .orderBy(asc(collectionItems.id)),
      ]);

      const groupedRows: Record<string, typeof collRows> = {};
      const settings: Record<string, Record<string, unknown>> = {};

      for (const item of collRows) {
        if (item.collection === 'appSettings') {
          settings[item.docId] = item.data;
          continue;
        }
        if (
          item.collection === 'galleryPhotos' &&
          item.approvalStatus &&
          item.approvalStatus !== 'approved'
        ) {
          continue;
        }
        if (
          item.collection === 'promoSlides' &&
          item.data &&
          item.data.published === false
        ) {
          continue;
        }
        if (!groupedRows[item.collection]) groupedRows[item.collection] = [];
        groupedRows[item.collection].push(item);
      }

      const grouped: Record<string, Record<string, unknown>[]> = {};
      for (const [colName, items] of Object.entries(groupedRows)) {
        grouped[colName] = sortCollectionGroup(colName, items);
      }

      return res.json({
        announcements: annRows.map(serializeAnnouncement),
        posts: postRows.map(serializePost),
        products: sortProductsForDisplay(prodRows).map(serializeProduct),
        lugatEntries: sortLugatEntries(lugatRows),
        notifications: notifRows.map(serializeNotification),
        promoSlides: grouped.promoSlides || [],
        adBanners: grouped.adBanners || [],
        busSchedules: grouped.busSchedules || [],
        dolmusStops: grouped.dolmusStops || [],
        boardMembers: grouped.boardMembers || [],
        importantPhones: grouped.importantPhones || [],
        cultureStories: grouped.cultureStories || [],
        galleryPhotos: grouped.galleryPhotos || [],
        officialInstitutions: grouped.officialInstitutions || [],
        surveys: grouped.surveys || [],
        settings,
      });
    } catch (error) {
      console.error('Public bootstrap failed:', error);
      return res.status(500).json({ error: 'Veriler yüklenemedi.' });
    }
  });

  app.get('/api/member/bootstrap', requireSession, async (req: AuthRequest, res) => {
    try {
      await ensureSeededDatabase();
      await ensureDailyNotificationsForToday();
      await ensureDueScheduledNotificationsPublished();
      const authKey = req.memberAuth?.authKey;
      const memberId = req.memberAuth?.memberId;

      if (!authKey || !memberId) {
        return res.json({ member: null, orders: [], notifications: [] });
      }

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const memberRow = memoryStore.members.get(memberId);
        const ownOrders = Array.from(memoryStore.orders.values()).filter(
          (o) => o.ownerAuthKey === authKey
        );
        const allNotifs = Array.from(memoryStore.notifications.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
        const memberDigits = (memberRow?.phone || '').replace(/\D/g, '');
        const visibleNotifs = allNotifs.filter((n) => {
          if (n.targetTab === 'dashboard' && !req.isAdminUser) return false;
          if (n.isBroadcast) return true;
          if (n.recipientMemberId && n.recipientMemberId === memberId) return true;
          const nDigits = (n.recipientPhone || '').replace(/\D/g, '');
          if (nDigits && memberDigits && nDigits === memberDigits) return true;
          return false;
        });
        const ownCollections: Record<string, Record<string, unknown>[]> = {};
        for (const row of memoryStore.collectionItems.values()) {
          if (row.ownerAuthKey === authKey) {
            if (!ownCollections[row.collection]) ownCollections[row.collection] = [];
            ownCollections[row.collection].push(row.data);
          }
        }
        return res.json({
          member: memberRow
            ? serializeMemberSafe(memberRow as typeof members.$inferSelect)
            : null,
          orders: ownOrders.map((o) => serializeOrder(o as typeof orders.$inferSelect)),
          notifications: visibleNotifs.map((n) =>
            serializeNotification(n as typeof notifications.$inferSelect)
          ),
          ownCollections,
        });
      }

      const [memberRow] = await db
        .select()
        .from(members)
        .where(eq(members.id, memberId));

      const ownOrders = await db
        .select()
        .from(orders)
        .where(eq(orders.ownerAuthKey, authKey));

      const allNotifs = await db
        .select()
        .from(notifications)
        .orderBy(desc(notifications.createdAt));

      const memberDigits = (memberRow?.phone || '').replace(/\D/g, '');
      const visibleNotifs = allNotifs.filter((n) => {
        if (n.targetTab === 'dashboard' && !req.isAdminUser) return false;
        if (n.isBroadcast) return true;
        if (n.recipientMemberId && n.recipientMemberId === memberId) return true;
        const nDigits = (n.recipientPhone || '').replace(/\D/g, '');
        if (nDigits && memberDigits && nDigits === memberDigits) return true;
        return false;
      });

      const ownCollectionRows = await db
        .select()
        .from(collectionItems)
        .where(eq(collectionItems.ownerAuthKey, authKey));

      const ownCollections: Record<string, Record<string, unknown>[]> = {};
      for (const row of ownCollectionRows) {
        if (!ownCollections[row.collection]) ownCollections[row.collection] = [];
        ownCollections[row.collection].push(row.data);
      }

      return res.json({
        member: memberRow ? serializeMemberSafe(memberRow) : null,
        orders: ownOrders.map(serializeOrder),
        notifications: visibleNotifs.map(serializeNotification),
        ownCollections,
      });
    } catch (error) {
      console.error('Member bootstrap failed:', error);
      return res.status(500).json({ error: 'Üye verileri alınamadı.' });
    }
  });

  app.put('/api/member/read-announcements', requireSession, async (req: AuthRequest, res) => {
    try {
      const memberId = req.memberAuth?.memberId;
      if (!memberId) return res.json({ ok: true });
      const readIds = Array.isArray(req.body?.readIds)
        ? req.body.readIds.map(String).slice(0, 500)
        : [];
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const mem = memoryStore.members.get(memberId);
        if (mem) {
          mem.readAnnouncementIds = readIds;
          mem.updatedAt = new Date();
        }
        return res.json({ ok: true });
      }
      await db
        .update(members)
        .set({ readAnnouncementIds: readIds, updatedAt: new Date() })
        .where(eq(members.id, memberId));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Update read announcements failed:', error);
      return res.status(500).json({ error: 'Okundu bilgisi güncellenemedi.' });
    }
  });

  app.put('/api/member/profile', requireSession, async (req: AuthRequest, res) => {
    try {
      const memberId = req.memberAuth?.memberId;
      if (!memberId) return res.status(400).json({ error: 'Üye kimliği bulunamadı.' });

      const body = req.body || {};
      const updates: Partial<typeof members.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (typeof body.fullName === 'string' && body.fullName.trim()) {
        updates.fullName = body.fullName.trim();
      }
      if (typeof body.phone === 'string' && body.phone.trim()) {
        updates.phone = body.phone.trim();
        updates.phoneKey = computePhoneKey(body.phone.trim());
      }
      if (typeof body.neighborhood === 'string') updates.neighborhood = body.neighborhood;
      if (typeof body.villageAddress === 'string') updates.villageAddress = body.villageAddress;
      if (typeof body.adanaAddress === 'string') updates.adanaAddress = body.adanaAddress;
      if (typeof body.avatar === 'string' && body.avatar.length <= 260000) {
        updates.avatar = body.avatar;
      }

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const mem = memoryStore.members.get(memberId);
        if (mem) {
          if (updates.fullName) mem.fullName = updates.fullName;
          if (updates.phone) {
            mem.phone = updates.phone;
            mem.phoneKey = updates.phoneKey!;
          }
          if (updates.neighborhood !== undefined) mem.neighborhood = updates.neighborhood;
          if (updates.villageAddress !== undefined) mem.villageAddress = updates.villageAddress;
          if (updates.adanaAddress !== undefined) mem.adanaAddress = updates.adanaAddress;
          if (updates.avatar !== undefined) mem.avatar = updates.avatar;
          mem.updatedAt = new Date();
        }
        return res.json({
          ok: true,
          member: mem ? serializeMemberSafe(mem as typeof members.$inferSelect) : null,
        });
      }

      const [updated] = await db
        .update(members)
        .set(updates)
        .where(eq(members.id, memberId))
        .returning();

      return res.json({ ok: true, member: updated ? serializeMemberSafe(updated) : null });
    } catch (error) {
      console.error('Update member profile failed:', error);
      return res.status(500).json({ error: 'Profil güncellenemedi.' });
    }
  });

  app.put('/api/member/password', requireSession, async (req: AuthRequest, res) => {
    try {
      const memberId = req.memberAuth?.memberId;
      if (!memberId) return res.status(400).json({ error: 'Üye kimliği bulunamadı.' });
      const currentPass = typeof req.body?.currentPass === 'string' ? req.body.currentPass.trim() : '';
      const newPass = typeof req.body?.newPass === 'string' ? req.body.newPass.trim() : '';
      if (newPass.length < 4) {
        return res.status(400).json({ ok: false, message: 'Yeni şifre en az 4 karakter olmalıdır.' });
      }
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const found = memoryStore.members.get(memberId);
        if (!found) {
          return res.status(404).json({ ok: false, message: 'Üye kaydı bulunamadı.' });
        }
        const currentHash = computePasswordHash(found.phone, currentPass);
        if (found.passwordHash !== currentHash) {
          return res.status(401).json({
            ok: false,
            message: 'Mevcut şifreniz hatalı. Lütfen kontrol edin.',
          });
        }
        const nextPasswordHash = computePasswordHash(found.phone, newPass);
        const nextAuthKey = computeAuthKey(found.phone, newPass);
        found.passwordHash = nextPasswordHash;
        found.authKey = nextAuthKey;
        found.updatedAt = new Date();
        const token = signSessionToken({
          memberId: found.id,
          authKey: nextAuthKey,
          phoneKey: found.phoneKey,
          role: found.role === 'Yönetici' ? 'admin' : 'member',
        });
        return res.json({ ok: true, token, authKey: nextAuthKey, message: 'Şifreniz başarıyla güncellendi.' });
      }
      const [found] = await db.select().from(members).where(eq(members.id, memberId));
      if (!found) {
        return res.status(404).json({ ok: false, message: 'Üye kaydı bulunamadı.' });
      }
      const currentHash = computePasswordHash(found.phone, currentPass);
      if (found.passwordHash !== currentHash) {
        return res.status(401).json({
          ok: false,
          message: 'Mevcut şifreniz hatalı. Lütfen kontrol edin.',
        });
      }
      const nextPasswordHash = computePasswordHash(found.phone, newPass);
      const nextAuthKey = computeAuthKey(found.phone, newPass);
      await db
        .update(members)
        .set({ passwordHash: nextPasswordHash, authKey: nextAuthKey, updatedAt: new Date() })
        .where(eq(members.id, memberId));

      const token = signSessionToken({
        memberId: found.id,
        authKey: nextAuthKey,
        phoneKey: found.phoneKey,
        role: found.role === 'Yönetici' ? 'admin' : 'member',
      });
      return res.json({ ok: true, token, authKey: nextAuthKey, message: 'Şifreniz başarıyla güncellendi.' });
    } catch (error) {
      console.error('Password update failed:', error);
      return res.status(500).json({ ok: false, message: 'Şifre güncellenemedi.' });
    }
  });

  app.delete('/api/member/account', requireSession, async (req: AuthRequest, res) => {
    try {
      const memberId = req.memberAuth?.memberId;
      if (memberId && memberId !== 'mem-1') {
        if (!isSqlConfigured) {
          memoryStore.members.delete(memberId);
        } else {
          await db.delete(members).where(eq(members.id, memberId));
        }
      }
      return res.json({ ok: true });
    } catch (error) {
      console.error('Account deletion failed:', error);
      return res.status(500).json({ error: 'Hesap silinemedi.' });
    }
  });

  // Member community & submission endpoints
  app.post('/api/orders', requireSession, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const orderId = sanitizeId(body.id, 'ORD');
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existing = memoryStore.orders.get(orderId);
        const saved = existing
          ? {
              ...existing,
              status: String(body.status || 'Onaylandı & Hazırlanıyor'),
              paymentVerified: Boolean(body.paymentVerified),
            }
          : {
              id: orderId,
              customerName: String(body.customerName || 'Üye'),
              customerPhone: body.customerPhone ? String(body.customerPhone) : null,
              ownerAuthKey: req.memberAuth?.authKey || null,
              itemsSummary: String(body.itemsSummary || ''),
              totalAmount: Number(body.totalAmount) || 0,
              paymentMethod: String(body.paymentMethod || 'Elden Nakit Ödeme'),
              paymentVerified: Boolean(body.paymentVerified),
              transferReference: body.transferReference ? String(body.transferReference) : null,
              deliveryLocation: String(body.deliveryLocation || ''),
              status: String(body.status || 'Onaylandı & Hazırlanıyor'),
              dateLabel: String(body.date || new Date().toLocaleDateString('tr-TR')),
              createdAt: new Date(),
            };
        memoryStore.orders.set(orderId, saved);
        return res.json({ ok: true, order: serializeOrder(saved as typeof orders.$inferSelect) });
      }
      const [saved] = await db
        .insert(orders)
        .values({
          id: orderId,
          customerName: String(body.customerName || 'Üye'),
          customerPhone: body.customerPhone ? String(body.customerPhone) : null,
          ownerAuthKey: req.memberAuth?.authKey || null,
          itemsSummary: String(body.itemsSummary || ''),
          totalAmount: Number(body.totalAmount) || 0,
          paymentMethod: String(body.paymentMethod || 'Elden Nakit Ödeme'),
          paymentVerified: Boolean(body.paymentVerified),
          transferReference: body.transferReference ? String(body.transferReference) : null,
          deliveryLocation: String(body.deliveryLocation || ''),
          status: String(body.status || 'Onaylandı & Hazırlanıyor'),
          dateLabel: String(body.date || new Date().toLocaleDateString('tr-TR')),
        })
        .onConflictDoUpdate({
          target: orders.id,
          set: {
            status: String(body.status || 'Onaylandı & Hazırlanıyor'),
            paymentVerified: Boolean(body.paymentVerified),
          },
        })
        .returning();
      return res.json({ ok: true, order: serializeOrder(saved) });
    } catch (error) {
      console.error('Save order failed:', error);
      return res.status(500).json({ error: 'Sipariş kaydedilemedi.' });
    }
  });

  app.post('/api/posts', requireSession, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const id = sanitizeId(body.id, 'post');
      const approvalStatus = req.isAdminUser ? 'approved' : 'pending';
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const saved = {
          id,
          authorName: String(body.authorName || 'Üye'),
          authorLocation: String(body.authorLocation || 'Şıhlı'),
          authorAvatar: body.authorAvatar ? String(body.authorAvatar) : null,
          content: String(body.content || ''),
          image: body.image ? String(body.image) : null,
          createdAtLabel: String(body.createdAt || 'Şimdi'),
          likes: 0,
          comments: [],
          approvalStatus,
          createdAt: new Date(),
        };
        memoryStore.posts.set(id, saved);
        return res.json({ ok: true, post: serializePost(saved as typeof posts.$inferSelect) });
      }
      const [saved] = await db
        .insert(posts)
        .values({
          id,
          authorName: String(body.authorName || 'Üye'),
          authorLocation: String(body.authorLocation || 'Şıhlı'),
          authorAvatar: body.authorAvatar ? String(body.authorAvatar) : null,
          content: String(body.content || ''),
          image: body.image ? String(body.image) : null,
          createdAtLabel: String(body.createdAt || 'Şimdi'),
          likes: 0,
          comments: [],
          approvalStatus,
        })
        .returning();
      return res.json({ ok: true, post: serializePost(saved) });
    } catch (error) {
      console.error('Create post failed:', error);
      return res.status(500).json({ error: 'Paylaşım kaydedilemedi.' });
    }
  });

  app.put('/api/posts/:id/likes', requireSession, async (req, res) => {
    try {
      const postId = sanitizeId(req.params.id, 'post');
      const likes = Math.max(0, Number(req.body?.likes) || 0);
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const post = memoryStore.posts.get(postId);
        if (post) post.likes = likes;
        return res.json({ ok: true });
      }
      await db.update(posts).set({ likes }).where(eq(posts.id, postId));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Update post likes failed:', error);
      return res.status(500).json({ error: 'Beğeni güncellenemedi.' });
    }
  });

  app.put('/api/posts/:id/comments', requireSession, async (req, res) => {
    try {
      const postId = sanitizeId(req.params.id, 'post');
      const comments = Array.isArray(req.body?.comments) ? req.body.comments : [];
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const post = memoryStore.posts.get(postId);
        if (post) post.comments = comments;
        return res.json({ ok: true });
      }
      await db.update(posts).set({ comments }).where(eq(posts.id, postId));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Update post comments failed:', error);
      return res.status(500).json({ error: 'Yorum güncellenemedi.' });
    }
  });

  const findWeddingConflictOnServer = async (
    dateLabel: string,
    excludeId?: string
  ): Promise<{ id: string; title: string; dateLabel: string } | null> => {
    const targetKey = parseWeddingDateKey(dateLabel);
    if (!targetKey) return null;

    if (!isSqlConfigured) {
      memoryStore.ensureSeeded();
      for (const row of memoryStore.announcements.values()) {
        if (excludeId && row.id === excludeId) continue;
        if (row.category === 'dugun' && row.approvalStatus === 'approved' && row.published) {
          if (parseWeddingDateKey(row.dateLabel) === targetKey) {
            return { id: row.id, title: row.title, dateLabel: row.dateLabel };
          }
        }
      }
      return null;
    }

    const existingApproved = await db
      .select({
        id: announcements.id,
        title: announcements.title,
        dateLabel: announcements.dateLabel,
      })
      .from(announcements)
      .where(
        and(
          eq(announcements.category, 'dugun'),
          eq(announcements.approvalStatus, 'approved'),
          eq(announcements.published, true)
        )
      );

    for (const row of existingApproved) {
      if (excludeId && row.id === excludeId) continue;
      if (parseWeddingDateKey(row.dateLabel) === targetKey) {
        return row;
      }
    }
    return null;
  };

  app.post('/api/submissions/announcement', requireSession, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const id = sanitizeId(body.id, 'ann');
      const category = String(body.category || 'dugun');
      const dateLabel = String(body.dateLabel || '');
      const isAdmin = Boolean(req.isAdminUser);
      const approvalStatus = isAdmin && body.approvalStatus === 'approved' ? 'approved' : 'pending';
      const published = isAdmin ? Boolean(body.published) : false;

      if (category === 'dugun') {
        if (!parseWeddingDateKey(dateLabel)) {
          return res.status(400).json({ error: 'Lütfen geçerli bir düğün tarihi seçin.' });
        }
        const conflict = await findWeddingConflictOnServer(dateLabel, id);
        if (conflict) {
          return res.status(409).json({
            error: `${dateLabel} tarihinde onaylı bir düğün (${conflict.title}) zaten mevcut. Aynı güne ikinci düğün eklenemez.`,
          });
        }
      }

      const resolvedTimestamp =
        isAdmin && published && approvalStatus === 'approved'
          ? await getNextMonotonicAnnouncementTimestamp(body.createdTimestamp)
          : Number(body.createdTimestamp) || Date.now();

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const saved = {
          id,
          category: String(body.category || 'dugun'),
          title: String(body.title || ''),
          summary: String(body.summary || ''),
          description: String(body.description || ''),
          dateLabel: String(body.dateLabel || ''),
          timeLabel: body.timeLabel ? String(body.timeLabel) : null,
          location: String(body.location || ''),
          approvalStatus,
          published,
          submittedBy: body.submittedBy ? String(body.submittedBy) : null,
          createdAtLabel: String(body.createdAt || 'Şimdi'),
          createdTimestamp: resolvedTimestamp,
          data: { ...body, id, approvalStatus, published, createdTimestamp: resolvedTimestamp },
          updatedAt: new Date(),
        };
        memoryStore.announcements.set(id, saved);
        return res.json({
          ok: true,
          announcement: serializeAnnouncement(saved as typeof announcements.$inferSelect),
        });
      }
      const [saved] = await db
        .insert(announcements)
        .values({
          id,
          category: String(body.category || 'dugun'),
          title: String(body.title || ''),
          summary: String(body.summary || ''),
          description: String(body.description || ''),
          dateLabel: String(body.dateLabel || ''),
          timeLabel: body.timeLabel ? String(body.timeLabel) : null,
          location: String(body.location || ''),
          approvalStatus,
          published,
          submittedBy: body.submittedBy ? String(body.submittedBy) : null,
          createdAtLabel: String(body.createdAt || 'Şimdi'),
          createdTimestamp: resolvedTimestamp,
          data: { ...body, id, approvalStatus, published, createdTimestamp: resolvedTimestamp },
        })
        .returning();
      return res.json({ ok: true, announcement: serializeAnnouncement(saved) });
    } catch (error) {
      console.error('Create announcement submission failed:', error);
      return res.status(500).json({ error: 'Başvuru kaydedilemedi.' });
    }
  });

  app.put('/api/announcements/:id/replies', requireSession, async (req, res) => {
    try {
      const annId = sanitizeId(req.params.id, 'ann');
      const replies = Array.isArray(req.body?.replies) ? req.body.replies : [];
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existing = memoryStore.announcements.get(annId);
        if (!existing) return res.status(404).json({ error: 'Kayıt bulunamadı.' });
        existing.data = { ...(existing.data || {}), replies };
        existing.updatedAt = new Date();
        return res.json({ ok: true });
      }
      const [existing] = await db
        .select()
        .from(announcements)
        .where(eq(announcements.id, annId));
      if (!existing) return res.status(404).json({ error: 'Kayıt bulunamadı.' });
      await db
        .update(announcements)
        .set({ data: { ...(existing.data || {}), replies }, updatedAt: new Date() })
        .where(eq(announcements.id, annId));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Update announcement replies failed:', error);
      return res.status(500).json({ error: 'Yanıt kaydedilemedi.' });
    }
  });

  app.post('/api/submissions/lugat', requireSession, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const id = sanitizeId(body.id, 'lug');
      const approvalStatus = req.isAdminUser ? String(body.approvalStatus || 'approved') : 'pending';
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existing = memoryStore.lugatEntries.get(id);
        memoryStore.lugatEntries.set(id, {
          id,
          sortOrder: existing?.sortOrder ?? 1000,
          word: String(body.word || ''),
          meaning: String(body.meaning || ''),
          example: String(body.example || ''),
          contributor: body.contributor ? String(body.contributor) : 'Üye',
          approvalStatus,
          createdAt: existing?.createdAt ?? new Date(),
        });
        return res.json({ ok: true });
      }
      await db
        .insert(lugatEntries)
        .values({
          id,
          sortOrder: 1000,
          word: String(body.word || ''),
          meaning: String(body.meaning || ''),
          example: String(body.example || ''),
          contributor: body.contributor ? String(body.contributor) : 'Üye',
          approvalStatus,
        })
        .onConflictDoUpdate({
          target: lugatEntries.id,
          set: {
            word: String(body.word || ''),
            meaning: String(body.meaning || ''),
            example: String(body.example || ''),
            contributor: body.contributor ? String(body.contributor) : 'Üye',
            approvalStatus,
          },
        });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Create lugat submission failed:', error);
      return res.status(500).json({ error: 'Sözcük önerisi kaydedilemedi.' });
    }
  });

  app.post('/api/submissions/gallery', requireSession, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const docId = sanitizeId(body.id, 'gal');
      const approvalStatus = req.isAdminUser ? 'approved' : 'pending';
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const key = memoryStore.collectionKey('galleryPhotos', docId);
        const existing = memoryStore.collectionItems.get(key);
        const now = new Date();
        memoryStore.collectionItems.set(key, {
          collection: 'galleryPhotos',
          docId,
          ownerAuthKey: existing?.ownerAuthKey ?? req.memberAuth?.authKey ?? null,
          approvalStatus,
          isPublic: approvalStatus === 'approved',
          data: { ...body, id: docId, approvalStatus },
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
        return res.json({ ok: true });
      }
      await db
        .insert(collectionItems)
        .values({
          collection: 'galleryPhotos',
          docId,
          ownerAuthKey: req.memberAuth?.authKey || null,
          approvalStatus,
          isPublic: approvalStatus === 'approved',
          data: { ...body, id: docId, approvalStatus },
        })
        .onConflictDoUpdate({
          target: [collectionItems.collection, collectionItems.docId],
          set: {
            approvalStatus,
            isPublic: approvalStatus === 'approved',
            data: { ...body, id: docId, approvalStatus },
            updatedAt: new Date(),
          },
        });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Create gallery submission failed:', error);
      return res.status(500).json({ error: 'Fotoğraf kaydedilemedi.' });
    }
  });

  app.post('/api/submissions/:col', requireSession, async (req: AuthRequest, res) => {
    try {
      const col = req.params.col;
      if (!SUBMISSION_COLLECTIONS.has(col)) {
        return res.status(400).json({ error: 'Geçersiz koleksiyon.' });
      }
      const body = req.body || {};
      const docId = sanitizeId(body.id, col);
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const key = memoryStore.collectionKey(col, docId);
        const existing = memoryStore.collectionItems.get(key);
        const now = new Date();
        memoryStore.collectionItems.set(key, {
          collection: col,
          docId,
          ownerAuthKey: existing?.ownerAuthKey ?? req.memberAuth?.authKey ?? null,
          approvalStatus: existing?.approvalStatus ?? null,
          isPublic: false,
          data: { ...body, id: docId },
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
        return res.json({ ok: true });
      }
      await db
        .insert(collectionItems)
        .values({
          collection: col,
          docId,
          ownerAuthKey: req.memberAuth?.authKey || null,
          isPublic: false,
          data: { ...body, id: docId },
        })
        .onConflictDoUpdate({
          target: [collectionItems.collection, collectionItems.docId],
          set: {
            data: { ...body, id: docId },
            updatedAt: new Date(),
          },
        });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Save submission failed:', error);
      return res.status(500).json({ error: 'Başvuru kaydedilemedi.' });
    }
  });

  app.post('/api/surveys/:id/vote', requireSession, async (req: AuthRequest, res) => {
    try {
      const surveyId = sanitizeId(req.params.id, 'survey');
      const optionId = typeof req.body?.optionId === 'string' ? req.body.optionId.trim() : '';
      if (!optionId) {
        return res.status(400).json({ error: 'Lütfen bir anket seçeneği seçin.' });
      }
      const voterKey =
        req.memberAuth?.authKey ||
        req.memberAuth?.memberId ||
        req.user?.uid ||
        'anonymous';

      const applyVoteToData = (
        raw: Record<string, unknown>
      ):
        | { error: string; status: 400 | 404 | 409 }
        | { updatedData: Record<string, unknown>; changed: boolean; unchanged?: boolean } => {
        if (raw.status === 'closed') {
          return { error: 'Bu anket oylamaya kapatılmıştır.', status: 400 };
        }
        const existingVoterKeys = Array.isArray(raw.voterKeys) ? raw.voterKeys.map(String) : [];
        const prevChoices =
          raw.voterChoices && typeof raw.voterChoices === 'object'
            ? { ...(raw.voterChoices as Record<string, string>) }
            : {};
        const options = Array.isArray(raw.options)
          ? (raw.options as Array<{ id: string; text: string; votes?: number }>)
          : [];
        if (!options.some((opt) => opt.id === optionId)) {
          return { error: 'Seçilen seçenek ankette bulunamadı.', status: 404 as const };
        }

        const prevOptionId = prevChoices[voterKey];
        if (prevOptionId && prevOptionId === optionId) {
          return {
            updatedData: { ...raw, id: surveyId },
            changed: false,
            unchanged: true,
          };
        }

        const isSwitch = Boolean(prevOptionId && prevOptionId !== optionId);
        const nextOptions = options.map((opt) => {
          const currentVotes = Number(opt.votes) || 0;
          if (opt.id === optionId) {
            return { ...opt, votes: currentVotes + 1 };
          }
          if (isSwitch && opt.id === prevOptionId) {
            return { ...opt, votes: Math.max(0, currentVotes - 1) };
          }
          return { ...opt, votes: currentVotes };
        });

        const nextVoterKeys = existingVoterKeys.includes(voterKey)
          ? existingVoterKeys
          : [...existingVoterKeys, voterKey];

        const updatedData: Record<string, unknown> = {
          ...raw,
          id: surveyId,
          options: nextOptions,
          voterKeys: nextVoterKeys,
          voterChoices: { ...prevChoices, [voterKey]: optionId },
        };
        return { updatedData, changed: isSwitch };
      };

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const key = memoryStore.collectionKey('surveys', surveyId);
        const existing = memoryStore.collectionItems.get(key);
        if (!existing) {
          return res.status(404).json({ error: 'Anket bulunamadı.' });
        }
        const result = applyVoteToData(existing.data);
        if ('error' in result) {
          return res.status(result.status).json({ error: result.error });
        }
        if (result.unchanged) {
          return res.json({
            ok: true,
            survey: result.updatedData,
            changed: false,
            unchanged: true,
          });
        }
        existing.data = result.updatedData;
        existing.updatedAt = new Date();
        return res.json({ ok: true, survey: result.updatedData, changed: result.changed });
      }

      const [existing] = await db
        .select()
        .from(collectionItems)
        .where(and(eq(collectionItems.collection, 'surveys'), eq(collectionItems.docId, surveyId)));
      if (!existing) {
        return res.status(404).json({ error: 'Anket bulunamadı.' });
      }
      const result = applyVoteToData(existing.data);
      if ('error' in result) {
        return res.status(result.status).json({ error: result.error });
      }
      if (result.unchanged) {
        return res.json({
          ok: true,
          survey: result.updatedData,
          changed: false,
          unchanged: true,
        });
      }
      await db
        .update(collectionItems)
        .set({ data: result.updatedData, updatedAt: new Date() })
        .where(eq(collectionItems.id, existing.id));
      return res.json({ ok: true, survey: result.updatedData, changed: result.changed });
    } catch (error) {
      console.error('Survey vote failed:', error);
      return res.status(500).json({ error: 'Oy kaydedilemedi.' });
    }
  });

  // Admin endpoints
  app.get('/api/admin/bootstrap', requireAdmin, async (_req: AuthRequest, res) => {
    try {
      await ensureSeededDatabase();
      await ensureDailyNotificationsForToday();
      await ensureDueScheduledNotificationsPublished();

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const memberRows = Array.from(memoryStore.members.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
        const annRows = Array.from(memoryStore.announcements.values()).sort(
          (a, b) => (Number(b.createdTimestamp) || 0) - (Number(a.createdTimestamp) || 0)
        );
        const postRows = Array.from(memoryStore.posts.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
        const prodRows = sortProductsForDisplay(Array.from(memoryStore.products.values()));
        const orderRows = Array.from(memoryStore.orders.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
        const lugatRows = Array.from(memoryStore.lugatEntries.values()).sort(
          (a, b) => a.sortOrder - b.sortOrder
        );
        const notifRows = Array.from(memoryStore.notifications.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
        const collRows = Array.from(memoryStore.collectionItems.values());

        const groupedRows: Record<string, typeof collRows> = {};
        const settings: Record<string, Record<string, unknown>> = {};
        for (const item of collRows) {
          if (item.collection === 'appSettings') {
            if (item.docId !== 'seedState') {
              settings[item.docId] = item.data;
            }
            continue;
          }
          if (!groupedRows[item.collection]) groupedRows[item.collection] = [];
          groupedRows[item.collection].push(item);
        }

        const grouped: Record<string, Record<string, unknown>[]> = {};
        for (const [colName, items] of Object.entries(groupedRows)) {
          grouped[colName] = sortCollectionGroup(colName, items);
        }

        return res.json({
          members: memberRows.map((m) => serializeMemberSafe(m as typeof members.$inferSelect)),
          announcements: annRows.map((a) =>
            serializeAnnouncement(a as typeof announcements.$inferSelect)
          ),
          posts: postRows.map((p) => serializePost(p as typeof posts.$inferSelect)),
          products: prodRows.map((p) => serializeProduct(p as typeof products.$inferSelect)),
          orders: orderRows.map((o) => serializeOrder(o as typeof orders.$inferSelect)),
          lugatEntries: sortLugatEntries(lugatRows as Array<typeof lugatEntries.$inferSelect>),
          notifications: notifRows.map((n) =>
            serializeNotification(n as typeof notifications.$inferSelect)
          ),
          promoSlides: grouped.promoSlides || [],
          adBanners: grouped.adBanners || [],
          busSchedules: grouped.busSchedules || [],
          dolmusStops: grouped.dolmusStops || [],
          boardMembers: grouped.boardMembers || [],
          importantPhones: grouped.importantPhones || [],
          cultureStories: grouped.cultureStories || [],
          galleryPhotos: grouped.galleryPhotos || [],
          eventApplications: grouped.eventApplications || [],
          jobApplications: grouped.jobApplications || [],
          contactMessages: grouped.contactMessages || [],
          aidRequests: grouped.aidRequests || [],
          volunteers: grouped.volunteers || [],
          reports: grouped.reports || [],
          scheduledNotifications: grouped.scheduledNotifications || [],
          officialInstitutions: grouped.officialInstitutions || [],
          surveys: grouped.surveys || [],
          villageIssues: grouped.villageIssues || [],
          settings,
        });
      }

      const [
        memberRows,
        annRows,
        postRows,
        prodRows,
        orderRows,
        lugatRows,
        notifRows,
        collRows,
      ] = await Promise.all([
        db.select().from(members).orderBy(desc(members.createdAt)),
        db.select().from(announcements).orderBy(desc(announcements.createdTimestamp)),
        db.select().from(posts).orderBy(desc(posts.createdAt)),
        db.select().from(products).orderBy(asc(products.id)),
        db.select().from(orders).orderBy(desc(orders.createdAt)),
        db.select().from(lugatEntries).orderBy(asc(lugatEntries.sortOrder)),
        db.select().from(notifications).orderBy(desc(notifications.createdAt)),
        db.select().from(collectionItems).orderBy(asc(collectionItems.id)),
      ]);

      const groupedRows: Record<string, typeof collRows> = {};
      const settings: Record<string, Record<string, unknown>> = {};

      for (const item of collRows) {
        if (item.collection === 'appSettings') {
          if (item.docId !== 'seedState') {
            settings[item.docId] = item.data;
          }
          continue;
        }
        if (!groupedRows[item.collection]) groupedRows[item.collection] = [];
        groupedRows[item.collection].push(item);
      }

      const grouped: Record<string, Record<string, unknown>[]> = {};
      for (const [colName, items] of Object.entries(groupedRows)) {
        grouped[colName] = sortCollectionGroup(colName, items);
      }

      return res.json({
        members: memberRows.map(serializeMemberSafe),
        announcements: annRows.map(serializeAnnouncement),
        posts: postRows.map(serializePost),
        products: sortProductsForDisplay(prodRows).map(serializeProduct),
        orders: orderRows.map(serializeOrder),
        lugatEntries: sortLugatEntries(lugatRows),
        notifications: notifRows.map(serializeNotification),
        promoSlides: grouped.promoSlides || [],
        adBanners: grouped.adBanners || [],
        busSchedules: grouped.busSchedules || [],
        dolmusStops: grouped.dolmusStops || [],
        boardMembers: grouped.boardMembers || [],
        importantPhones: grouped.importantPhones || [],
        cultureStories: grouped.cultureStories || [],
        galleryPhotos: grouped.galleryPhotos || [],
        eventApplications: grouped.eventApplications || [],
        jobApplications: grouped.jobApplications || [],
        contactMessages: grouped.contactMessages || [],
        aidRequests: grouped.aidRequests || [],
        volunteers: grouped.volunteers || [],
        reports: grouped.reports || [],
        scheduledNotifications: grouped.scheduledNotifications || [],
        officialInstitutions: grouped.officialInstitutions || [],
        surveys: grouped.surveys || [],
        villageIssues: grouped.villageIssues || [],
        settings,
      });
    } catch (error) {
      console.error('Admin bootstrap failed:', error);
      return res.status(500).json({ error: 'Yönetici verileri yüklenemedi.' });
    }
  });

  app.put('/api/admin/members/:id/status', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'mem');
      const status = String(req.body?.status || 'Onay Bekliyor');
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const mem = memoryStore.members.get(id);
        if (mem) {
          mem.status = status;
          mem.updatedAt = new Date();
        }
        return res.json({ ok: true });
      }
      await db
        .update(members)
        .set({ status, updatedAt: new Date() })
        .where(eq(members.id, id));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Update member status failed:', error);
      return res.status(500).json({ error: 'Üye durumu güncellenemedi.' });
    }
  });

  app.put('/api/admin/announcements/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'ann');
      const body = req.body || {};
      const category = String(body.category || 'etkinlik');
      const dateLabel = String(body.dateLabel || '');
      const approvalStatus = String(body.approvalStatus || 'approved');
      const published = Boolean(body.published);

      if (category === 'dugun' && approvalStatus === 'approved' && published) {
        if (!parseWeddingDateKey(dateLabel)) {
          return res.status(400).json({ error: 'Lütfen geçerli bir düğün tarihi girin.' });
        }
        const conflict = await findWeddingConflictOnServer(dateLabel, id);
        if (conflict) {
          return res.status(409).json({
            error: `${dateLabel} tarihinde zaten onaylı başka bir düğün (${conflict.title}) bulunuyor. Aynı güne ikinci düğün onaylanamaz.`,
          });
        }
      }

      const willBecomePublished = published && approvalStatus === 'approved';

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existing = memoryStore.announcements.get(id);
        const wasPublished = Boolean(existing?.published && existing?.approvalStatus === 'approved');
        const requestedTs = Number(body.createdTimestamp) || 0;
        const shouldBump =
          willBecomePublished && (!existing || !wasPublished || requestedTs > (existing.createdTimestamp || 0));
        const resolvedTimestamp = shouldBump
          ? await getNextMonotonicAnnouncementTimestamp(requestedTs)
          : requestedTs || existing?.createdTimestamp || Date.now();
        const saved = {
          id,
          category,
          title: String(body.title || ''),
          summary: String(body.summary || ''),
          description: String(body.description || ''),
          dateLabel,
          timeLabel: body.timeLabel ? String(body.timeLabel) : null,
          location: String(body.location || ''),
          approvalStatus,
          published,
          submittedBy: body.submittedBy ? String(body.submittedBy) : null,
          createdAtLabel: shouldBump ? 'Şimdi' : String(body.createdAt || existing?.createdAtLabel || 'Şimdi'),
          createdTimestamp: resolvedTimestamp,
          data: { ...body, id, approvalStatus, published, createdTimestamp: resolvedTimestamp },
          updatedAt: new Date(),
        };
        memoryStore.announcements.set(id, saved);
        return res.json({
          ok: true,
          announcement: serializeAnnouncement(saved as typeof announcements.$inferSelect),
        });
      }

      const [existing] = await db
        .select()
        .from(announcements)
        .where(eq(announcements.id, id));
      const wasPublished = Boolean(existing?.published && existing?.approvalStatus === 'approved');
      const requestedTs = Number(body.createdTimestamp) || 0;
      const shouldBump =
        willBecomePublished && (!existing || !wasPublished || requestedTs > (existing.createdTimestamp || 0));
      const resolvedTimestamp = shouldBump
        ? await getNextMonotonicAnnouncementTimestamp(requestedTs)
        : requestedTs || existing?.createdTimestamp || Date.now();
      const resolvedCreatedAtLabel = shouldBump
        ? 'Şimdi'
        : String(body.createdAt || existing?.createdAtLabel || 'Şimdi');

      const [saved] = await db
        .insert(announcements)
        .values({
          id,
          category,
          title: String(body.title || ''),
          summary: String(body.summary || ''),
          description: String(body.description || ''),
          dateLabel,
          timeLabel: body.timeLabel ? String(body.timeLabel) : null,
          location: String(body.location || ''),
          approvalStatus,
          published,
          submittedBy: body.submittedBy ? String(body.submittedBy) : null,
          createdAtLabel: resolvedCreatedAtLabel,
          createdTimestamp: resolvedTimestamp,
          data: { ...body, id, approvalStatus, published, createdTimestamp: resolvedTimestamp },
        })
        .onConflictDoUpdate({
          target: announcements.id,
          set: {
            category,
            title: String(body.title || ''),
            summary: String(body.summary || ''),
            description: String(body.description || ''),
            dateLabel,
            timeLabel: body.timeLabel ? String(body.timeLabel) : null,
            location: String(body.location || ''),
            approvalStatus,
            published,
            submittedBy: body.submittedBy ? String(body.submittedBy) : null,
            createdAtLabel: resolvedCreatedAtLabel,
            createdTimestamp: resolvedTimestamp,
            data: { ...body, id, approvalStatus, published, createdTimestamp: resolvedTimestamp },
            updatedAt: new Date(),
          },
        })
        .returning();
      return res.json({ ok: true, announcement: serializeAnnouncement(saved) });
    } catch (error) {
      console.error('Save announcement failed:', error);
      return res.status(500).json({ error: 'Duyuru kaydedilemedi.' });
    }
  });

  app.delete('/api/admin/announcements/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'ann');
      if (!isSqlConfigured) {
        memoryStore.announcements.delete(id);
        return res.json({ ok: true });
      }
      await db.delete(announcements).where(eq(announcements.id, id));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Delete announcement failed:', error);
      return res.status(500).json({ error: 'Duyuru silinemedi.' });
    }
  });

  app.put('/api/admin/posts/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'post');
      const body = req.body || {};
      const nextStatus = String(body.approvalStatus || 'approved');
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existing = memoryStore.posts.get(id);
        const transitioningToApproved =
          nextStatus === 'approved' && (!existing || existing.approvalStatus !== 'approved');
        const saved = {
          id,
          authorName: String(body.authorName || existing?.authorName || 'Üye'),
          authorLocation: String(body.authorLocation || existing?.authorLocation || 'Şıhlı'),
          authorAvatar:
            body.authorAvatar !== undefined
              ? body.authorAvatar
                ? String(body.authorAvatar)
                : null
              : existing?.authorAvatar ?? null,
          content: String(body.content || ''),
          image:
            body.image !== undefined
              ? body.image
                ? String(body.image)
                : null
              : existing?.image ?? null,
          createdAtLabel: transitioningToApproved
            ? 'Şimdi'
            : String(body.createdAt || existing?.createdAtLabel || 'Şimdi'),
          likes: Number(body.likes) || 0,
          comments: Array.isArray(body.comments) ? body.comments : [],
          approvalStatus: nextStatus,
          createdAt: transitioningToApproved ? new Date() : existing?.createdAt ?? new Date(),
        };
        memoryStore.posts.set(id, saved);
        return res.json({ ok: true, post: serializePost(saved as typeof posts.$inferSelect) });
      }
      const [existing] = await db.select().from(posts).where(eq(posts.id, id));
      const transitioningToApproved =
        nextStatus === 'approved' && (!existing || existing.approvalStatus !== 'approved');
      const resolvedLabel = transitioningToApproved
        ? 'Şimdi'
        : String(body.createdAt || existing?.createdAtLabel || 'Şimdi');
      const resolvedAuthorAvatar =
        body.authorAvatar !== undefined
          ? body.authorAvatar
            ? String(body.authorAvatar)
            : null
          : existing?.authorAvatar ?? null;
      const resolvedImage =
        body.image !== undefined ? (body.image ? String(body.image) : null) : existing?.image ?? null;

      const [saved] = await db
        .insert(posts)
        .values({
          id,
          authorName: String(body.authorName || 'Üye'),
          authorLocation: String(body.authorLocation || 'Şıhlı'),
          authorAvatar: resolvedAuthorAvatar,
          content: String(body.content || ''),
          image: resolvedImage,
          createdAtLabel: resolvedLabel,
          likes: Number(body.likes) || 0,
          comments: Array.isArray(body.comments) ? body.comments : [],
          approvalStatus: nextStatus,
        })
        .onConflictDoUpdate({
          target: posts.id,
          set: {
            authorName: String(body.authorName || existing?.authorName || 'Üye'),
            authorLocation: String(body.authorLocation || existing?.authorLocation || 'Şıhlı'),
            authorAvatar: resolvedAuthorAvatar,
            content: String(body.content || ''),
            image: resolvedImage,
            likes: Number(body.likes) || 0,
            comments: Array.isArray(body.comments) ? body.comments : [],
            approvalStatus: nextStatus,
            ...(transitioningToApproved
              ? { createdAt: new Date(), createdAtLabel: 'Şimdi' }
              : {}),
          },
        })
        .returning();
      return res.json({ ok: true, post: serializePost(saved) });
    } catch (error) {
      console.error('Update post failed:', error);
      return res.status(500).json({ error: 'Paylaşım güncellenemedi.' });
    }
  });

  app.delete('/api/admin/posts/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'post');
      if (!isSqlConfigured) {
        memoryStore.posts.delete(id);
        return res.json({ ok: true });
      }
      await db.delete(posts).where(eq(posts.id, id));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Delete post failed:', error);
      return res.status(500).json({ error: 'Paylaşım silinemedi.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'prod');
      const body = req.body || {};
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existing = memoryStore.products.get(id);
        memoryStore.products.set(id, {
          id,
          name: String(body.name || ''),
          category: String(body.category || ''),
          price: Number(body.price) || 0,
          description: String(body.description || ''),
          image: body.image ? String(body.image) : null,
          accentTone: String(body.accentTone || 'bg-[#F0EFEA]'),
          inStock: body.inStock !== false,
          sizes: Array.isArray(body.sizes) ? body.sizes.map(String) : null,
          isPublic: true,
          createdAt: existing?.createdAt ?? new Date(),
        });
        return res.json({ ok: true });
      }
      await db
        .insert(products)
        .values({
          id,
          name: String(body.name || ''),
          category: String(body.category || ''),
          price: Number(body.price) || 0,
          description: String(body.description || ''),
          image: body.image ? String(body.image) : null,
          accentTone: String(body.accentTone || 'bg-[#F0EFEA]'),
          inStock: body.inStock !== false,
          sizes: Array.isArray(body.sizes) ? body.sizes.map(String) : null,
          isPublic: true,
        })
        .onConflictDoUpdate({
          target: products.id,
          set: {
            name: String(body.name || ''),
            category: String(body.category || ''),
            price: Number(body.price) || 0,
            description: String(body.description || ''),
            image: body.image ? String(body.image) : null,
            accentTone: String(body.accentTone || 'bg-[#F0EFEA]'),
            inStock: body.inStock !== false,
            sizes: Array.isArray(body.sizes) ? body.sizes.map(String) : null,
            isPublic: true,
          },
        });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Save product failed:', error);
      return res.status(500).json({ error: 'Ürün kaydedilemedi.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'prod');
      if (!isSqlConfigured) {
        memoryStore.products.delete(id);
        return res.json({ ok: true });
      }
      await db.delete(products).where(eq(products.id, id));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Delete product failed:', error);
      return res.status(500).json({ error: 'Ürün silinemedi.' });
    }
  });

  app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'ORD');
      const body = req.body || {};
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const ord = memoryStore.orders.get(id);
        if (ord) {
          ord.paymentVerified = Boolean(body.paymentVerified);
          ord.status = String(body.status || 'Onaylandı & Hazırlanıyor');
        }
        return res.json({ ok: true });
      }
      await db
        .update(orders)
        .set({
          paymentVerified: Boolean(body.paymentVerified),
          status: String(body.status || 'Onaylandı & Hazırlanıyor'),
        })
        .where(eq(orders.id, id));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Update order failed:', error);
      return res.status(500).json({ error: 'Sipariş güncellenemedi.' });
    }
  });

  app.put('/api/admin/lugat/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'lug');
      const body = req.body || {};
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const existing = memoryStore.lugatEntries.get(id);
        memoryStore.lugatEntries.set(id, {
          id,
          sortOrder: existing?.sortOrder ?? 1000,
          word: String(body.word || ''),
          meaning: String(body.meaning || ''),
          example: String(body.example || ''),
          contributor: body.contributor ? String(body.contributor) : 'Yönetici',
          approvalStatus: String(body.approvalStatus || 'approved'),
          createdAt: existing?.createdAt ?? new Date(),
        });
        return res.json({ ok: true });
      }
      await db
        .insert(lugatEntries)
        .values({
          id,
          sortOrder: 1000,
          word: String(body.word || ''),
          meaning: String(body.meaning || ''),
          example: String(body.example || ''),
          contributor: body.contributor ? String(body.contributor) : 'Yönetici',
          approvalStatus: String(body.approvalStatus || 'approved'),
        })
        .onConflictDoUpdate({
          target: lugatEntries.id,
          set: {
            word: String(body.word || ''),
            meaning: String(body.meaning || ''),
            example: String(body.example || ''),
            contributor: body.contributor ? String(body.contributor) : 'Yönetici',
            approvalStatus: String(body.approvalStatus || 'approved'),
          },
        });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Save lugat entry failed:', error);
      return res.status(500).json({ error: 'Sözcük kaydedilemedi.' });
    }
  });

  app.delete('/api/admin/lugat/:id', requireAdmin, async (req, res) => {
    try {
      const id = sanitizeId(req.params.id, 'lug');
      if (!isSqlConfigured) {
        memoryStore.lugatEntries.delete(id);
        return res.json({ ok: true });
      }
      await db.delete(lugatEntries).where(eq(lugatEntries.id, id));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Delete lugat entry failed:', error);
      return res.status(500).json({ error: 'Sözcük silinemedi.' });
    }
  });

  app.post('/api/admin/notifications', requireAdmin, async (req, res) => {
    try {
      const body = req.body || {};
      const id = sanitizeId(body.id, 'not');
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        if (!memoryStore.notifications.has(id)) {
          memoryStore.notifications.set(id, {
            id,
            title: String(body.title || ''),
            detail: String(body.detail || ''),
            timeLabel: String(body.timeLabel || 'Şimdi'),
            read: Boolean(body.read),
            targetTab: String(body.targetTab || 'home'),
            recipientMemberId: body.recipientMemberId ? String(body.recipientMemberId) : null,
            recipientPhone: body.recipientPhone ? String(body.recipientPhone) : null,
            isBroadcast: Boolean(body.isBroadcast),
            createdAt: new Date(),
          });
        }
        return res.json({ ok: true });
      }
      await db
        .insert(notifications)
        .values({
          id,
          title: String(body.title || ''),
          detail: String(body.detail || ''),
          timeLabel: String(body.timeLabel || 'Şimdi'),
          read: Boolean(body.read),
          targetTab: String(body.targetTab || 'home'),
          recipientMemberId: body.recipientMemberId ? String(body.recipientMemberId) : null,
          recipientPhone: body.recipientPhone ? String(body.recipientPhone) : null,
          isBroadcast: Boolean(body.isBroadcast),
        })
        .onConflictDoNothing();
      return res.json({ ok: true });
    } catch (error) {
      console.error('Save notification failed:', error);
      return res.status(500).json({ error: 'Bildirim kaydedilemedi.' });
    }
  });

  app.put('/api/admin/collection/:col/:docId', requireAdmin, async (req, res) => {
    try {
      const col = req.params.col;
      if (!ADMIN_COLLECTIONS.has(col)) {
        return res.status(400).json({ error: 'Geçersiz koleksiyon.' });
      }
      const docId = sanitizeId(req.params.docId, col);
      const body = req.body || {};
      const isPublic = PUBLIC_COLLECTIONS.has(col);
      const approvalStatus =
        typeof body.approvalStatus === 'string' ? body.approvalStatus : null;

      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const key = memoryStore.collectionKey(col, docId);
        const existing = memoryStore.collectionItems.get(key);
        const now = new Date();
        memoryStore.collectionItems.set(key, {
          collection: col,
          docId,
          ownerAuthKey: existing?.ownerAuthKey ?? null,
          approvalStatus,
          isPublic,
          data: { ...body, id: docId },
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
        return res.json({ ok: true });
      }

      await db
        .insert(collectionItems)
        .values({
          collection: col,
          docId,
          approvalStatus,
          isPublic,
          data: { ...body, id: docId },
        })
        .onConflictDoUpdate({
          target: [collectionItems.collection, collectionItems.docId],
          set: {
            approvalStatus,
            isPublic,
            data: { ...body, id: docId },
            updatedAt: new Date(),
          },
        });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Save collection doc failed:', error);
      return res.status(500).json({ error: 'Kayıt güncellenemedi.' });
    }
  });

  app.delete('/api/admin/collection/:col/:docId', requireAdmin, async (req, res) => {
    try {
      const col = req.params.col;
      if (!ADMIN_COLLECTIONS.has(col)) {
        return res.status(400).json({ error: 'Geçersiz koleksiyon.' });
      }
      const docId = sanitizeId(req.params.docId, col);
      if (!isSqlConfigured) {
        memoryStore.collectionItems.delete(memoryStore.collectionKey(col, docId));
        return res.json({ ok: true });
      }
      await db
        .delete(collectionItems)
        .where(and(eq(collectionItems.collection, col), eq(collectionItems.docId, docId)));
      return res.json({ ok: true });
    } catch (error) {
      console.error('Delete collection doc failed:', error);
      return res.status(500).json({ error: 'Kayıt silinemedi.' });
    }
  });

  app.put('/api/admin/settings/:settingId', requireAdmin, async (req, res) => {
    try {
      const settingId = sanitizeId(req.params.settingId, 'setting');
      const body = req.body || {};
      if (!isSqlConfigured) {
        memoryStore.ensureSeeded();
        const key = memoryStore.collectionKey('appSettings', settingId);
        const existing = memoryStore.collectionItems.get(key);
        const now = new Date();
        memoryStore.collectionItems.set(key, {
          collection: 'appSettings',
          docId: settingId,
          ownerAuthKey: null,
          approvalStatus: null,
          isPublic: true,
          data: body,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
        if (settingId === 'dailyNotificationConfig' || settingId === 'notificationPool') {
          await ensureDailyNotificationsForToday();
        }
        return res.json({ ok: true });
      }
      await db
        .insert(collectionItems)
        .values({
          collection: 'appSettings',
          docId: settingId,
          isPublic: true,
          data: body,
        })
        .onConflictDoUpdate({
          target: [collectionItems.collection, collectionItems.docId],
          set: {
            isPublic: true,
            data: body,
            updatedAt: new Date(),
          },
        });
      if (settingId === 'dailyNotificationConfig' || settingId === 'notificationPool') {
        await ensureDailyNotificationsForToday();
      }
      return res.json({ ok: true });
    } catch (error) {
      console.error('Update app setting failed:', error);
      return res.status(500).json({ error: 'Ayar kaydedilemedi.' });
    }
  });

  const rootDir = path.dirname(fileURLToPath(import.meta.url));
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(rootDir, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
    setInterval(() => {
      ensureSeededDatabase()
        .then(() => ensureDailyNotificationsForToday())
        .then(() => ensureDueScheduledNotificationsPublished())
        .catch(() => undefined);
    }, 60 * 1000);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
