import { Capacitor } from '@capacitor/core';
import {
  browserPopupRedirectResolver,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  auth,
  computeAuthKey,
  computePasswordHash,
  computePhoneKey,
  db,
  googleProvider,
  normalizePhoneDigits,
  sanitizeFirestoreId,
  sha256Hex,
  stripUndefined,
} from '../firebase';
import {
  INITIAL_MEMBERS,
  MEMBER_AVATAR_IMAGE,
  resolveLocalAssetUrl,
} from '../data/sihliData';
import type {
  AboutConfig,
  AdBannerItem,
  AidRequestRecord,
  AnnouncementItem,
  AppNotification,
  BankTransferConfig,
  BoardMember,
  BusScheduleRow,
  CommunityPost,
  ContactMessageRecord,
  CultureStory,
  DailyNotificationConfig,
  DolmusStopRecord,
  EventApplication,
  GalleryPhoto,
  ImportantPhone,
  JobApplicationRecord,
  LugatEntry,
  MemberRecord,
  NotificationPoolItem,
  OfficialInstitutionRecord,
  OrderRecord,
  PromoSlide,
  ReportRecord,
  ScheduledNotificationRecord,
  SocialMediaConfig,
  StoreProduct,
  SurveyPollRecord,
  UserSession,
  VillageIssueRecord,
  VolunteerApplication,
  YouTubeConfig,
} from '../types/sihli';
import {
  buildDailyNotificationsForDay,
  getIstanbulDateParts,
  normalizeDailyNotificationConfig,
  normalizeNotificationPool,
} from '../utils/dailyNotifications';
import {
  apiRequest,
  getActiveAuthToken,
  isUnreachableApiResult,
  setApiSessionToken,
  WEB_APP_ORIGIN,
} from './sihliApi';

export const ADMIN_BOOTSTRAP_EMAIL = 'serafettindogan001@gmail.com';
export const ADMIN_BOOTSTRAP_EMAILS = [
  'serafettindogan001@gmail.com',
  'serafettindoantoplanti@gmail.com',
  'gaunmt21@gmail.com',
];
export const LEGACY_ADMIN_EMAIL = 'yonetici@sihli.org';
export const WEB_ADMIN_DEV_URL = WEB_APP_ORIGIN;
const VALID_ADMIN_PASS_DIGESTS = new Set([
  '8faa021612f3e5697220b208409b87b91527c8fb55876877eacf11abd5c75da9',
  'a2f52ced4137fb89fd29ab18a8617336b31080705f88bf38b1f80d0239a0dcea',
]);

let memoryMemberAuthKey: string | null = (() => {
  try {
    return typeof window !== 'undefined'
      ? window.sessionStorage.getItem('sihli-member-authkey-v1')
      : null;
  } catch {
    return null;
  }
})();

function setCachedMemberAuthKey(authKey: string | null): void {
  memoryMemberAuthKey = authKey;
  try {
    if (typeof window !== 'undefined') {
      if (authKey) {
        window.sessionStorage.setItem('sihli-member-authkey-v1', authKey);
      } else {
        window.sessionStorage.removeItem('sihli-member-authkey-v1');
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export interface RemoteSaveResult {
  ok: boolean;
  status?: number;
  error?: string;
}

let activeMutations = 0;
let mutationEpoch = 0;
const immediateSyncListeners = new Set<() => void>();
let pendingSyncDebounceTimer: number | null = null;
const SYNC_CHANNEL_NAME = 'sihli-sync-v1';
const SYNC_STORAGE_KEY = 'sihli-sync-ping-v1';

export function triggerImmediatePublicSync(): void {
  if (activeMutations > 0) return;
  for (const listener of immediateSyncListeners) {
    try {
      listener();
    } catch {
      // Ignore listener failure
    }
  }
}

export function notifyPublicDataChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type: 'refresh', ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel error
  }
  try {
    window.localStorage.setItem(SYNC_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage error
  }
  if (pendingSyncDebounceTimer !== null) {
    window.clearTimeout(pendingSyncDebounceTimer);
  }
  pendingSyncDebounceTimer = window.setTimeout(() => {
    pendingSyncDebounceTimer = null;
    if (activeMutations === 0) {
      triggerImmediatePublicSync();
    }
  }, 150);
}

async function runTrackedMutation<T>(fn: () => Promise<T>): Promise<T> {
  activeMutations += 1;
  mutationEpoch += 1;
  try {
    return await fn();
  } finally {
    activeMutations = Math.max(0, activeMutations - 1);
    mutationEpoch += 1;
  }
}

export interface GoogleAuthAttemptResult {
  ok: boolean;
  user?: User;
  error?: string;
  needsStandaloneTab?: boolean;
  standaloneUrl?: string;
}

function matchesAuthorizedDomain(expectedDomain: string, currentHostname: string): boolean {
  const expected = expectedDomain.trim().toLowerCase();
  const host = currentHostname.trim().toLowerCase();
  if (!expected || !host) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(expected)) {
    return host === expected;
  }
  const escaped = expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^(.+\\.${escaped}|${escaped})$`, 'i').test(host);
}

async function checkGoogleAuthEnvironment(): Promise<{
  supported: boolean;
  isIframe: boolean;
  reason?: string;
  standaloneUrl?: string;
}> {
  const isIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  if (Capacitor.isNativePlatform()) {
    return {
      supported: false,
      isIframe: false,
      standaloneUrl: WEB_ADMIN_DEV_URL,
      reason:
        "Android APK içindeki yerel WebView'da Google giriş penceresi açılamıyor. Yönetici girişi için aşağıdaki yönetici e-posta/kullanıcı adı ve şifre alanını kullanabilir veya web adresini Chrome'da açabilirsiniz.",
    };
  }

  if (typeof window === 'undefined') {
    return { supported: true, isIframe: false };
  }

  const hostname = window.location.hostname.toLowerCase();
  const currentHref = window.location.href;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(
      `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);

    if (resp.ok) {
      const data = (await resp.json()) as { authorizedDomains?: string[] };
      const domains = Array.isArray(data.authorizedDomains) ? data.authorizedDomains : [];
      if (domains.length > 0 && !domains.some((d) => matchesAuthorizedDomain(d, hostname))) {
        return {
          supported: false,
          isIframe,
          standaloneUrl: WEB_ADMIN_DEV_URL,
          reason: `Bu adres (${hostname}) Firebase Auth yetkili alan adları arasında olmadığı için Google doğrulama penceresi açılamıyor. Yetkili web bağlantısını Chrome'da açarak Google ile giriş yapabilirsiniz.`,
        };
      }
      return { supported: true, isIframe };
    }
  } catch {
    // Offline or blocked preflight falls back to local hostname safety check
  }

  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0') {
    return {
      supported: false,
      isIframe,
      standaloneUrl: WEB_ADMIN_DEV_URL,
      reason: `Yerel adres (${hostname}) Firebase yetkili alan adları listesinde bulunmadığından Google giriş penceresi açılamıyor. Yetkili web bağlantısını Chrome'da açarak giriş yapın.`,
    };
  }

  return {
    supported: true,
    isIframe,
    standaloneUrl: isIframe ? currentHref : undefined,
  };
}

function formatGooglePopupError(err: unknown, isIframe: boolean): GoogleAuthAttemptResult {
  const code =
    typeof (err as { code?: unknown })?.code === 'string'
      ? (err as { code: string }).code
      : '';
  const message = err instanceof Error ? err.message : String(err);
  const currentHref = typeof window !== 'undefined' ? window.location.href : WEB_ADMIN_DEV_URL;
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    message.includes('popup-closed')
  ) {
    return {
      ok: false,
      error: 'Google giriş penceresi kapatıldı.',
    };
  }

  if (code === 'auth/unauthorized-domain' || message.includes('unauthorized-domain')) {
    return {
      ok: false,
      error: `Bu alan adı (${hostname || 'bilinmiyor'}) Firebase Auth için yetkili değil. Yetkili web bağlantısını Chrome'da açıp giriş yapın.`,
      needsStandaloneTab: true,
      standaloneUrl: WEB_ADMIN_DEV_URL,
    };
  }

  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/web-storage-unsupported' ||
    code === 'auth/operation-not-supported-in-this-environment'
  ) {
    return {
      ok: false,
      error:
        'Tarayıcı açılır pencereyi veya çerçeve içi depolamayı engelledi. Uygulamayı tam tarayıcı sekmesinde açıp tekrar deneyin.',
      needsStandaloneTab: true,
      standaloneUrl: currentHref,
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      ok: false,
      error: 'İnternet bağlantısı sağlanamadı. Bağlantınızı kontrol edip tekrar deneyin.',
    };
  }

  return {
    ok: false,
    error: isIframe
      ? `Önizleme çerçevesi içinde Google girişi tamamlanamadı (${code || 'hata'}). Uygulamayı doğrudan Chrome sekmesinde açıp giriş yapmayı deneyin.`
      : `Google ile giriş tamamlanamadı (${code || 'hata'}).`,
    needsStandaloneTab: isIframe,
    standaloneUrl: isIframe ? currentHref : undefined,
  };
}

export function isBootstrapAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  return (
    ADMIN_BOOTSTRAP_EMAILS.includes(lower) ||
    lower === LEGACY_ADMIN_EMAIL ||
    lower === 'yonetici'
  );
}

export async function checkIsFirebaseAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  const lowerEmail = user.email?.trim().toLowerCase() || '';
  return ADMIN_BOOTSTRAP_EMAILS.includes(lowerEmail) && Boolean(user.emailVerified);
}

