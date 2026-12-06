import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { NavTab, ScheduledNotificationRecord, ServicePanelTab } from '../types/sihli';
import type { DailyNotificationSpec } from './dailyNotifications';

export type PhoneNotificationPermission = 'granted' | 'denied' | 'default' | 'unsupported';

const VALID_NAV_TABS = new Set<NavTab>([
  'home',
  'reservations',
  'store',
  'announcements',
  'services',
  'profile',
  'dashboard',
]);

const VALID_SERVICE_TABS = new Set<ServicePanelTab>([
  'reservations',
  'job-applications',
  'contact',
  'volunteer',
  'aid',
  'about',
  'prayer',
  'transport',
  'sponsors',
  'gallery',
  'dictionary',
  'community',
  'daily',
  'culture',
  'officials',
  'surveys',
  'village-issues',
]);

let latestNavigateHandler: ((tab: NavTab, serviceTab?: ServicePanelTab) => void) | null = null;
let pendingDeepLink: { tab: NavTab; serviceTab?: ServicePanelTab } | null = null;
let nativeListenersRegistered = false;
let swListenerRegistered = false;

function normalizeNavTab(raw: unknown): NavTab {
  if (typeof raw === 'string' && VALID_NAV_TABS.has(raw as NavTab)) {
    return raw as NavTab;
  }
  return 'home';
}

function normalizeServiceTab(raw: unknown): ServicePanelTab | undefined {
  if (typeof raw === 'string' && VALID_SERVICE_TABS.has(raw as ServicePanelTab)) {
    return raw as ServicePanelTab;
  }
  return undefined;
}

function handleIncomingNavigation(rawTab: unknown, rawServiceTab?: unknown): void {
  const tab = normalizeNavTab(rawTab);
  const serviceTab = normalizeServiceTab(rawServiceTab);
  if (latestNavigateHandler) {
    latestNavigateHandler(tab, serviceTab);
  } else {
    pendingDeepLink = { tab, serviceTab };
  }
}

function hashIdToInt(rawId: string): number {
  let hash = 0;
  for (let i = 0; i < rawId.length; i++) {
    hash = (hash * 31 + rawId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2147483000 || Math.floor(Date.now() % 1000000);
}

export function getPhoneNotificationPermission(): PhoneNotificationPermission {
  if (typeof window === 'undefined') return 'unsupported';
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission as PhoneNotificationPermission;
}

export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: 'sihli-genel',
      name: 'Şıhlı Yardımlaşma ve Dayanışma Derneği Bildirimleri',
      description: 'Duyurular, taziye, etkinlik ve üye bildirimleri (kilit ekranı aktif)',
      importance: 4, // HIGH importance -> heads-up & lock screen
      visibility: 1, // PUBLIC visibility -> visible on lock screen
      vibration: true,
      lights: true,
      lightColor: '#981F35',
    });
  } catch {
    // Ignore when not supported
  }
}