export async function ensureBackendSessionFromFirebaseUser(
  forceRefresh = false
): Promise<boolean> {
  try {
    await auth.authStateReady();
  } catch {
    // Ignore auth readiness failure
  }
  if (!auth.currentUser) return false;
  if (forceRefresh) {
    await auth.currentUser.getIdToken(true).catch(() => undefined);
  }
  let gsRes = await apiRequest<{ ok: boolean; token?: string }>('/api/auth/google-session', {
    method: 'POST',
    preferFirebaseIdToken: true,
    requireToken: true,
  });
  if (!gsRes.ok && !forceRefresh) {
    await auth.currentUser.getIdToken(true).catch(() => undefined);
    gsRes = await apiRequest<{ ok: boolean; token?: string }>('/api/auth/google-session', {
      method: 'POST',
      preferFirebaseIdToken: true,
      requireToken: true,
    });
  }
  if (gsRes.ok && gsRes.data?.token) {
    setApiSessionToken(gsRes.data.token);
    return true;
  }
  return false;
}

export async function signInAdminWithGoogle(): Promise<GoogleAuthAttemptResult> {
  const envCheck = await checkGoogleAuthEnvironment();
  if (!envCheck.supported) {
    return {
      ok: false,
      error: envCheck.reason || 'Google ile giriş bu ortamda desteklenmiyor.',
      needsStandaloneTab: true,
      standaloneUrl: envCheck.standaloneUrl,
    };
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    const isAdmin = await checkIsFirebaseAdmin(cred.user);
    if (!isAdmin) {
      await signOut(auth).catch(() => undefined);
      return {
        ok: false,
        error: `Bu Google hesabı (${cred.user.email || 'bilinmiyor'}) yönetici yetkisine sahip değil. Lütfen ${ADMIN_BOOTSTRAP_EMAIL} hesabıyla giriş yapın.`,
      };
    }
    await ensureBackendSessionFromFirebaseUser(true);
    notifyPublicDataChanged();
    return { ok: true, user: cred.user };
  } catch (err) {
    return formatGooglePopupError(err, envCheck.isIframe);
  }
}

export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; user?: User; session?: UserSession; error?: string }> {
  const trimmedEmail = email.trim();
  const lowerEmail = trimmedEmail.toLowerCase();
  const normalizedAdminEmail = lowerEmail === 'yonetici' ? LEGACY_ADMIN_EMAIL : lowerEmail;
  const trimmedPassword = password.trim();

  if (trimmedEmail.includes('@')) {
    try {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, trimmedPassword);
      const isAdmin = await checkIsFirebaseAdmin(cred.user);
      if (isAdmin) {
        await ensureBackendSessionFromFirebaseUser(true);
        notifyPublicDataChanged();
        return { ok: true, user: cred.user };
      }
    } catch {
      // Fallback to backend / local admin credential login (e.g. yonetici@sihli.org)
    }
  }

  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    session?: UserSession;
    error?: string;
  }>('/api/auth/admin-login', {
    method: 'POST',
    body: { email: normalizedAdminEmail, password: trimmedPassword },
  });

  if (res.ok && res.data?.ok && res.data.token && res.data.session) {
    if (auth.currentUser) {
      await signOut(auth).catch(() => undefined);
    }
    setApiSessionToken(res.data.token);
    notifyPublicDataChanged();
    return { ok: true, session: res.data.session };
  }

  if (isUnreachableApiResult(res)) {
    const digest = await sha256Hex(`sihli-admin-v1:${trimmedPassword}`);
    if (normalizedAdminEmail === LEGACY_ADMIN_EMAIL && VALID_ADMIN_PASS_DIGESTS.has(digest)) {
      return {
        ok: true,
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
          avatar: MEMBER_AVATAR_IMAGE,
        },
      };
    }
  }

  if (ADMIN_BOOTSTRAP_EMAILS.includes(normalizedAdminEmail)) {
    return {
      ok: false,
      error:
        'Bu e-posta ile şifre girişi tamamlanamadı. Google hesabınızla doğrulamak için yukarıdaki "Google ile Yönetici Girişi" butonunu kullanın veya yönetici hesabıyla giriş yapın.',
    };
  }

  return {
    ok: false,
    error: res.error || 'Yönetici bilgileri hatalı. Lütfen kontrol edip tekrar deneyin.',
  };
}

export async function signInMemberWithGoogle(): Promise<GoogleAuthAttemptResult> {
  const envCheck = await checkGoogleAuthEnvironment();
  if (!envCheck.supported) {
    return {
      ok: false,
      error: envCheck.reason || 'Google ile giriş bu ortamda desteklenmiyor.',
      needsStandaloneTab: true,
      standaloneUrl: envCheck.standaloneUrl,
    };
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    return { ok: true, user: cred.user };
  } catch (err) {
    return formatGooglePopupError(err, envCheck.isIframe);
  }
}

export function clearBackendSessionToken(): void {
  setApiSessionToken(null);
  setCachedMemberAuthKey(null);
}

function safeAvatarForBackend(avatar?: string): string | undefined {
  if (!avatar || !avatar.trim()) return undefined;
  const trimmed = avatar.trim();
  if (trimmed.length > 240000) return undefined;
  return trimmed;
}

async function mirrorMemberRegistrationToFirestore(params: {
  memberId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  phoneKey: string;
  authKey: string;
  passwordHash: string;
  neighborhood: string;
  villageAddress?: string;
  adanaAddress?: string;
  joinedDate: string;
  avatar?: string;
}): Promise<void> {
  const {
    memberId,
    firstName,
    lastName,
    fullName,
    phone,
    phoneKey,
    authKey,
    passwordHash,
    neighborhood,
    villageAddress,
    adanaAddress,
    joinedDate,
    avatar,
  } = params;

  const memberDocPayload = stripUndefined({
    id: memberId,
    fullName,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    phone,
    passwordHash,
    authKey,
    phoneKey,
    neighborhood,
    villageAddress: villageAddress || undefined,
    adanaAddress: adanaAddress || undefined,
    role: 'Üye',
    status: 'Onay Bekliyor',
    joinedDate,
    avatar: safeAvatarForBackend(avatar),
    readAnnouncementIds: [],
    serverCreatedAt: serverTimestamp(),
  });

  const memberAuthPayload = stripUndefined({
    memberId,
    authKey,
    phoneKey,
    fullName,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    phone,
    neighborhood,
    villageAddress: villageAddress || undefined,
    adanaAddress: adanaAddress || undefined,
    role: 'Üye',
    status: 'Onay Bekliyor',
    joinedDate,
    avatar: safeAvatarForBackend(avatar),
    readAnnouncementIds: [],
    serverCreatedAt: serverTimestamp(),
  });

  await Promise.all([
    setDoc(doc(db, 'memberPhones', phoneKey), {
      memberId,
      serverCreatedAt: serverTimestamp(),
    }),
    setDoc(doc(db, 'members', memberId), memberDocPayload),
    setDoc(doc(db, 'memberAuth', authKey), memberAuthPayload),
    setDoc(doc(db, 'memberStatus', memberId), {
      memberId,
      role: 'Üye',
      status: 'Onay Bekliyor',
    }),
  ]);
}

export async function registerMemberInFirestore(payload: {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  password: string;
  villageAddress: string;
  adanaAddress: string;
  joinedDate: string;
  avatar?: string;
}): Promise<{
  ok: boolean;
  error?: string;
  member?: MemberRecord;
  session?: UserSession;
}> {
  const memberId = sanitizeFirestoreId(payload.id);
  const safeAvatar = safeAvatarForBackend(payload.avatar);
  const phoneKey = await computePhoneKey(payload.phone);
  const authKey = await computeAuthKey(payload.phone, payload.password);
  const passwordHash = await computePasswordHash(payload.phone, payload.password);
  const neighborhood = payload.villageAddress.trim() || 'Şıhlı';

  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    member?: MemberRecord;
    session?: UserSession;
    error?: string;
  }>('/api/auth/member-register', {
    method: 'POST',
    body: {
      ...payload,
      id: memberId,
      avatar: safeAvatar,
    },
  });

  if (res.ok && res.data?.ok && res.data.member && res.data.session) {
    if (auth.currentUser) {
      await signOut(auth).catch(() => undefined);
    }
    if (res.data.token) {
      setApiSessionToken(res.data.token);
    }
    setCachedMemberAuthKey(authKey);
    void mirrorMemberRegistrationToFirestore({
      memberId,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      phoneKey,
      authKey,
      passwordHash,
      neighborhood,
      villageAddress: payload.villageAddress.trim(),
      adanaAddress: payload.adanaAddress.trim(),
      joinedDate: payload.joinedDate,
      avatar: safeAvatar,
    }).catch(() => undefined);

    return {
      ok: true,
      member: res.data.member,
      session: {
        ...res.data.session,
        avatar: resolveLocalAssetUrl(res.data.session.avatar, MEMBER_AVATAR_IMAGE),
      },
    };
  }

  if (!isUnreachableApiResult(res)) {
    return {
      ok: false,
      error: res.error || 'Üyelik kaydı oluşturulamadı. Lütfen tekrar deneyin.',
    };
  }

  // Fallback to direct Firebase Firestore (used by Android APK / external hosts)
  try {
    const existingPhone = await getDoc(doc(db, 'memberPhones', phoneKey));
    if (existingPhone.exists()) {
      return {
        ok: false,
        error:
          'Bu telefon numarası zaten kayıtlı. "Üye Girişi" sekmesinden giriş yapabilirsiniz.',
      };
    }

    await mirrorMemberRegistrationToFirestore({
      memberId,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      phoneKey,
      authKey,
      passwordHash,
      neighborhood,
      villageAddress: payload.villageAddress.trim(),
      adanaAddress: payload.adanaAddress.trim(),
      joinedDate: payload.joinedDate,
      avatar: safeAvatar,
    });

    setCachedMemberAuthKey(authKey);

    const createdMember: MemberRecord = {
      id: memberId,
      fullName: payload.fullName.trim(),
      firstName: payload.firstName.trim() || undefined,
      lastName: payload.lastName.trim() || undefined,
      phone: payload.phone.trim(),
      neighborhood,
      villageAddress: payload.villageAddress.trim() || undefined,
      adanaAddress: payload.adanaAddress.trim() || undefined,
      role: 'Üye',
      status: 'Onay Bekliyor',
      joinedDate: payload.joinedDate,
      avatar: resolveLocalAssetUrl(safeAvatar, MEMBER_AVATAR_IMAGE),
      authKey,
      phoneKey,
      readAnnouncementIds: [],
    };

    const createdSession: UserSession = {
      role: 'member',
      fullName: createdMember.fullName,
      firstName: createdMember.firstName,
      lastName: createdMember.lastName,
      phone: createdMember.phone,
      neighborhood: createdMember.neighborhood,
      villageAddress: createdMember.villageAddress,
      adanaAddress: createdMember.adanaAddress,
      status: 'Onay Bekliyor',
      avatar: createdMember.avatar,
      memberId,
      authKey,
      phoneKey,
    };

    return {
      ok: true,
      member: createdMember,
      session: createdSession,
    };
  } catch {
    return {
      ok: false,
      error:
        'Üyelik kaydı oluşturulamadı. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.',
    };
  }
}

export async function loginMemberFromFirestore(
  phone: string,
  password: string
): Promise<{
  ok: boolean;
  foundPhoneButWrongPassword?: boolean;
  session?: UserSession;
  readAnnouncementIds?: string[];
  error?: string;
}> {
  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    foundPhoneButWrongPassword?: boolean;
    session?: UserSession;
    readAnnouncementIds?: string[];
    error?: string;
  }>('/api/auth/member-login', {
    method: 'POST',
    body: { phone, password },
  });

  if (res.ok && res.data?.ok && res.data.session) {
    if (auth.currentUser) {
      await signOut(auth).catch(() => undefined);
    }
    if (res.data.token) {
      setApiSessionToken(res.data.token);
    }
    if (res.data.session.authKey) {
      setCachedMemberAuthKey(res.data.session.authKey);
    }
    return {
      ok: true,
      session: {
        ...res.data.session,
        avatar: resolveLocalAssetUrl(res.data.session.avatar, MEMBER_AVATAR_IMAGE),
      },
      readAnnouncementIds: res.data.readAnnouncementIds || [],
    };
  }

  if (!isUnreachableApiResult(res) && res.status !== 404) {
    return {
      ok: false,
      foundPhoneButWrongPassword: Boolean(res.data?.foundPhoneButWrongPassword),
      error: res.error || 'Giriş yapılamadı. Lütfen bilgilerinizi kontrol edin.',
    };
  }

  // Fallback to direct Firebase Firestore (used by Android APK / external hosts)
  try {
    const authKey = await computeAuthKey(phone, password);
    const phoneKey = await computePhoneKey(phone);
    const authSnap = await getDoc(doc(db, 'memberAuth', authKey));

    if (authSnap.exists()) {
      const data = authSnap.data() as Record<string, unknown>;
      const memberId = typeof data.memberId === 'string' ? data.memberId : '';
      let liveStatus: 'Aktif' | 'Onaylandı' | 'Onay Bekliyor' =
        data.status === 'Aktif' || data.status === 'Onaylandı' || data.status === 'Onay Bekliyor'
          ? data.status
          : 'Aktif';

      if (memberId) {
        try {
          const statusSnap = await getDoc(doc(db, 'memberStatus', sanitizeFirestoreId(memberId)));
          if (statusSnap.exists()) {
            const st = statusSnap.data()?.status;
            if (st === 'Aktif' || st === 'Onaylandı' || st === 'Onay Bekliyor') {
              liveStatus = st;
            }
          }
        } catch {
          // Ignore optional live status lookup error
        }
      }

      setCachedMemberAuthKey(authKey);
      const role: 'member' | 'admin' = data.role === 'Yönetici' ? 'admin' : 'member';
      const session: UserSession = {
        role,
        fullName: String(data.fullName || 'Dernek Üyesi'),
        firstName: typeof data.firstName === 'string' ? data.firstName : undefined,
        lastName: typeof data.lastName === 'string' ? data.lastName : undefined,
        phone: String(data.phone || phone.trim()),
        neighborhood: String(data.neighborhood || 'Şıhlı'),
        villageAddress: typeof data.villageAddress === 'string' ? data.villageAddress : undefined,
        adanaAddress: typeof data.adanaAddress === 'string' ? data.adanaAddress : undefined,
        status: liveStatus,
        avatar: resolveLocalAssetUrl(
          typeof data.avatar === 'string' ? data.avatar : undefined,
          MEMBER_AVATAR_IMAGE
        ),
        memberId: memberId || undefined,
        authKey,
        phoneKey,
      };

      const readIds = Array.isArray(data.readAnnouncementIds)
        ? data.readAnnouncementIds.map(String)
        : [];
      return {
        ok: true,
        session,
        readAnnouncementIds: readIds,
      };
    }

    const phoneSnap = await getDoc(doc(db, 'memberPhones', phoneKey));
    if (phoneSnap.exists()) {
      return {
        ok: false,
        foundPhoneButWrongPassword: true,
        error: 'Girdiğiniz şifre hatalı. Lütfen kontrol edip tekrar deneyin.',
      };
    }

    // Check bundled initial members if Firestore wasn't seeded for that phone
    const digits = normalizePhoneDigits(phone);
    const seedMatch = INITIAL_MEMBERS.find((m) => normalizePhoneDigits(m.phone) === digits);
    if (seedMatch) {
      if ((seedMatch.password || '123456') !== password.trim()) {
        return {
          ok: false,
          foundPhoneButWrongPassword: true,
          error: 'Girdiğiniz şifre hatalı. Lütfen kontrol edip tekrar deneyin.',
        };
      }
      setCachedMemberAuthKey(authKey);
      return {
        ok: true,
        readAnnouncementIds: [],
        session: {
          role: seedMatch.role === 'Yönetici' ? 'admin' : 'member',
          fullName: seedMatch.fullName,
          firstName: seedMatch.firstName,
          lastName: seedMatch.lastName,
          phone: seedMatch.phone,
          neighborhood: seedMatch.neighborhood,
          villageAddress: seedMatch.villageAddress,
          adanaAddress: seedMatch.adanaAddress,
          status: seedMatch.status,
          avatar: resolveLocalAssetUrl(seedMatch.avatar, MEMBER_AVATAR_IMAGE),
          memberId: seedMatch.id,
          authKey,
          phoneKey,
        },
      };
    }

    return {
      ok: false,
      foundPhoneButWrongPassword: false,
      error:
        'Bu numara ile kayıtlı üyelik bulunamadı. Lütfen "Üye Ol" sekmesinden kayıt oluşturun.',
    };
  } catch {
    return {
      ok: false,
      error: 'Bağlantı kurulamadı. Lütfen internetinizi kontrol edip tekrar deneyin.',
    };
  }
}