export async function registerNotificationServiceWorker(
  onNavigateTab?: (tab: NavTab, serviceTab?: ServicePanelTab) => void
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined') return null;

  if (onNavigateTab) {
    latestNavigateHandler = onNavigateTab;
    if (pendingDeepLink) {
      const queued = pendingDeepLink;
      pendingDeepLink = null;
      onNavigateTab(queued.tab, queued.serviceTab);
    }
  }

  // Handle ?tab=...&serviceTab=... deep link when opened via PWA Service Worker notification click
  try {
    const url = new URL(window.location.href);
    const urlTab = url.searchParams.get('tab');
    const urlServiceTab = url.searchParams.get('serviceTab');
    if (urlTab && VALID_NAV_TABS.has(urlTab as NavTab)) {
      url.searchParams.delete('tab');
      url.searchParams.delete('serviceTab');
      const cleaned = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, '', cleaned || '/');
      handleIncomingNavigation(urlTab, urlServiceTab);
    }
  } catch {
    // Ignore URL parsing errors
  }

  if (Capacitor.isNativePlatform()) {
    await ensureAndroidNotificationChannel();

    if (!nativeListenersRegistered) {
      nativeListenersRegistered = true;
      try {
        await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
          const targetTab = event.notification.extra?.targetTab;
          const targetServiceTab = event.notification.extra?.targetServiceTab;
          handleIncomingNavigation(targetTab, targetServiceTab);
        });
      } catch {
        nativeListenersRegistered = false;
      }
    }
    return null;
  }

  if (!('serviceWorker' in navigator)) return null;

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });
    registration.update().catch(() => undefined);

    if (!swListenerRegistered) {
      swListenerRegistered = true;
      navigator.serviceWorker.addEventListener('message', (event) => {
        const data = event.data as
          | { type?: string; targetTab?: NavTab; targetServiceTab?: ServicePanelTab }
          | undefined;
        if (data?.type === 'NAVIGATE_TAB' && data.targetTab) {
          handleIncomingNavigation(data.targetTab, data.targetServiceTab);
        }
      });
    }

    const regWithSync = registration as ServiceWorkerRegistration & {
      periodicSync?: { register?: (tag: string, opts: { minInterval: number }) => Promise<void> };
    };
    regWithSync.periodicSync
      ?.register?.('sihli-scheduled-notifications', { minInterval: 15 * 60 * 1000 })
      .catch(() => undefined);

    return registration;
  } catch {
    return null;
  }
}

export async function requestPhoneNotificationPermission(): Promise<PhoneNotificationPermission> {
  if (typeof window === 'undefined') return 'unsupported';

  if (Capacitor.isNativePlatform()) {
    await ensureAndroidNotificationChannel();
    try {
      const current = await LocalNotifications.checkPermissions();
      const res =
        current.display === 'granted'
          ? current
          : await LocalNotifications.requestPermissions();

      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
    } catch {
      // Ignore native permission errors
    }
    return 'default';
  }

  if (!('Notification' in window)) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result as PhoneNotificationPermission;
  } catch {
    return getPhoneNotificationPermission();
  }
}

export async function dispatchPhoneNotification(payload: {
  id: string;
  title: string;
  body: string;
  targetTab?: NavTab;
  targetServiceTab?: ServicePanelTab;
}): Promise<void> {
  if (typeof window === 'undefined') return;

  const targetTab = normalizeNavTab(payload.targetTab || 'home');
  const targetServiceTab = normalizeServiceTab(payload.targetServiceTab);

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannel();
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const asked = await LocalNotifications.requestPermissions();
        if (asked.display !== 'granted') return;
      }

      // Omit `schedule` for immediate notifications so Android delivers instantly via NotificationManagerCompat
      await LocalNotifications.schedule({
        notifications: [
          {
            id: hashIdToInt(payload.id),
            title: payload.title,
            body: payload.body,
            largeBody: payload.body,
            channelId: 'sihli-genel',
            smallIcon: 'pwa_badge_96x96',
            iconColor: '#981F35',
            autoCancel: true,
            extra: { targetTab, targetServiceTab },
          },
        ],
      });
      return;
    } catch {
      // Fall back safely if plugin unavailable
    }
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    const deepUrl = targetServiceTab
      ? `/?tab=${encodeURIComponent(targetTab)}&serviceTab=${encodeURIComponent(targetServiceTab)}`
      : `/?tab=${encodeURIComponent(targetTab)}`;
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification(payload.title, {
            body: payload.body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-badge-96x96.png',
            tag: payload.id,
            data: { targetTab, targetServiceTab, url: deepUrl },
          });
          return;
        }
      }
      const n = new Notification(payload.title, {
        body: payload.body,
        icon: '/pwa-192x192.png',
        tag: payload.id,
      });
      n.onclick = () => {
        window.focus();
        handleIncomingNavigation(targetTab, targetServiceTab);
        n.close();
      };
    } catch {
      // Ignore browser notification exceptions in restricted iframes
    }
  }
}