export async function syncMemberReadAnnouncements(
  authKey: string,
  readIds: string[]
): Promise<void> {
  const limited = readIds.slice(0, 500);
  const res = await apiRequest('/api/member/read-announcements', {
    method: 'PUT',
    body: { readIds: limited },
    requireToken: true,
  });
  const effectiveKey = authKey || memoryMemberAuthKey;
  if (isUnreachableApiResult(res) && effectiveKey) {
    await updateDoc(doc(db, 'memberAuth', effectiveKey), {
      readAnnouncementIds: limited,
      serverUpdatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }
}

export async function fetchMemberStatus(
  memberId: string
): Promise<'Aktif' | 'Onaylandı' | 'Onay Bekliyor' | null> {
  if (!memberId) return null;
  const safeId = sanitizeFirestoreId(memberId);
  const res = await apiRequest<{ status?: string }>(`/api/member/status/${encodeURIComponent(safeId)}`);
  const st = res.data?.status;
  if (st === 'Aktif' || st === 'Onaylandı' || st === 'Onay Bekliyor') {
    return st;
  }
  if (isUnreachableApiResult(res)) {
    try {
      const snap = await getDoc(doc(db, 'memberStatus', safeId));
      if (snap.exists()) {
        const fsStatus = snap.data()?.status;
        if (fsStatus === 'Aktif' || fsStatus === 'Onaylandı' || fsStatus === 'Onay Bekliyor') {
          return fsStatus;
        }
      }
    } catch {
      // Ignore fallback error
    }
  }
  return null;
}

export async function syncMemberProfileSelf(
  authKey: string,
  updates: Partial<{
    fullName: string;
    firstName: string;
    lastName: string;
    phone: string;
    neighborhood: string;
    villageAddress: string;
    adanaAddress: string;
    avatar: string;
  }>
): Promise<void> {
  const safeUpdates = {
    ...updates,
    avatar: updates.avatar ? safeAvatarForBackend(updates.avatar) : undefined,
  };
  const res = await apiRequest('/api/member/profile', {
    method: 'PUT',
    body: safeUpdates,
    requireToken: true,
  });
  const effectiveKey = authKey || memoryMemberAuthKey;
  if (isUnreachableApiResult(res) && effectiveKey) {
    const clean = stripUndefined({
      ...safeUpdates,
      serverUpdatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'memberAuth', effectiveKey), clean).catch(() => undefined);
  }
}

export async function updateMemberPasswordRemote(
  currentPass: string,
  newPass: string
): Promise<{ ok: boolean; message: string; authKey?: string }> {
  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    authKey?: string;
    message?: string;
  }>('/api/member/password', {
    method: 'PUT',
    body: { currentPass, newPass },
    requireToken: true,
  });

  if (res.ok && res.data?.ok) {
    if (res.data.token) {
      setApiSessionToken(res.data.token);
    }
    if (res.data.authKey) {
      setCachedMemberAuthKey(res.data.authKey);
    }
    return {
      ok: true,
      message: res.data.message || 'Şifreniz başarıyla güncellendi.',
      authKey: res.data.authKey,
    };
  }

  if (isUnreachableApiResult(res) && memoryMemberAuthKey) {
    try {
      const currentSnap = await getDoc(doc(db, 'memberAuth', memoryMemberAuthKey));
      if (currentSnap.exists()) {
        const data = currentSnap.data() as Record<string, unknown>;
        const phone = String(data.phone || '');
        const expectedOldKey = await computeAuthKey(phone, currentPass);
        if (expectedOldKey !== memoryMemberAuthKey) {
          return { ok: false, message: 'Mevcut şifreniz hatalı. Lütfen kontrol edin.' };
        }
        const nextAuthKey = await computeAuthKey(phone, newPass);
        const nextDoc = stripUndefined({
          ...data,
          authKey: nextAuthKey,
          serverCreatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'memberAuth', nextAuthKey), nextDoc);
        setCachedMemberAuthKey(nextAuthKey);
        return {
          ok: true,
          message: 'Şifreniz başarıyla güncellendi.',
          authKey: nextAuthKey,
        };
      }
    } catch {
      // Fall through to error message
    }
  }

  return {
    ok: false,
    message: res.error || res.data?.message || 'Şifre güncellenemedi.',
  };
}

export async function deleteMemberAccountRemote(): Promise<void> {
  await apiRequest('/api/member/account', {
    method: 'DELETE',
    requireToken: true,
  });
  setApiSessionToken(null);
  setCachedMemberAuthKey(null);
}

export async function savePublicCatalogDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<RemoteSaveResult> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(docId);
    const payload = { ...data, id: safeId, isPublic: true };
    const endpoint =
      colName === 'products'
        ? `/api/admin/products/${encodeURIComponent(safeId)}`
        : `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`;

    const res = await apiRequest(endpoint, {
      method: 'PUT',
      body: payload,
      requireToken: true,
    });

    if (res.ok) {
      if (auth.currentUser) {
        void setDoc(doc(db, colName, safeId), stripUndefined(payload)).catch(() => undefined);
      }
      notifyPublicDataChanged();
      return { ok: true };
    }

    if (isUnreachableApiResult(res) && auth.currentUser) {
      try {
        await setDoc(doc(db, colName, safeId), stripUndefined(payload));
        notifyPublicDataChanged();
        return { ok: true };
      } catch {
        return {
          ok: false,
          status: res.status,
          error: 'Kayıt bulut veritabanına yazılamadı. Lütfen tekrar deneyin.',
        };
      }
    }

    return {
      ok: false,
      status: res.status,
      error: res.error || 'Kayıt sunucuya kaydedilemedi.',
    };
  });
}

export async function saveCollectionDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<RemoteSaveResult> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(docId);
    const payload = { ...data, id: safeId };

    const mirrorFirestoreBestEffort = () => {
      if (auth.currentUser) {
        void setDoc(doc(db, colName, safeId), stripUndefined(payload)).catch(() => undefined);
      }
    };

    const tryFallbackFirestore = async (
      res: { status: number; error?: string; unreachable?: boolean; ok: boolean; data?: unknown },
      requireAuthForFallback = true
    ): Promise<RemoteSaveResult> => {
      if (isUnreachableApiResult(res) && (!requireAuthForFallback || auth.currentUser)) {
        try {
          await setDoc(doc(db, colName, safeId), stripUndefined(payload));
          return { ok: true };
        } catch {
          return {
            ok: false,
            status: res.status,
            error: 'Kayıt bulut veritabanına yazılamadı.',
          };
        }
      }
      return {
        ok: false,
        status: res.status,
        error: res.error || 'Kayıt sunucuya kaydedilemedi.',
      };
    };

    if (colName === 'announcements') {
      if (data.approvalStatus === 'pending' && !data.published) {
        const subRes = await apiRequest('/api/submissions/announcement', {
          method: 'POST',
          body: payload,
          requireToken: true,
        });
        if (subRes.ok) {
          mirrorFirestoreBestEffort();
          notifyPublicDataChanged();
          return { ok: true };
        }
        if (isUnreachableApiResult(subRes)) {
          return tryFallbackFirestore(subRes, false);
        }
        return {
          ok: false,
          status: subRes.status,
          error: subRes.error || 'Başvuru sunucuya kaydedilemedi.',
        };
      }
      const adminRes = await apiRequest(`/api/admin/announcements/${encodeURIComponent(safeId)}`, {
        method: 'PUT',
        body: payload,
        requireToken: true,
      });
      if (adminRes.ok) {
        mirrorFirestoreBestEffort();
        notifyPublicDataChanged();
        return { ok: true };
      }
      return tryFallbackFirestore(adminRes, true);
    }

    if (colName === 'posts') {
      if (data.approvalStatus === 'pending') {
        const subRes = await apiRequest('/api/posts', {
          method: 'POST',
          body: payload,
          requireToken: true,
        });
        if (subRes.ok) {
          mirrorFirestoreBestEffort();
          notifyPublicDataChanged();
          return { ok: true };
        }
        if (isUnreachableApiResult(subRes)) {
          return tryFallbackFirestore(subRes, false);
        }
      }
      const adminRes = await apiRequest(`/api/admin/posts/${encodeURIComponent(safeId)}`, {
        method: 'PUT',
        body: payload,
        requireToken: true,
      });
      if (adminRes.ok) {
        mirrorFirestoreBestEffort();
        notifyPublicDataChanged();
        return { ok: true };
      }
      return tryFallbackFirestore(adminRes, true);
    }

    if (colName === 'lugatEntries') {
      if (data.approvalStatus === 'pending') {
        const subRes = await apiRequest('/api/submissions/lugat', {
          method: 'POST',
          body: payload,
          requireToken: true,
        });
        if (subRes.ok) {
          mirrorFirestoreBestEffort();
          notifyPublicDataChanged();
          return { ok: true };
        }
        if (isUnreachableApiResult(subRes)) {
          return tryFallbackFirestore(subRes, false);
        }
      }
      const adminRes = await apiRequest(`/api/admin/lugat/${encodeURIComponent(safeId)}`, {
        method: 'PUT',
        body: payload,
        requireToken: true,
      });
      if (adminRes.ok) {
        mirrorFirestoreBestEffort();
        notifyPublicDataChanged();
        return { ok: true };
      }
      return tryFallbackFirestore(adminRes, true);
    }

    if (colName === 'galleryPhotos') {
      if (data.approvalStatus === 'pending') {
        const subRes = await apiRequest('/api/submissions/gallery', {
          method: 'POST',
          body: payload,
          requireToken: true,
        });
        if (subRes.ok) {
          mirrorFirestoreBestEffort();
          notifyPublicDataChanged();
          return { ok: true };
        }
        if (isUnreachableApiResult(subRes)) {
          return tryFallbackFirestore(subRes, false);
        }
      }
      const adminRes = await apiRequest(
        `/api/admin/collection/galleryPhotos/${encodeURIComponent(safeId)}`,
        {
          method: 'PUT',
          body: payload,
          requireToken: true,
        }
      );
      if (adminRes.ok) {
        mirrorFirestoreBestEffort();
        notifyPublicDataChanged();
        return { ok: true };
      }
      return tryFallbackFirestore(adminRes, true);
    }

    if (colName === 'notifications') {
      const res = await apiRequest('/api/admin/notifications', {
        method: 'POST',
        body: payload,
        requireToken: true,
      });
      if (res.ok) {
        mirrorFirestoreBestEffort();
        notifyPublicDataChanged();
        return { ok: true };
      }
      return tryFallbackFirestore(res, true);
    }

    if (
      colName === 'eventApplications' ||
      colName === 'jobApplications' ||
      colName === 'contactMessages' ||
      colName === 'aidRequests' ||
      colName === 'volunteers' ||
      colName === 'reports' ||
      colName === 'villageIssues'
    ) {
      const adminRes = await apiRequest(
        `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`,
        {
          method: 'PUT',
          body: payload,
          requireToken: true,
        }
      );
      if (adminRes.ok) {
        mirrorFirestoreBestEffort();
        notifyPublicDataChanged();
        return { ok: true };
      }
      const subRes = await apiRequest(`/api/submissions/${encodeURIComponent(colName)}`, {
        method: 'POST',
        body: payload,
        requireToken: true,
      });
      if (subRes.ok) {
        mirrorFirestoreBestEffort();
        notifyPublicDataChanged();
        return { ok: true };
      }
      return tryFallbackFirestore(subRes, false);
    }

    const res = await apiRequest(
      `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`,
      {
        method: 'PUT',
        body: payload,
        requireToken: true,
      }
    );
    if (res.ok) {
      mirrorFirestoreBestEffort();
      notifyPublicDataChanged();
      return { ok: true };
    }
    return tryFallbackFirestore(res, true);
  });
}

export async function deleteCollectionDoc(
  colName: string,
  docId: string
): Promise<RemoteSaveResult> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(docId);
    let res;
    if (colName === 'announcements') {
      res = await apiRequest(`/api/admin/announcements/${encodeURIComponent(safeId)}`, {
        method: 'DELETE',
        requireToken: true,
      });
    } else if (colName === 'posts') {
      res = await apiRequest(`/api/admin/posts/${encodeURIComponent(safeId)}`, {
        method: 'DELETE',
        requireToken: true,
      });
    } else if (colName === 'products') {
      res = await apiRequest(`/api/admin/products/${encodeURIComponent(safeId)}`, {
        method: 'DELETE',
        requireToken: true,
      });
    } else if (colName === 'lugatEntries') {
      res = await apiRequest(`/api/admin/lugat/${encodeURIComponent(safeId)}`, {
        method: 'DELETE',
        requireToken: true,
      });
    } else {
      res = await apiRequest(
        `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`,
        {
          method: 'DELETE',
          requireToken: true,
        }
      );
    }
    if (res.ok) {
      if (auth.currentUser) {
        void deleteDoc(doc(db, colName, safeId)).catch(() => undefined);
      }
      notifyPublicDataChanged();
      return { ok: true };
    }
    if (isUnreachableApiResult(res) && auth.currentUser) {
      try {
        await deleteDoc(doc(db, colName, safeId));
        return { ok: true };
      } catch {
        return { ok: false, status: res.status, error: 'Kayıt bulut veritabanından silinemedi.' };
      }
    }
    return {
      ok: false,
      status: res.status,
      error: res.error || 'Kayıt silinemedi.',
    };
  });
}

export async function updatePostLikesInFirestore(postId: string, likes: number): Promise<void> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(postId);
    const res = await apiRequest(`/api/posts/${encodeURIComponent(safeId)}/likes`, {
      method: 'PUT',
      body: { likes },
      requireToken: true,
    });
    if (isUnreachableApiResult(res)) {
      await updateDoc(doc(db, 'posts', safeId), { likes }).catch(() => undefined);
    }
  });
}

export async function updatePostCommentsInFirestore(
  postId: string,
  comments: CommunityPost['comments']
): Promise<void> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(postId);
    const res = await apiRequest(`/api/posts/${encodeURIComponent(safeId)}/comments`, {
      method: 'PUT',
      body: { comments },
      requireToken: true,
    });
    if (isUnreachableApiResult(res)) {
      await updateDoc(doc(db, 'posts', safeId), { comments }).catch(() => undefined);
    }
  });
}

export async function updateAnnouncementRepliesInFirestore(
  annId: string,
  replies: AnnouncementItem['replies']
): Promise<void> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(annId);
    const res = await apiRequest(`/api/announcements/${encodeURIComponent(safeId)}/replies`, {
      method: 'PUT',
      body: { replies: replies || [] },
      requireToken: true,
    });
    if (isUnreachableApiResult(res)) {
      await updateDoc(doc(db, 'announcements', safeId), { replies: replies || [] }).catch(
        () => undefined
      );
    }
  });
}

export async function saveAppSettingDoc(
  settingId: string,
  data: Record<string, unknown>
): Promise<RemoteSaveResult> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(settingId);
    const res = await apiRequest(`/api/admin/settings/${encodeURIComponent(safeId)}`, {
      method: 'PUT',
      body: data,
      requireToken: true,
    });

    if (res.ok) {
      if (auth.currentUser) {
        void setDoc(
          doc(db, 'appSettings', safeId),
          stripUndefined({ ...data, isPublic: true })
        ).catch(() => undefined);
      }
      notifyPublicDataChanged();
      return { ok: true };
    }

    if (isUnreachableApiResult(res) && auth.currentUser) {
      try {
        await setDoc(doc(db, 'appSettings', safeId), stripUndefined({ ...data, isPublic: true }));
        return { ok: true };
      } catch {
        return { ok: false, status: res.status, error: 'Ayar bulut veritabanına yazılamadı.' };
      }
    }

    return {
      ok: false,
      status: res.status,
      error: res.error || 'Ayar sunucuya kaydedilemedi.',
    };
  });
}

export async function updateMemberStatusByAdmin(
  member: MemberRecord,
  newStatus: MemberRecord['status']
): Promise<RemoteSaveResult> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(member.id);
    const res = await apiRequest(`/api/admin/members/${encodeURIComponent(safeId)}/status`, {
      method: 'PUT',
      body: { status: newStatus },
      requireToken: true,
    });

    if (res.ok && auth.currentUser) {
      await Promise.allSettled([
        updateDoc(doc(db, 'members', safeId), {
          status: newStatus,
          serverUpdatedAt: serverTimestamp(),
        }),
        setDoc(doc(db, 'memberStatus', safeId), {
          memberId: safeId,
          role: member.role || 'Üye',
          status: newStatus,
        }),
        member.authKey
          ? updateDoc(doc(db, 'memberAuth', member.authKey), {
              status: newStatus,
              serverUpdatedAt: serverTimestamp(),
            })
          : Promise.resolve(),
      ]);
      return { ok: true };
    }

    if (res.ok) {
      notifyPublicDataChanged();
      return { ok: true };
    }

    if (isUnreachableApiResult(res) && auth.currentUser) {
      await Promise.allSettled([
        updateDoc(doc(db, 'members', safeId), {
          status: newStatus,
          serverUpdatedAt: serverTimestamp(),
        }),
        setDoc(doc(db, 'memberStatus', safeId), {
          memberId: safeId,
          role: member.role || 'Üye',
          status: newStatus,
        }),
        member.authKey
          ? updateDoc(doc(db, 'memberAuth', member.authKey), {
              status: newStatus,
              serverUpdatedAt: serverTimestamp(),
            })
          : Promise.resolve(),
      ]);
      return { ok: true };
    }

    return {
      ok: false,
      status: res.status,
      error: res.error || 'Üye durumu güncellenemedi.',
    };
  });
}

export async function saveOrderWithMirror(
  order: OrderRecord,
  ownerAuthKey?: string
): Promise<void> {
  return runTrackedMutation(async () => {
    const res = await apiRequest('/api/orders', {
      method: 'POST',
      body: order,
      requireToken: true,
    });
    if (isUnreachableApiResult(res)) {
      const safeId = sanitizeFirestoreId(order.id);
      const effectiveAuthKey =
        ownerAuthKey ||
        (order as OrderRecord & { ownerAuthKey?: string }).ownerAuthKey ||
        memoryMemberAuthKey ||
        undefined;
      const cleanOrder = stripUndefined({
        ...order,
        id: safeId,
        ownerAuthKey: effectiveAuthKey,
      });
      await setDoc(doc(db, 'orders', safeId), cleanOrder).catch(() => undefined);
      if (effectiveAuthKey) {
        await setDoc(doc(db, 'memberAuth', effectiveAuthKey, 'orders', safeId), cleanOrder).catch(
          () => undefined
        );
      }
    }
  });
}

export async function updateOrderWithMirror(
  order: OrderRecord & { ownerAuthKey?: string }
): Promise<RemoteSaveResult> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(order.id);
    const res = await apiRequest(`/api/admin/orders/${encodeURIComponent(safeId)}`, {
      method: 'PUT',
      body: {
        paymentVerified: order.paymentVerified,
        status: order.status,
      },
      requireToken: true,
    });
    if (res.ok) {
      if (auth.currentUser) {
        void updateDoc(doc(db, 'orders', safeId), {
          paymentVerified: order.paymentVerified,
          status: order.status,
        }).catch(() => undefined);
      }
      return { ok: true };
    }
    if (isUnreachableApiResult(res) && auth.currentUser) {
      try {
        await updateDoc(doc(db, 'orders', safeId), {
          paymentVerified: order.paymentVerified,
          status: order.status,
        });
        return { ok: true };
      } catch {
        return { ok: false, status: res.status, error: 'Sipariş güncellenemedi.' };
      }
    }
    return {
      ok: false,
      status: res.status,
      error: res.error || 'Sipariş güncellenemedi.',
    };
  });
}