export async function syncScheduledNotificationsWithDevice(
  items: ScheduledNotificationRecord[]
): Promise<void> {
  if (typeof window === 'undefined') return;

  const pending = items.filter((item) => item.status === 'Bekliyor');

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannel();
      const now = Date.now();
      const futurePayloads = pending
        .filter((item) => {
          const ts = Date.parse(item.scheduledForIso);
          return Number.isFinite(ts) && ts > now;
        })
        .map((item) => ({
          id: hashIdToInt(item.id),
          title: item.title,
          body: item.detail,
          largeBody: item.detail,
          channelId: 'sihli-genel',
          smallIcon: 'pwa_badge_96x96',
          iconColor: '#981F35',
          autoCancel: true,
          schedule: { at: new Date(item.scheduledForIso), allowWhileIdle: true },
          extra: { targetTab: item.targetTab },
        }));

      if (futurePayloads.length > 0) {
        await LocalNotifications.schedule({ notifications: futurePayloads });
      }
    } catch {
      // Ignore outside native APK
    }
    return;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      const worker = reg?.active || reg?.waiting || reg?.installing;
      worker?.postMessage({
        type: 'SYNC_SCHEDULED',
        items: pending,
      });
    }
  } catch {
    // Ignore SW sync errors
  }
}

export async function syncDailyNotificationsWithDevice(
  items: DailyNotificationSpec[]
): Promise<void> {
  if (typeof window === 'undefined') return;

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannel();
      const pendingInfo = await LocalNotifications.getPending().catch(() => ({ notifications: [] }));
      const existingDailyIds = (pendingInfo.notifications || [])
        .filter((n) => n.extra && n.extra.isDailyAuto === true)
        .map((n) => ({ id: n.id }));

      if (existingDailyIds.length > 0) {
        await LocalNotifications.cancel({ notifications: existingDailyIds }).catch(() => undefined);
      }

      const now = Date.now();
      const futurePayloads = items
        .filter((item) => item.scheduledAtMs > now + 5000)
        .map((item) => ({
          id: hashIdToInt(item.id),
          title: item.title,
          body: item.detail,
          largeBody: item.detail,
          channelId: 'sihli-genel',
          smallIcon: 'pwa_badge_96x96',
          iconColor: '#981F35',
          autoCancel: true,
          schedule: { at: new Date(item.scheduledAtMs), allowWhileIdle: true },
          extra: {
            isDailyAuto: true,
            targetTab: item.targetTab,
            targetServiceTab: item.targetServiceTab,
          },
        }));

      if (futurePayloads.length > 0) {
        await LocalNotifications.schedule({ notifications: futurePayloads });
      }
    } catch {
      // Ignore outside native APK
    }
    return;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      const worker = reg?.active || reg?.waiting || reg?.installing;
      worker?.postMessage({
        type: 'SYNC_DAILY',
        items,
      });
    }
  } catch {
    // Ignore SW sync errors
  }
}

export async function cancelNativeScheduledNotification(id: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: hashIdToInt(id) }],
    });
  } catch {
    // Ignore outside native APK
  }
}

export async function syncWatchedPendingMemberWithSW(
  payload: {
    memberId: string;
    memberName: string;
    projectId: string;
    databaseId: string;
  } | null
): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return;
    const worker = reg.active || reg.waiting || reg.installing;
    if (payload) {
      worker?.postMessage({ type: 'WATCH_MEMBER_STATUS', payload });
      const regWithSync = reg as ServiceWorkerRegistration & {
        sync?: { register?: (tag: string) => Promise<void> };
        periodicSync?: { register?: (tag: string, opts: { minInterval: number }) => Promise<void> };
      };
      regWithSync.sync?.register?.('sihli-check-member-status').catch(() => undefined);
      regWithSync.periodicSync
        ?.register?.('sihli-check-member-status', { minInterval: 15 * 60 * 1000 })
        .catch(() => undefined);
    } else {
      worker?.postMessage({ type: 'CLEAR_WATCH_MEMBER' });
    }
  } catch {
    // Ignore SW communication errors
  }
}