export async function voteOnSurveyRemote(
  surveyId: string,
  optionId: string,
  voterKeyFallback?: string
): Promise<{
  ok: boolean;
  survey?: SurveyPollRecord;
  changed?: boolean;
  unchanged?: boolean;
  error?: string;
}> {
  return runTrackedMutation(async () => {
    const safeId = sanitizeFirestoreId(surveyId);
    const res = await apiRequest<{
      ok: boolean;
      survey?: SurveyPollRecord;
      changed?: boolean;
      unchanged?: boolean;
      error?: string;
    }>(`/api/surveys/${encodeURIComponent(safeId)}/vote`, {
      method: 'POST',
      body: { optionId },
      requireToken: true,
    });
    if (res.ok && res.data?.survey) {
      if (auth.currentUser && !res.data.unchanged) {
        void setDoc(doc(db, 'surveys', safeId), stripUndefined(res.data.survey)).catch(
          () => undefined
        );
      }
      notifyPublicDataChanged();
      return {
        ok: true,
        survey: res.data.survey,
        changed: res.data.changed,
        unchanged: res.data.unchanged,
      };
    }
    if (isUnreachableApiResult(res)) {
      try {
        const snap = await getDoc(doc(db, 'surveys', safeId));
        if (snap.exists()) {
          const data = snap.data() as SurveyPollRecord;
          if (data.status === 'closed') {
            return { ok: false, error: 'Bu anket oylamaya kapatılmıştır.' };
          }
          const voterKey = voterKeyFallback || auth.currentUser?.uid || 'member-local';
          const voterKeys = Array.isArray(data.voterKeys) ? data.voterKeys : [];
          const prevChoices = data.voterChoices || {};
          const prevOptionId = prevChoices[voterKey];
          if (prevOptionId && prevOptionId === optionId) {
            return { ok: true, survey: data, changed: false, unchanged: true };
          }
          const isSwitch = Boolean(prevOptionId && prevOptionId !== optionId);
          const nextSurvey: SurveyPollRecord = {
            ...data,
            options: data.options.map((opt) => {
              const votes = opt.votes || 0;
              if (opt.id === optionId) return { ...opt, votes: votes + 1 };
              if (isSwitch && opt.id === prevOptionId) return { ...opt, votes: Math.max(0, votes - 1) };
              return opt;
            }),
            voterKeys: voterKeys.includes(voterKey) ? voterKeys : [...voterKeys, voterKey],
            voterChoices: { ...prevChoices, [voterKey]: optionId },
          };
          await updateDoc(doc(db, 'surveys', safeId), {
            options: nextSurvey.options,
            voterKeys: nextSurvey.voterKeys,
            voterChoices: nextSurvey.voterChoices,
          });
          notifyPublicDataChanged();
          return { ok: true, survey: nextSurvey, changed: isSwitch };
        }
      } catch {
        // Fallback failed
      }
    }
    return {
      ok: false,
      error: res.error || 'Oy kaydedilemedi.',
    };
  });
}

export async function seedInitialFirestoreData(): Promise<void> {
  await apiRequest('/api/public/bootstrap');
}

export interface FirestoreSyncCallbacks {
  onAnnouncements: (items: AnnouncementItem[]) => void;
  onPosts: (items: CommunityPost[]) => void;
  onProducts: (items: StoreProduct[]) => void;
  onPromoSlides: (items: PromoSlide[]) => void;
  onAdBanners: (items: AdBannerItem[]) => void;
  onBusSchedules: (items: BusScheduleRow[]) => void;
  onDolmusStops: (items: DolmusStopRecord[]) => void;
  onBoardMembers: (items: BoardMember[]) => void;
  onImportantPhones: (items: ImportantPhone[]) => void;
  onCultureStories: (items: CultureStory[]) => void;
  onGalleryPhotos: (items: GalleryPhoto[]) => void;
  onLugatEntries: (items: LugatEntry[]) => void;
  onNotifications: (items: AppNotification[]) => void;
  onAboutConfig: (cfg: AboutConfig) => void;
  onYoutubeConfig: (cfg: YouTubeConfig) => void;
  onSocialMedia: (cfg: SocialMediaConfig) => void;
  onBankTransferInfo: (cfg: BankTransferConfig) => void;
  onVolunteerAreas: (areas: string[]) => void;
  onMembers?: (items: MemberRecord[]) => void;
  onOrders?: (items: OrderRecord[]) => void;
  onEventApplications?: (items: EventApplication[]) => void;
  onJobApplications?: (items: JobApplicationRecord[]) => void;
  onContactMessages?: (items: ContactMessageRecord[]) => void;
  onAidRequests?: (items: AidRequestRecord[]) => void;
  onVolunteers?: (items: VolunteerApplication[]) => void;
  onReports?: (items: ReportRecord[]) => void;
  onScheduledNotifications?: (items: ScheduledNotificationRecord[]) => void;
  onMemberSelf?: (member: MemberRecord) => void;
  onDailyNotificationConfig?: (cfg: DailyNotificationConfig) => void;
  onNotificationPool?: (items: NotificationPoolItem[]) => void;
  onOfficialInstitutions?: (items: OfficialInstitutionRecord[]) => void;
  onSurveys?: (items: SurveyPollRecord[]) => void;
  onVillageIssues?: (items: VillageIssueRecord[]) => void;
}

interface BootstrapPayload {
  announcements?: AnnouncementItem[];
  posts?: CommunityPost[];
  products?: StoreProduct[];
  lugatEntries?: LugatEntry[];
  notifications?: AppNotification[];
  promoSlides?: PromoSlide[];
  adBanners?: AdBannerItem[];
  busSchedules?: BusScheduleRow[];
  dolmusStops?: DolmusStopRecord[];
  boardMembers?: BoardMember[];
  importantPhones?: ImportantPhone[];
  cultureStories?: CultureStory[];
  galleryPhotos?: GalleryPhoto[];
  officialInstitutions?: OfficialInstitutionRecord[];
  surveys?: SurveyPollRecord[];
  members?: MemberRecord[];
  orders?: OrderRecord[];
  eventApplications?: EventApplication[];
  jobApplications?: JobApplicationRecord[];
  contactMessages?: ContactMessageRecord[];
  aidRequests?: AidRequestRecord[];
  volunteers?: VolunteerApplication[];
  reports?: ReportRecord[];
  villageIssues?: VillageIssueRecord[];
  scheduledNotifications?: ScheduledNotificationRecord[];
  settings?: {
    aboutConfig?: AboutConfig;
    youtubeConfig?: YouTubeConfig;
    socialMedia?: SocialMediaConfig;
    bankTransferInfo?: BankTransferConfig;
    volunteerAreas?: { areas?: string[] };
    dailyNotificationConfig?: DailyNotificationConfig;
    notificationPool?: { items?: NotificationPoolItem[]; updatedAt?: string };
  };
}

interface MemberBootstrapPayload {
  member?: MemberRecord | null;
  orders?: OrderRecord[];
  notifications?: AppNotification[];
  ownCollections?: {
    eventApplications?: EventApplication[];
    jobApplications?: JobApplicationRecord[];
    contactMessages?: ContactMessageRecord[];
    aidRequests?: AidRequestRecord[];
    volunteers?: VolunteerApplication[];
    villageIssues?: VillageIssueRecord[];
  };
}

function sortLugatClient(entries: LugatEntry[]): LugatEntry[] {
  return [...entries].sort((a, b) => {
    const aMatch = /^lug-pdf-(\d+)$/.exec(a.id || '');
    const bMatch = /^lug-pdf-(\d+)$/.exec(b.id || '');
    if (aMatch && bMatch) return Number(aMatch[1]) - Number(bMatch[1]);
    if (aMatch) return -1;
    if (bMatch) return 1;
    return 0;
  });
}

async function fetchPublicBootstrapFromFirestore(
  isAdmin: boolean
): Promise<BootstrapPayload | null> {
  try {
    const isFbAdmin = isAdmin && (await checkIsFirebaseAdmin(auth.currentUser));
    const [
      annSnap,
      postSnap,
      prodSnap,
      lugatSnap,
      notifSnap,
      slideSnap,
      adSnap,
      busSnap,
      dolmusSnap,
      boardSnap,
      phoneSnap,
      culSnap,
      galSnap,
      officialSnap,
      surveySnap,
      settingsSnap,
    ] = await Promise.all([
      getDocs(
        isFbAdmin
          ? collection(db, 'announcements')
          : query(
              collection(db, 'announcements'),
              where('published', '==', true),
              where('approvalStatus', '==', 'approved')
            )
      ).catch(() => null),
      getDocs(
        isFbAdmin
          ? collection(db, 'posts')
          : query(collection(db, 'posts'), where('approvalStatus', '==', 'approved'))
      ).catch(() => null),
      getDocs(
        isFbAdmin
          ? collection(db, 'products')
          : query(collection(db, 'products'), where('isPublic', '==', true))
      ).catch(() => null),
      getDocs(
        isFbAdmin
          ? collection(db, 'lugatEntries')
          : query(collection(db, 'lugatEntries'), where('approvalStatus', '==', 'approved'))
      ).catch(() => null),
      getDocs(
        isFbAdmin
          ? collection(db, 'notifications')
          : query(collection(db, 'notifications'), where('isBroadcast', '==', true))
      ).catch(() => null),
      getDocs(
        isFbAdmin
          ? collection(db, 'promoSlides')
          : query(collection(db, 'promoSlides'), where('published', '==', true))
      ).catch(() => null),
      getDocs(query(collection(db, 'adBanners'), where('isPublic', '==', true))).catch(() => null),
      getDocs(query(collection(db, 'busSchedules'), where('isPublic', '==', true))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'dolmusStops'), where('isPublic', '==', true))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'boardMembers'), where('isPublic', '==', true))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'importantPhones'), where('isPublic', '==', true))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'cultureStories'), where('isPublic', '==', true))).catch(
        () => null
      ),
      getDocs(
        isFbAdmin
          ? collection(db, 'galleryPhotos')
          : query(collection(db, 'galleryPhotos'), where('approvalStatus', '==', 'approved'))
      ).catch(() => null),
      getDocs(query(collection(db, 'officialInstitutions'), where('isPublic', '==', true))).catch(
        () => null
      ),
      getDocs(
        isFbAdmin
          ? collection(db, 'surveys')
          : query(collection(db, 'surveys'), where('isPublic', '==', true))
      ).catch(() => null),
      getDocs(query(collection(db, 'appSettings'), where('isPublic', '==', true))).catch(
        () => null
      ),
    ]);

    const settings: BootstrapPayload['settings'] = {};
    if (settingsSnap) {
      for (const d of settingsSnap.docs) {
        (settings as Record<string, unknown>)[d.id] = d.data();
      }
    }

    const rawLugat = (lugatSnap?.docs.map((d) => d.data() as LugatEntry) || []).filter(
      (entry) => !entry.id || !/^lug-\d+$/.test(entry.id)
    );
    const sortedLugat = sortLugatClient(rawLugat);

    const today = getIstanbulDateParts();
    const dailyCfg = normalizeDailyNotificationConfig(
      settings.dailyNotificationConfig,
      today.dayNumber
    );
    const poolItems = normalizeNotificationPool(settings.notificationPool?.items);
    const dueDaily: AppNotification[] = dailyCfg.enabled
      ? buildDailyNotificationsForDay(sortedLugat, today.dayNumber, dailyCfg, poolItems)
          .filter((spec) => today.minutesOfDay >= spec.slotMinutes)
          .map((spec) => ({
            id: spec.id,
            title: spec.title,
            detail: spec.detail,
            timeLabel: `Bugün · ${spec.slotTime}`,
            read: false,
            targetTab: spec.targetTab,
            targetServiceTab: spec.targetServiceTab,
            isBroadcast: true,
          }))
      : [];

    const fsNotifs = notifSnap?.docs.map((d) => d.data() as AppNotification) || [];
    const seenNotifIds = new Set(fsNotifs.map((n) => n.id));
    const mergedNotifs = [...dueDaily.filter((d) => !seenNotifIds.has(d.id)), ...fsNotifs];

    const payload: BootstrapPayload = {
      announcements: annSnap?.docs.map((d) => d.data() as AnnouncementItem) || undefined,
      posts: postSnap?.docs.map((d) => d.data() as CommunityPost) || undefined,
      products: prodSnap?.docs.map((d) => d.data() as StoreProduct) || undefined,
      lugatEntries: sortedLugat.length >= 20 ? sortedLugat : undefined,
      notifications: mergedNotifs.length > 0 ? mergedNotifs : undefined,
      promoSlides: slideSnap?.docs.map((d) => d.data() as PromoSlide) || undefined,
      adBanners: adSnap?.docs.map((d) => d.data() as AdBannerItem) || undefined,
      busSchedules: busSnap?.docs.map((d) => d.data() as BusScheduleRow) || undefined,
      dolmusStops: dolmusSnap?.docs.map((d) => d.data() as DolmusStopRecord) || undefined,
      boardMembers: boardSnap?.docs.map((d) => d.data() as BoardMember) || undefined,
      importantPhones: phoneSnap?.docs.map((d) => d.data() as ImportantPhone) || undefined,
      cultureStories: culSnap?.docs.map((d) => d.data() as CultureStory) || undefined,
      galleryPhotos: galSnap?.docs.map((d) => d.data() as GalleryPhoto) || undefined,
      officialInstitutions:
        officialSnap?.docs.map((d) => d.data() as OfficialInstitutionRecord) || undefined,
      surveys: surveySnap?.docs.map((d) => d.data() as SurveyPollRecord) || undefined,
      settings,
    };

    if (isFbAdmin) {
      const [
        memSnap,
        ordSnap,
        evtSnap,
        jobSnap,
        cntSnap,
        aidSnap,
        volSnap,
        repSnap,
        issueSnap,
        schedSnap,
      ] = await Promise.all([
        getDocs(collection(db, 'members')).catch(() => null),
        getDocs(collection(db, 'orders')).catch(() => null),
        getDocs(collection(db, 'eventApplications')).catch(() => null),
        getDocs(collection(db, 'jobApplications')).catch(() => null),
        getDocs(collection(db, 'contactMessages')).catch(() => null),
        getDocs(collection(db, 'aidRequests')).catch(() => null),
        getDocs(collection(db, 'volunteers')).catch(() => null),
        getDocs(collection(db, 'reports')).catch(() => null),
        getDocs(collection(db, 'villageIssues')).catch(() => null),
        getDocs(collection(db, 'scheduledNotifications')).catch(() => null),
      ]);

      payload.members = memSnap?.docs.map((d) => d.data() as MemberRecord);
      payload.orders = ordSnap?.docs.map((d) => d.data() as OrderRecord);
      payload.eventApplications = evtSnap?.docs.map((d) => d.data() as EventApplication);
      payload.jobApplications = jobSnap?.docs.map((d) => d.data() as JobApplicationRecord);
      payload.contactMessages = cntSnap?.docs.map((d) => d.data() as ContactMessageRecord);
      payload.aidRequests = aidSnap?.docs.map((d) => d.data() as AidRequestRecord);
      payload.volunteers = volSnap?.docs.map((d) => d.data() as VolunteerApplication);
      payload.reports = repSnap?.docs.map((d) => d.data() as ReportRecord);
      payload.villageIssues = issueSnap?.docs.map((d) => d.data() as VillageIssueRecord);
      payload.scheduledNotifications = schedSnap?.docs.map(
        (d) => d.data() as ScheduledNotificationRecord
      );
    }

    return payload;
  } catch {
    return null;
  }
}

export function subscribePublicCollections(
  isAdmin: boolean,
  callbacks: FirestoreSyncCallbacks
): () => void {
  let cancelled = false;

  const applyPayload = (data: BootstrapPayload, startEpoch: number, fromSql = false) => {
    if (cancelled || activeMutations > 0 || startEpoch !== mutationEpoch) return;
    if (Array.isArray(data.announcements) && (fromSql || data.announcements.length > 0)) {
      callbacks.onAnnouncements(
        data.announcements.map((a) => ({
          ...a,
          image: a.image ? resolveLocalAssetUrl(a.image) : undefined,
        }))
      );
    }
    if (Array.isArray(data.posts) && (fromSql || data.posts.length > 0)) {
      callbacks.onPosts(
        data.posts.map((p) => ({
          ...p,
          authorAvatar: resolveLocalAssetUrl(p.authorAvatar, MEMBER_AVATAR_IMAGE),
          image: p.image ? resolveLocalAssetUrl(p.image) : undefined,
        }))
      );
    }
    if (Array.isArray(data.products) && (fromSql || data.products.length > 0)) {
      callbacks.onProducts(
        data.products.map((prod) => ({
          ...prod,
          image: prod.image ? resolveLocalAssetUrl(prod.image) : undefined,
        }))
      );
    }
    if (Array.isArray(data.promoSlides) && (fromSql || data.promoSlides.length > 0)) {
      callbacks.onPromoSlides(data.promoSlides);
    }
    if (Array.isArray(data.adBanners) && (fromSql || data.adBanners.length > 0)) {
      callbacks.onAdBanners(data.adBanners);
    }
    if (Array.isArray(data.busSchedules) && (fromSql || data.busSchedules.length > 0)) {
      callbacks.onBusSchedules(data.busSchedules);
    }
    if (Array.isArray(data.dolmusStops) && (fromSql || data.dolmusStops.length > 0)) {
      callbacks.onDolmusStops(data.dolmusStops);
    }
    if (Array.isArray(data.boardMembers) && (fromSql || data.boardMembers.length > 0)) {
      callbacks.onBoardMembers(data.boardMembers);
    }
    if (Array.isArray(data.importantPhones) && (fromSql || data.importantPhones.length > 0)) {
      callbacks.onImportantPhones(data.importantPhones);
    }
    if (Array.isArray(data.cultureStories) && (fromSql || data.cultureStories.length > 0)) {
      callbacks.onCultureStories(data.cultureStories);
    }
    if (Array.isArray(data.galleryPhotos) && (fromSql || data.galleryPhotos.length > 0)) {
      callbacks.onGalleryPhotos(
        data.galleryPhotos.map((g) => ({
          ...g,
          image: resolveLocalAssetUrl(g.image) || g.image,
        }))
      );
    }
    if (Array.isArray(data.lugatEntries) && data.lugatEntries.length > 0) {
      callbacks.onLugatEntries(data.lugatEntries);
    }
    if (Array.isArray(data.notifications) && data.notifications.length > 0) {
      callbacks.onNotifications(data.notifications);
    }

    if (data.settings?.aboutConfig) callbacks.onAboutConfig(data.settings.aboutConfig);
    if (data.settings?.youtubeConfig) callbacks.onYoutubeConfig(data.settings.youtubeConfig);
    if (data.settings?.socialMedia) callbacks.onSocialMedia(data.settings.socialMedia);
    if (data.settings?.bankTransferInfo) {
      callbacks.onBankTransferInfo(data.settings.bankTransferInfo);
    }
    if (Array.isArray(data.settings?.volunteerAreas?.areas)) {
      callbacks.onVolunteerAreas(data.settings.volunteerAreas.areas.map(String));
    }
    if (data.settings?.dailyNotificationConfig && callbacks.onDailyNotificationConfig) {
      callbacks.onDailyNotificationConfig(data.settings.dailyNotificationConfig);
    }
    if (data.settings?.notificationPool && callbacks.onNotificationPool) {
      callbacks.onNotificationPool(normalizeNotificationPool(data.settings.notificationPool.items));
    }

    if (
      Array.isArray(data.officialInstitutions) &&
      (fromSql || data.officialInstitutions.length > 0) &&
      callbacks.onOfficialInstitutions
    ) {
      callbacks.onOfficialInstitutions(data.officialInstitutions);
    }
    if (Array.isArray(data.surveys) && (fromSql || data.surveys.length > 0) && callbacks.onSurveys) {
      callbacks.onSurveys(data.surveys);
    }

    if (isAdmin) {
      if (Array.isArray(data.members) && callbacks.onMembers) {
        callbacks.onMembers(
          data.members.map((m) => ({
            ...m,
            avatar: m.avatar ? resolveLocalAssetUrl(m.avatar, MEMBER_AVATAR_IMAGE) : undefined,
          }))
        );
      }
      if (Array.isArray(data.orders) && callbacks.onOrders) {
        callbacks.onOrders(data.orders);
      }
      if (Array.isArray(data.eventApplications) && callbacks.onEventApplications) {
        callbacks.onEventApplications(data.eventApplications);
      }
      if (Array.isArray(data.jobApplications) && callbacks.onJobApplications) {
        callbacks.onJobApplications(data.jobApplications);
      }
      if (Array.isArray(data.contactMessages) && callbacks.onContactMessages) {
        callbacks.onContactMessages(data.contactMessages);
      }
      if (Array.isArray(data.aidRequests) && callbacks.onAidRequests) {
        callbacks.onAidRequests(data.aidRequests);
      }
      if (Array.isArray(data.volunteers) && callbacks.onVolunteers) {
        callbacks.onVolunteers(data.volunteers);
      }
      if (Array.isArray(data.reports) && callbacks.onReports) {
        callbacks.onReports(data.reports);
      }
      if (Array.isArray(data.villageIssues) && callbacks.onVillageIssues) {
        callbacks.onVillageIssues(data.villageIssues);
      }
      if (Array.isArray(data.scheduledNotifications) && callbacks.onScheduledNotifications) {
        callbacks.onScheduledNotifications(data.scheduledNotifications);
      }
    }
  };

  const syncOnce = async () => {
    if (cancelled || activeMutations > 0) return;
    const syncStartEpoch = mutationEpoch;
    if (isAdmin) {
      let adminRes = await apiRequest<BootstrapPayload>('/api/admin/bootstrap', {
        requireToken: true,
      });
      if ((adminRes.status === 401 || adminRes.status === 403) && auth.currentUser) {
        const isFbAdmin = await checkIsFirebaseAdmin(auth.currentUser);
        if (isFbAdmin) {
          const recovered = await ensureBackendSessionFromFirebaseUser(true);
          if (recovered) {
            adminRes = await apiRequest<BootstrapPayload>('/api/admin/bootstrap', {
              requireToken: true,
            });
          }
        }
      }
      if (adminRes.ok && adminRes.data) {
        if (auth.currentUser) {
          try {
            const fsMemSnap = await getDocs(collection(db, 'members'));
            const sqlIds = new Set((adminRes.data.members || []).map((m) => m.id));
            const extraFsMembers = fsMemSnap.docs
              .map((d) => d.data() as MemberRecord)
              .filter((m) => m.id && !sqlIds.has(m.id));
            if (extraFsMembers.length > 0) {
              adminRes.data.members = [...extraFsMembers, ...(adminRes.data.members || [])];
            }
          } catch {
            // Ignore optional Firestore merge
          }
        }
        applyPayload(adminRes.data, syncStartEpoch, true);
        return;
      }
      if (isUnreachableApiResult(adminRes)) {
        const fsPayload = await fetchPublicBootstrapFromFirestore(true);
        if (fsPayload) {
          applyPayload(fsPayload, syncStartEpoch, false);
          return;
        }
      }
    }

    const pubRes = await apiRequest<BootstrapPayload>('/api/public/bootstrap');
    if (pubRes.ok && pubRes.data) {
      applyPayload(pubRes.data, syncStartEpoch, true);
    } else if (isUnreachableApiResult(pubRes)) {
      const fsPayload = await fetchPublicBootstrapFromFirestore(isAdmin);
      if (fsPayload) {
        applyPayload(fsPayload, syncStartEpoch, false);
      }
    }

    if (!isAdmin) {
      const token = await getActiveAuthToken();
      if (token) {
        const memRes = await apiRequest<MemberBootstrapPayload>('/api/member/bootstrap', {
          requireToken: true,
        });
        if (
          memRes.ok &&
          memRes.data &&
          !cancelled &&
          activeMutations === 0 &&
          syncStartEpoch === mutationEpoch
        ) {
          if (memRes.data.member && callbacks.onMemberSelf) {
            callbacks.onMemberSelf({
              ...memRes.data.member,
              avatar: memRes.data.member.avatar
                ? resolveLocalAssetUrl(memRes.data.member.avatar, MEMBER_AVATAR_IMAGE)
                : undefined,
            });
          }
          if (Array.isArray(memRes.data.orders) && callbacks.onOrders) {
            callbacks.onOrders(memRes.data.orders);
          }
          if (Array.isArray(memRes.data.notifications) && memRes.data.notifications.length > 0) {
            callbacks.onNotifications(memRes.data.notifications);
          }
          const ownCols = memRes.data.ownCollections;
          if (ownCols) {
            if (
              Array.isArray(ownCols.eventApplications) &&
              ownCols.eventApplications.length > 0 &&
              callbacks.onEventApplications
            ) {
              callbacks.onEventApplications(ownCols.eventApplications);
            }
            if (
              Array.isArray(ownCols.jobApplications) &&
              ownCols.jobApplications.length > 0 &&
              callbacks.onJobApplications
            ) {
              callbacks.onJobApplications(ownCols.jobApplications);
            }
            if (
              Array.isArray(ownCols.contactMessages) &&
              ownCols.contactMessages.length > 0 &&
              callbacks.onContactMessages
            ) {
              callbacks.onContactMessages(ownCols.contactMessages);
            }
            if (
              Array.isArray(ownCols.aidRequests) &&
              ownCols.aidRequests.length > 0 &&
              callbacks.onAidRequests
            ) {
              callbacks.onAidRequests(ownCols.aidRequests);
            }
            if (
              Array.isArray(ownCols.volunteers) &&
              ownCols.volunteers.length > 0 &&
              callbacks.onVolunteers
            ) {
              callbacks.onVolunteers(ownCols.volunteers);
            }
            if (
              Array.isArray(ownCols.villageIssues) &&
              ownCols.villageIssues.length > 0 &&
              callbacks.onVillageIssues
            ) {
              callbacks.onVillageIssues(ownCols.villageIssues);
            }
          }
        }
      } else if (memoryMemberAuthKey) {
        try {
          const authSnap = await getDoc(doc(db, 'memberAuth', memoryMemberAuthKey));
          if (
            authSnap.exists() &&
            callbacks.onMemberSelf &&
            !cancelled &&
            activeMutations === 0 &&
            syncStartEpoch === mutationEpoch
          ) {
            const data = authSnap.data() as Record<string, unknown>;
            const memberId = String(data.memberId || '');
            let liveStatus: 'Aktif' | 'Onaylandı' | 'Onay Bekliyor' =
              data.status === 'Aktif' ||
              data.status === 'Onaylandı' ||
              data.status === 'Onay Bekliyor'
                ? data.status
                : 'Aktif';
            if (memberId) {
              const stSnap = await getDoc(
                doc(db, 'memberStatus', sanitizeFirestoreId(memberId))
              ).catch(() => null);
              if (stSnap && stSnap.exists()) {
                const st = stSnap.data()?.status;
                if (st === 'Aktif' || st === 'Onaylandı' || st === 'Onay Bekliyor') {
                  liveStatus = st;
                }
              }
            }
            callbacks.onMemberSelf({
              id: memberId || memoryMemberAuthKey,
              fullName: String(data.fullName || 'Üye'),
              firstName: typeof data.firstName === 'string' ? data.firstName : undefined,
              lastName: typeof data.lastName === 'string' ? data.lastName : undefined,
              phone: String(data.phone || ''),
              neighborhood: String(data.neighborhood || 'Şıhlı'),
              villageAddress:
                typeof data.villageAddress === 'string' ? data.villageAddress : undefined,
              adanaAddress:
                typeof data.adanaAddress === 'string' ? data.adanaAddress : undefined,
              role: data.role === 'Yönetici' ? 'Yönetici' : 'Üye',
              status: liveStatus,
              joinedDate: String(data.joinedDate || ''),
              avatar: resolveLocalAssetUrl(
                typeof data.avatar === 'string' ? data.avatar : undefined,
                MEMBER_AVATAR_IMAGE
              ),
              authKey: memoryMemberAuthKey,
            });
          }
        } catch {
          // Ignore optional Firestore member self sync error
        }
      }
    }
  };

  const triggerSync = () => {
    void syncOnce();
  };
  immediateSyncListeners.add(triggerSync);

  let channel: BroadcastChannel | null = null;
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = () => {
        void syncOnce();
      };
    }
  } catch {
    channel = null;
  }

  const onStorageSync = (e: StorageEvent) => {
    if (e.key === SYNC_STORAGE_KEY) {
      void syncOnce();
    }
  };
  window.addEventListener('storage', onStorageSync);

  void syncOnce();
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void syncOnce();
    }
  }, 8000);

  const onFocusOrVisible = () => {
    if (document.visibilityState === 'visible') {
      void syncOnce();
    }
  };
  window.addEventListener('focus', onFocusOrVisible);
  document.addEventListener('visibilitychange', onFocusOrVisible);

  return () => {
    cancelled = true;
    immediateSyncListeners.delete(triggerSync);
    if (channel) {
      channel.close();
    }
    window.removeEventListener('storage', onStorageSync);
    window.clearInterval(timer);
    window.removeEventListener('focus', onFocusOrVisible);
    document.removeEventListener('visibilitychange', onFocusOrVisible);
  };
}

export { computeAuthKey, computePasswordHash, computePhoneKey };
