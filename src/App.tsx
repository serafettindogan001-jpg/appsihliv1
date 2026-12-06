import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ASSOCIATION_BANK_INFO,
  BOARD_MEMBERS,
  CULTURE_STORIES,
  DEFAULT_SOCIAL_MEDIA_CONFIG,
  DEFAULT_YOUTUBE_CONFIG,
  IMPORTANT_PHONES,
  INITIAL_ABOUT_CONFIG,
  INITIAL_AD_BANNERS,
  INITIAL_AID_REQUESTS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BUS_SCHEDULES,
  INITIAL_CONTACT_MESSAGES,
  INITIAL_DOLMUS_STOPS,
  INITIAL_EVENT_APPLICATIONS,
  INITIAL_GALLERY_PHOTOS,
  INITIAL_JOB_APPLICATIONS,
  INITIAL_LUGAT,
  INITIAL_MEMBERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFICIAL_INSTITUTIONS,
  INITIAL_ORDERS,
  INITIAL_POSTS,
  INITIAL_PRODUCTS,
  INITIAL_PROMO_SLIDES,
  INITIAL_SURVEYS,
  INITIAL_VOLUNTEER_AREAS,
  INITIAL_VOLUNTEERS,
  HERO_MOUNTAIN_IMAGE,
  MEMBER_AVATAR_IMAGE,
  resolveLocalAssetUrl,
} from './data/sihliData';
import { formatTurkishTimestamp } from './data/turkeyLocations';
import {
  formatPersonName,
  getAnnouncementCategoryLabel,
  sortAnnouncementsNewestFirst,
  sortOfficialInstitutions,
  sortSponsorsMainFirst,
} from './utils/text';
import {
  findApprovedWeddingConflict,
  parseWeddingDateKey,
} from './utils/weddingCalendar';
import type {
  AboutConfig,
  AdBannerItem,
  AidRequestRecord,
  AnnouncementItem,
  AppNotification,
  BankTransferConfig,
  BoardMember,
  BusScheduleRow,
  CartItem,
  CommunityPost,
  ContactMessageRecord,
  CultureStory,
  DailyNotificationConfig,
  DolmusStopRecord,
  EventApplication,
  FormReplyMessage,
  GalleryPhoto,
  ImportantPhone,
  JobApplicationRecord,
  LugatEntry,
  MemberRecord,
  NavTab,
  NotificationPoolItem,
  OfficialInstitutionRecord,
  OrderRecord,
  PaymentMethod,
  PrayerLocationState,
  PromoSlide,
  ReportRecord,
  ScheduledNotificationRecord,
  ServicePanelTab,
  SocialMediaConfig,
  StoreProduct,
  SurveyPollRecord,
  UserSession,
  VillageIssueRecord,
  VolunteerApplication,
  YouTubeConfig,
} from './types/sihli';
import { initNativeSystemBars, syncSystemStatusBar } from './utils/mobileSystem';
import {
  cancelNativeScheduledNotification,
  dispatchPhoneNotification,
  registerNotificationServiceWorker,
  requestPhoneNotificationPermission,
  syncDailyNotificationsWithDevice,
  syncScheduledNotificationsWithDevice,
  syncWatchedPendingMemberWithSW,
} from './utils/phoneNotifications';
import {
  buildUpcomingDailyNotifications,
  getIstanbulDateParts,
  normalizeDailyNotificationConfig,
  normalizeNotificationPool,
} from './utils/dailyNotifications';
import { AppShell } from './components/layout/AppShell';
import { AuthView } from './components/views/AuthView';
import { HomeView } from './components/views/HomeView';
import { ServicesView } from './components/views/ServicesView';
import { StoreView } from './components/views/StoreView';
import { AnnouncementsView } from './components/views/AnnouncementsView';
import { ProfileView } from './components/views/ProfileView';
import { DashboardView } from './components/views/DashboardView';
import { AnnouncementDetailModal } from './components/announcements/AnnouncementCard';
import { CreateSheetModal, type SheetMode } from './components/modals/CreateSheetModal';
import { CartModal, NotificationsModal } from './components/modals/CartAndNotificationsModal';
import { GlobalSearchModal } from './components/modals/GlobalSearchModal';
import { Capacitor } from '@capacitor/core';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, FIREBASE_PROJECT_INFO, sanitizeFirestoreId } from './firebase';
import { getActiveAuthToken } from './services/sihliApi';
import {
  checkIsFirebaseAdmin,
  clearBackendSessionToken,
  deleteCollectionDoc,
  deleteMemberAccountRemote,
  ensureBackendSessionFromFirebaseUser,
  fetchMemberStatus,
  saveAppSettingDoc,
  saveCollectionDoc,
  saveOrderWithMirror,
  savePublicCatalogDoc,
  seedInitialFirestoreData,
  signInAdminWithGoogle,
  type GoogleAuthAttemptResult,
  type RemoteSaveResult,
  subscribePublicCollections,
  syncMemberProfileSelf,
  syncMemberReadAnnouncements,
  triggerImmediatePublicSync,
  updateAnnouncementRepliesInFirestore,
  updateMemberPasswordRemote,
  updateMemberStatusByAdmin,
  updateOrderWithMirror,
  updatePostCommentsInFirestore,
  updatePostLikesInFirestore,
  voteOnSurveyRemote,
} from './services/sihliFirestore';
import { SponsorDetailModal } from './components/modals/SponsorDetailModal';
import { WelcomeSplashView } from './components/views/WelcomeSplashView';
import { PendingApprovalView } from './components/views/PendingApprovalView';

function dedupeState<T>(prev: T, next: T): T {
  try {
    return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
  } catch {
    return next;
  }
}

function syncLocalStorageSetting(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-session-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as UserSession;
        if (parsed && parsed.fullName && parsed.phone) {
          return {
            ...parsed,
            avatar: resolveLocalAssetUrl(parsed.avatar, MEMBER_AVATAR_IMAGE),
          };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  });
  const [showWelcomeSplash, setShowWelcomeSplash] = useState<boolean>(true);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('sihli-dark-mode') === 'true';
    } catch {
      return false;
    }
  });
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-notifications-enabled-v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeServiceTab, setActiveServiceTab] = useState<ServicePanelTab>('job-applications');
  const [serviceViewMode, setServiceViewMode] = useState<'menu' | 'detail'>('menu');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);

  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  useEffect(() => {
    syncSystemStatusBar(isDark);
    try {
      window.localStorage.setItem('sihli-dark-mode', String(isDark));
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    return initNativeSystemBars(() => isDarkRef.current);
  }, []);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem('sihli-session-v1', JSON.stringify(session));
      } else {
        window.localStorage.removeItem('sihli-session-v1');
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  useEffect(() => {
    if (notificationsEnabled) {
      requestPhoneNotificationPermission().catch(() => undefined);
    }
  }, [notificationsEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-notifications-enabled-v1', String(notificationsEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [notificationsEnabled]);

  const toggleDarkMode = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  const handleToggleNotificationsEnabled = useCallback(() => {
    setNotificationsEnabled((prev) => {
      const next = !prev;
      if (next) {
        requestPhoneNotificationPermission().catch(() => undefined);
        setToastMessage('Telefon ve uygulama bildirimleri açıldı.');
      } else {
        setToastMessage('Telefon ve kilit ekranı bildirimleri kapatıldı.');
      }
      return next;
    });
  }, []);

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() =>
    sortAnnouncementsNewestFirst(INITIAL_ANNOUNCEMENTS)
  );
  const [eventApplications, setEventApplications] = useState<EventApplication[]>(
    INITIAL_EVENT_APPLICATIONS
  );
  const [jobApplications, setJobApplications] = useState<JobApplicationRecord[]>(
    INITIAL_JOB_APPLICATIONS
  );
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>(
    INITIAL_CONTACT_MESSAGES
  );
  const [volunteers, setVolunteers] = useState<VolunteerApplication[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-volunteers-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as VolunteerApplication[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_VOLUNTEERS;
  });
  const [volunteerAreas, setVolunteerAreas] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-volunteer-areas-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_VOLUNTEER_AREAS;
  });
  const [aidRequests, setAidRequests] = useState<AidRequestRecord[]>(INITIAL_AID_REQUESTS);
  const [busSchedules, setBusSchedules] = useState<BusScheduleRow[]>(INITIAL_BUS_SCHEDULES);
  const [dolmusStops, setDolmusStops] = useState<DolmusStopRecord[]>(INITIAL_DOLMUS_STOPS);
  const [promoSlides, setPromoSlides] = useState<PromoSlide[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-promo-slides-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as PromoSlide[];
        if (Array.isArray(parsed)) {
          return parsed.map((slide) => ({
            ...slide,
            image: resolveLocalAssetUrl(slide.image, HERO_MOUNTAIN_IMAGE),
            published: slide.published !== false,
          }));
        }
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_PROMO_SLIDES;
  });
  const [adBanners, setAdBanners] = useState<AdBannerItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-ad-banners-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as AdBannerItem[];
        if (Array.isArray(parsed)) {
          return sortSponsorsMainFirst(
            parsed.map((ad) => ({
              ...ad,
              logoImage: ad.logoImage ? resolveLocalAssetUrl(ad.logoImage) : undefined,
              backgroundImage: resolveLocalAssetUrl(ad.backgroundImage, HERO_MOUNTAIN_IMAGE),
            }))
          );
        }
      }
    } catch {
      // Ignore storage errors
    }
    return sortSponsorsMainFirst(INITIAL_AD_BANNERS);
  });
  const [officialInstitutions, setOfficialInstitutions] = useState<OfficialInstitutionRecord[]>(() =>
    sortOfficialInstitutions(INITIAL_OFFICIAL_INSTITUTIONS)
  );
  const [surveys, setSurveys] = useState<SurveyPollRecord[]>(INITIAL_SURVEYS);
  const [villageIssues, setVillageIssues] = useState<VillageIssueRecord[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>(INITIAL_POSTS);
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhoto[]>(INITIAL_GALLERY_PHOTOS);
  const [lugatEntries, setLugatEntries] = useState<LugatEntry[]>(INITIAL_LUGAT);
  const [cultureStories, setCultureStories] = useState<CultureStory[]>(CULTURE_STORIES);
  const [aboutConfig, setAboutConfig] = useState<AboutConfig>(INITIAL_ABOUT_CONFIG);
  const [importantPhones, setImportantPhones] = useState<ImportantPhone[]>(IMPORTANT_PHONES);
  const [prayerLocation, setPrayerLocation] = useState<PrayerLocationState>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-prayer-location-v2');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PrayerLocationState>;
        if (parsed.province && parsed.district) {
          return {
            province: parsed.province,
            district: parsed.district,
            updatedAt: parsed.updatedAt || formatTurkishTimestamp(new Date()),
          };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return {
      province: 'Adana',
      district: 'Pozantı',
      updatedAt: formatTurkishTimestamp(new Date()),
    };
  });
  const [products, setProducts] = useState<StoreProduct[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [members, setMembers] = useState<MemberRecord[]>(INITIAL_MEMBERS);
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-notifications-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as AppNotification[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_NOTIFICATIONS;
  });
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-read-announcements-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [scheduledNotifications, setScheduledNotifications] = useState<
    ScheduledNotificationRecord[]
  >(() => {
    try {
      const saved = window.localStorage.getItem('sihli-scheduled-notifications-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as ScheduledNotificationRecord[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [youtubeConfig, setYoutubeConfig] = useState<YouTubeConfig>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-youtube-config-v2');
      if (saved) {
        return { ...DEFAULT_YOUTUBE_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_YOUTUBE_CONFIG;
  });
  const [socialMedia, setSocialMedia] = useState<SocialMediaConfig>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-social-media-v1');
      if (saved) {
        return { ...DEFAULT_SOCIAL_MEDIA_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_SOCIAL_MEDIA_CONFIG;
  });
  const [boardMembers, setBoardMembers] = useState<BoardMember[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-board-members-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as BoardMember[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return BOARD_MEMBERS.map((b, i) => ({ ...b, id: b.id || `bm-${i + 1}` }));
  });
  const [bankTransferInfo, setBankTransferInfo] = useState<BankTransferConfig>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-bank-transfer-v1');
      if (saved) {
        return { ...ASSOCIATION_BANK_INFO, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return ASSOCIATION_BANK_INFO;
  });
  const [blockedUsers, setBlockedUsers] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-blocked-users-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [reports, setReports] = useState<ReportRecord[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-reports-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as ReportRecord[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementItem | null>(null);
  const [selectedSponsor, setSelectedSponsor] = useState<AdBannerItem | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createDefaultMode, setCreateDefaultMode] = useState<SheetMode>('post');
  const [createPhotoOnly, setCreatePhotoOnly] = useState(false);
  const [createInitialWeddingDate, setCreateInitialWeddingDate] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);
  const [dailyNotificationConfig, setDailyNotificationConfig] = useState<DailyNotificationConfig>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-daily-notif-config-v1');
      if (saved) {
        return normalizeDailyNotificationConfig(JSON.parse(saved) as Partial<DailyNotificationConfig>);
      }
    } catch {
      // Ignore storage errors
    }
    return normalizeDailyNotificationConfig(null, getIstanbulDateParts().dayNumber);
  });
  const [notificationPool, setNotificationPool] = useState<NotificationPoolItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('sihli-notification-pool-v1');
      if (saved) {
        return normalizeNotificationPool(JSON.parse(saved));
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const dispatchedNotifIdsRef = useRef<Set<string>>((() => {
    const initial = new Set<string>(INITIAL_NOTIFICATIONS.map((n) => n.id));
    try {
      const saved = window.localStorage.getItem('sihli-dispatched-notif-ids-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed)) parsed.forEach((id) => initial.add(id));
      }
    } catch {
      // Ignore storage errors
    }
    return initial;
  })());
  const pendingNotificationTargetRef = useRef<{ tab: NavTab; serviceTab?: ServicePanelTab } | null>(
    null
  );

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-notifications-v1', JSON.stringify(notifications));
    } catch {
      // Ignore storage errors
    }
  }, [notifications]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'sihli-read-announcements-v1',
        JSON.stringify(readAnnouncementIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [readAnnouncementIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-volunteers-v1', JSON.stringify(volunteers));
    } catch {
      // Ignore storage errors
    }
  }, [volunteers]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-volunteer-areas-v1', JSON.stringify(volunteerAreas));
    } catch {
      // Ignore storage errors
    }
  }, [volunteerAreas]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-promo-slides-v1', JSON.stringify(promoSlides));
    } catch {
      // Ignore storage errors
    }
  }, [promoSlides]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-ad-banners-v1', JSON.stringify(adBanners));
    } catch {
      // Ignore storage errors
    }
  }, [adBanners]);

  // Dispatch every newly pushed notification to phone notification shade & lock screen
  useEffect(() => {
    const unseen = notifications.filter((n) => !dispatchedNotifIdsRef.current.has(n.id));
    if (unseen.length === 0) return;

    for (const item of unseen) {
      dispatchedNotifIdsRef.current.add(item.id);

      const isTargetedToOther = (() => {
        if (!session) return false;
        if (item.targetTab === 'dashboard' && session.role !== 'admin') return true;
        if (!item.recipientPhone && !item.recipientMemberId) return false;
        const recDigits = (item.recipientPhone || '').replace(/\D/g, '');
        const sesDigits = session.phone.replace(/\D/g, '');
        return Boolean(recDigits && sesDigits && recDigits !== sesDigits);
      })();

      if (notificationsEnabled && !isTargetedToOther) {
        dispatchPhoneNotification({
          id: item.id,
          title: item.title,
          body: item.detail,
          targetTab: item.targetTab,
          targetServiceTab: item.targetServiceTab,
        }).catch(() => undefined);
      }
    }

    try {
      const latestIds = Array.from(dispatchedNotifIdsRef.current).slice(-250);
      window.localStorage.setItem('sihli-dispatched-notif-ids-v1', JSON.stringify(latestIds));
    } catch {
      // Ignore storage errors
    }
  }, [notifications, session, notificationsEnabled]);

  // Persist & sync scheduled notifications with Service Worker and Android AlarmManager
  useEffect(() => {
    try {
      window.localStorage.setItem(
        'sihli-scheduled-notifications-v1',
        JSON.stringify(scheduledNotifications)
      );
    } catch {
      // Ignore storage errors
    }
    syncScheduledNotificationsWithDevice(
      notificationsEnabled ? scheduledNotifications : []
    ).catch(() => undefined);
  }, [scheduledNotifications, notificationsEnabled]);

  // Persist & sync automated daily & pool notifications for closed-app delivery
  useEffect(() => {
    try {
      window.localStorage.setItem(
        'sihli-daily-notif-config-v1',
        JSON.stringify(dailyNotificationConfig)
      );
      window.localStorage.setItem(
        'sihli-notification-pool-v1',
        JSON.stringify(notificationPool)
      );
    } catch {
      // Ignore storage errors
    }
    const upcomingDaily = notificationsEnabled
      ? buildUpcomingDailyNotifications(
          lugatEntries,
          dailyNotificationConfig,
          7,
          Date.now(),
          notificationPool
        )
      : [];
    syncDailyNotificationsWithDevice(upcomingDaily).catch(() => undefined);
  }, [dailyNotificationConfig, lugatEntries, notificationPool, notificationsEnabled]);

  // Foreground ticker so daily slots trigger promptly when due while app is open
  useEffect(() => {
    if (!dailyNotificationConfig.enabled) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void seedInitialFirestoreData();
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [dailyNotificationConfig.enabled]);

  const triggeredScheduledIdsRef = useRef<Set<string>>(new Set());

  // Background ticker to deliver scheduled notifications when due
  useEffect(() => {
    const canPersistScheduled = Boolean(isFirebaseAdmin || session?.role === 'admin');
    const checkDue = () => {
      const now = Date.now();
      const due = scheduledNotifications.filter((item) => {
        if (item.status !== 'Bekliyor' || triggeredScheduledIdsRef.current.has(item.id)) {
          return false;
        }
        const ts = Date.parse(item.scheduledForIso);
        return Number.isFinite(ts) && ts <= now;
      });
      if (due.length === 0) return;

      const sentLabel = formatTurkishTimestamp(new Date());
      const dueIds = new Set(due.map((d) => d.id));
      due.forEach((d) => triggeredScheduledIdsRef.current.add(d.id));

      setScheduledNotifications((prev) =>
        prev.map((item) =>
          dueIds.has(item.id)
            ? { ...item, status: 'Gönderildi', sentAt: sentLabel }
            : item
        )
      );

      const newNotifs: AppNotification[] = due.map((d) => ({
        id: `not-sched-${d.id}`,
        title: d.title,
        detail: d.detail,
        timeLabel: 'Şimdi',
        read: false,
        targetTab: d.targetTab,
        isBroadcast: d.targetTab !== 'dashboard',
      }));

      setNotifications((prev) => {
        const existingIds = new Set(prev.map((n) => n.id));
        const toAdd = newNotifs.filter((n) => !existingIds.has(n.id));
        return toAdd.length > 0 ? [...toAdd, ...prev] : prev;
      });

      if (canPersistScheduled) {
        due.forEach((item, idx) => {
          void saveCollectionDoc('scheduledNotifications', item.id, {
            ...(item as unknown as Record<string, unknown>),
            status: 'Gönderildi',
            sentAt: sentLabel,
          });
          const notif = newNotifs[idx];
          if (notif) {
            void saveCollectionDoc(
              'notifications',
              notif.id,
              notif as unknown as Record<string, unknown>
            );
          }
        });
      }

      setToastMessage(`Zamanlanmış bildirim yayınlandı: ${due[0].title}`);
    };

    checkDue();
    const timer = window.setInterval(checkDue, 8000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkDue();
    };
    window.addEventListener('focus', checkDue);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkDue);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isFirebaseAdmin, scheduledNotifications, session?.role]);

  useEffect(() => {
    if (!session || (session.role !== 'admin' && session.status === 'Onay Bekliyor')) return;
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [session]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const reportSaveFailure = useCallback(
    (res: RemoteSaveResult, fallbackMessage = 'Değişiklik veritabanına kaydedilemedi. Lütfen tekrar deneyin.') => {
      if (res.status === 401 || res.status === 403) {
        showToast(
          'Oturum süreniz dolmuş veya yönetici yetkisi doğrulanamadı. Lütfen çıkış yapıp tekrar giriş yapın.'
        );
        return;
      }
      showToast(res.error || fallbackMessage);
    },
    [showToast]
  );

  const startupSessionCheckedRef = useRef(false);
  useEffect(() => {
    if (startupSessionCheckedRef.current) return;
    startupSessionCheckedRef.current = true;
    if (!session || Capacitor.isNativePlatform()) return;

    let cancelled = false;
    void (async () => {
      let token = await getActiveAuthToken();
      if (!token && auth.currentUser) {
        const recovered = await ensureBackendSessionFromFirebaseUser(false);
        if (recovered) {
          token = await getActiveAuthToken();
        }
      }
      if (cancelled || token) return;
      clearBackendSessionToken();
      setSession(null);
      showToast('Oturum güvenliği yenilendi. Değişikliklerin kaydedilmesi için lütfen tekrar giriş yapın.');
    })();
    return () => {
      cancelled = true;
    };
  }, [session, showToast]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleNavigate = useCallback(
    (tab: NavTab, serviceTab?: ServicePanelTab) => {
      if (tab === 'dashboard' && session?.role !== 'admin') {
        showToast('Bu alana yalnızca Dernek Yöneticisi erişebilir.');
        return;
      }
      if (tab === 'reservations') {
        setActiveTab('services');
        setActiveServiceTab('reservations');
        setServiceViewMode('detail');
      } else {
        setActiveTab(tab);
        if (tab === 'services') {
          if (serviceTab) {
            setActiveServiceTab(serviceTab);
            setServiceViewMode('detail');
          } else {
            setServiceViewMode('menu');
          }
        }
      }
      triggerImmediatePublicSync();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [session?.role, showToast]
  );

  const handleOpenPhotoShare = useCallback(() => {
    setCreateDefaultMode('post');
    setCreatePhotoOnly(true);
    setCreateInitialWeddingDate('');
    setCreateModalOpen(true);
  }, []);

  const handleOpenSubmission = useCallback(
    (mode: 'wedding' | 'job' | 'volunteer', preselectedDate?: string) => {
      setCreateDefaultMode(mode);
      setCreatePhotoOnly(false);
      setCreateInitialWeddingDate(mode === 'wedding' ? preselectedDate || '' : '');
      setCreateModalOpen(true);
    },
    []
  );

  const handleLoginSuccess = useCallback(
    (
      newSession: UserSession,
      targetTab?: 'home' | 'dashboard',
      remoteReadAnnouncementIds?: string[]
    ) => {
      const formattedFullName = formatPersonName(newSession.fullName);
      setSession({
        ...newSession,
        fullName: formattedFullName,
        firstName: newSession.firstName ? formatPersonName(newSession.firstName) : undefined,
        lastName: newSession.lastName ? formatPersonName(newSession.lastName) : undefined,
      });
      if (Array.isArray(remoteReadAnnouncementIds)) {
        setReadAnnouncementIds(remoteReadAnnouncementIds);
      }
      const queued = pendingNotificationTargetRef.current;
      pendingNotificationTargetRef.current = null;
      const queuedTab = queued?.tab;
      const resolvedTab =
        queuedTab && !(queuedTab === 'dashboard' && newSession.role !== 'admin')
          ? queuedTab === 'reservations'
            ? 'services'
            : queuedTab
          : newSession.role === 'admin'
            ? targetTab || 'dashboard'
            : 'home';
      if (queuedTab === 'reservations') {
        setActiveServiceTab('reservations');
        setServiceViewMode('detail');
      } else if (queuedTab === 'services' && queued?.serviceTab) {
        setActiveServiceTab(queued.serviceTab);
        setServiceViewMode('detail');
      }
      setActiveTab(resolvedTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleRegisterMember = useCallback(
    (newMember: MemberRecord) => {
      setMembers((prev) => [newMember, ...prev.filter((m) => m.id !== newMember.id)]);
      setReadAnnouncementIds([]);
      showToast('Üyelik kaydınız oluşturuldu. Yönetici tarafından onay bekleniyor.');
    },
    [showToast]
  );

  const handleUpdateAvatar = useCallback(
    (avatarDataUrl: string) => {
      if (session?.authKey) {
        void syncMemberProfileSelf(session.authKey, { avatar: avatarDataUrl });
      }
      setSession((prev) => {
        if (!prev) return prev;
        setMembers((memPrev) =>
          memPrev.map((m) =>
            m.fullName.toLowerCase() === prev.fullName.toLowerCase()
              ? { ...m, avatar: avatarDataUrl }
              : m
          )
        );
        return { ...prev, avatar: avatarDataUrl };
      });
      showToast('Profil fotoğrafınız güncellendi.');
    },
    [session?.authKey, showToast]
  );

  const handleLogout = useCallback(() => {
    clearBackendSessionToken();
    setFirebaseUser(null);
    setIsFirebaseAdmin(false);
    void signOut(auth).catch(() => undefined);
    setSession(null);
    setActiveTab('home');
    setSearchModalOpen(false);
    setCartModalOpen(false);
    setNotificationsModalOpen(false);
    setSelectedSponsor(null);
  }, []);

  const handleRefreshPendingStatus = useCallback(async () => {
    if (!session) return null;
    let nextStatus: 'Aktif' | 'Onaylandı' | 'Onay Bekliyor' | null = null;
    if (session.memberId) {
      nextStatus = await fetchMemberStatus(session.memberId);
    }
    if (!nextStatus) {
      const sDigits = session.phone.replace(/\D/g, '');
      const localMatch = members.find(
        (m) =>
          (session.memberId && m.id === session.memberId) ||
          (sDigits && m.phone.replace(/\D/g, '') === sDigits)
      );
      if (localMatch) nextStatus = localMatch.status;
    }

    if (nextStatus === 'Aktif' || nextStatus === 'Onaylandı') {
      setSession((prev) => (prev ? { ...prev, status: nextStatus! } : prev));
      if (session.memberId) {
        setMembers((prev) =>
          prev.map((m) => (m.id === session.memberId ? { ...m, status: nextStatus! } : m))
        );
      }
      showToast('Üyeliğiniz yönetici tarafından onaylandı! Şıhlı topluluğuna hoş geldiniz.');
    } else {
      showToast('Üyeliğiniz hâlâ yönetici tarafından onay bekliyor.');
    }
    return nextStatus;
  }, [members, session, showToast]);

  const wasPendingApprovalRef = useRef(false);
  useEffect(() => {
    const isPending = Boolean(
      session && session.role !== 'admin' && session.status === 'Onay Bekliyor'
    );

    if (isPending && session?.memberId) {
      try {
        window.localStorage.setItem('sihli-pending-member-id', session.memberId);
      } catch {
        // Ignore storage errors
      }
      void syncWatchedPendingMemberWithSW({
        memberId: session.memberId,
        memberName: session.fullName,
        projectId: FIREBASE_PROJECT_INFO.projectId,
        databaseId: FIREBASE_PROJECT_INFO.databaseId,
      });
    } else {
      void syncWatchedPendingMemberWithSW(null);
    }

    let wasPendingAcrossRestart = false;
    try {
      const pendingMemId = window.localStorage.getItem('sihli-pending-member-id');
      if (pendingMemId && session?.memberId && pendingMemId === session.memberId) {
        wasPendingAcrossRestart = true;
      }
    } catch {
      // Ignore storage errors
    }

    if (
      (wasPendingApprovalRef.current || wasPendingAcrossRestart) &&
      session &&
      session.role !== 'admin' &&
      (session.status === 'Aktif' || session.status === 'Onaylandı')
    ) {
      try {
        window.localStorage.removeItem('sihli-pending-member-id');
      } catch {
        // Ignore storage errors
      }
      const approvalNotifId = `member-approved-${session.memberId || Date.now()}`;
      setNotifications((prev) =>
        prev.some((n) => n.id === approvalNotifId)
          ? prev
          : [
              {
                id: approvalNotifId,
                title: 'Üyeliğiniz Onaylandı!',
                detail: `${formatPersonName(
                  session.fullName
                )}, Şıhlı Yardımlaşma ve Dayanışma Derneği üyeliğiniz yönetici tarafından onaylandı.`,
                timeLabel: 'Şimdi',
                read: false,
                targetTab: 'home',
                recipientMemberId: session.memberId,
                recipientPhone: session.phone,
                isBroadcast: false,
              },
              ...prev,
            ]
      );
      if (notificationsEnabled) {
        void dispatchPhoneNotification({
          id: approvalNotifId,
          title: 'Üyeliğiniz Onaylandı!',
          body: `${formatPersonName(
            session.fullName
          )}, Şıhlı Yardımlaşma ve Dayanışma Derneği üyeliğiniz yönetici tarafından onaylandı.`,
          targetTab: 'home',
        });
      }
      showToast('Üyeliğiniz yönetici tarafından onaylandı! Şıhlı topluluğuna hoş geldiniz.');
    }
    wasPendingApprovalRef.current = isPending;
  }, [notificationsEnabled, session, showToast]);

  const handleVerifyFirebaseAdmin = useCallback(async (): Promise<GoogleAuthAttemptResult> => {
    const res = await signInAdminWithGoogle();
    if (!res.ok) {
      showToast(res.error || 'Google doğrulaması tamamlanamadı.');
      return res;
    }
    showToast('Google Yönetici doğrulaması başarılı! Canlı veritabanı bağlandı.');
    return res;
  }, [showToast]);

  // Firebase Auth listener & automatic seed when Admin connects
  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      const adminOk = await checkIsFirebaseAdmin(user);
      setIsFirebaseAdmin(adminOk);
      if (adminOk) {
        await ensureBackendSessionFromFirebaseUser(false);
        void seedInitialFirestoreData();
        triggerImmediatePublicSync();
      }
    });
  }, []);

  const effectiveAdmin = Boolean(isFirebaseAdmin || session?.role === 'admin');

  // Cloud SQL live subscriptions (public catalogs + admin/member scoped sync)
  useEffect(() => {
    return subscribePublicCollections(effectiveAdmin, {
      onAnnouncements: (items) => {
        const sorted = sortAnnouncementsNewestFirst(items);
        setAnnouncements((prev) => dedupeState(prev, sorted));
      },
      onPosts: (items) =>
        setPosts((prev) => {
          const likedIds = new Set(prev.filter((p) => p.likedByMe).map((p) => p.id));
          const next = items.map((p) => ({
            ...p,
            likedByMe: likedIds.has(p.id) || Boolean(p.likedByMe),
          }));
          return dedupeState(prev, next);
        }),
      onProducts: (items) => setProducts((prev) => dedupeState(prev, items)),
      onPromoSlides: (items) => {
        const next = items.map((slide) => ({
          ...slide,
          image: resolveLocalAssetUrl(slide.image, HERO_MOUNTAIN_IMAGE),
          published: slide.published !== false,
        }));
        setPromoSlides((prev) => dedupeState(prev, next));
      },
      onAdBanners: (items) => {
        const next = sortSponsorsMainFirst(
          items.map((ad) => ({
            ...ad,
            logoImage: ad.logoImage ? resolveLocalAssetUrl(ad.logoImage) : undefined,
            backgroundImage: resolveLocalAssetUrl(ad.backgroundImage, HERO_MOUNTAIN_IMAGE),
          }))
        );
        setAdBanners((prev) => dedupeState(prev, next));
      },
      onOfficialInstitutions: (items) => {
        const sorted = sortOfficialInstitutions(items);
        setOfficialInstitutions((prev) => dedupeState(prev, sorted));
      },
      onSurveys: (items) => setSurveys((prev) => dedupeState(prev, items)),
      onVillageIssues: (items) => setVillageIssues((prev) => dedupeState(prev, items)),
      onBusSchedules: (items) => setBusSchedules((prev) => dedupeState(prev, items)),
      onDolmusStops: (items) => setDolmusStops((prev) => dedupeState(prev, items)),
      onBoardMembers: (items) => setBoardMembers((prev) => dedupeState(prev, items)),
      onImportantPhones: (items) => setImportantPhones((prev) => dedupeState(prev, items)),
      onCultureStories: (items) => setCultureStories((prev) => dedupeState(prev, items)),
      onGalleryPhotos: (items) => setGalleryPhotos((prev) => dedupeState(prev, items)),
      onLugatEntries: (items) => setLugatEntries((prev) => dedupeState(prev, items)),
      onNotifications: (items) =>
        setNotifications((prev) => {
          const readMap = new Map(prev.map((n) => [n.id, n.read]));
          const next = items.map((n) => ({ ...n, read: readMap.get(n.id) ?? Boolean(n.read) }));
          return dedupeState(prev, next);
        }),
      onAboutConfig: (cfg) => setAboutConfig((prev) => dedupeState(prev, cfg)),
      onYoutubeConfig: (cfg) => {
        syncLocalStorageSetting('sihli-youtube-config-v2', cfg);
        setYoutubeConfig((prev) => dedupeState(prev, cfg));
      },
      onSocialMedia: (cfg) => {
        syncLocalStorageSetting('sihli-social-media-v1', cfg);
        setSocialMedia((prev) => dedupeState(prev, cfg));
      },
      onBankTransferInfo: (cfg) => {
        syncLocalStorageSetting('sihli-bank-transfer-v1', cfg);
        setBankTransferInfo((prev) => dedupeState(prev, cfg));
      },
      onVolunteerAreas: (areas) => setVolunteerAreas((prev) => dedupeState(prev, areas)),
      onDailyNotificationConfig: (cfg) => {
        const normalized = normalizeDailyNotificationConfig(cfg);
        syncLocalStorageSetting('sihli-daily-notif-config-v1', normalized);
        setDailyNotificationConfig((prev) => dedupeState(prev, normalized));
      },
      onNotificationPool: (items) => {
        const normalized = normalizeNotificationPool(items);
        syncLocalStorageSetting('sihli-notification-pool-v1', normalized);
        setNotificationPool((prev) => dedupeState(prev, normalized));
      },
      onMembers: (items) => setMembers((prev) => dedupeState(prev, items)),
      onOrders: (items) => setOrders((prev) => dedupeState(prev, items)),
      onEventApplications: (items) => setEventApplications((prev) => dedupeState(prev, items)),
      onJobApplications: (items) => setJobApplications((prev) => dedupeState(prev, items)),
      onContactMessages: (items) => setContactMessages((prev) => dedupeState(prev, items)),
      onAidRequests: (items) => setAidRequests((prev) => dedupeState(prev, items)),
      onVolunteers: (items) => setVolunteers((prev) => dedupeState(prev, items)),
      onReports: (items) => setReports((prev) => dedupeState(prev, items)),
      onScheduledNotifications: (items) =>
        setScheduledNotifications((prev) => dedupeState(prev, items)),
      onMemberSelf: (member) => {
        setSession((prev) => {
          if (!prev || prev.memberId !== member.id) return prev;
          if (
            prev.status === member.status &&
            prev.fullName === member.fullName &&
            prev.phone === member.phone &&
            prev.neighborhood === member.neighborhood
          ) {
            return prev;
          }
          return {
            ...prev,
            status: member.status,
            fullName: member.fullName,
            phone: member.phone,
            neighborhood: member.neighborhood,
            villageAddress: member.villageAddress,
            adanaAddress: member.adanaAddress,
            avatar: member.avatar || prev.avatar,
          };
        });
        if (Array.isArray(member.readAnnouncementIds)) {
          const ids = member.readAnnouncementIds;
          setReadAnnouncementIds((prev) => {
            if (prev.length === ids.length && prev.every((v, i) => v === ids[i])) return prev;
            return ids;
          });
        }
      },
    });
  }, [effectiveAdmin, session?.memberId]);

  // Member-scoped visibility-aware polling for approval status
  useEffect(() => {
    const memberId = session?.memberId;
    if (!memberId || session?.role === 'admin') return;

    let cancelled = false;
    const pollStatus = async () => {
      if (cancelled) return;
      const nextStatus = await fetchMemberStatus(memberId);
      if (cancelled || !nextStatus) return;
      setSession((prev) =>
        prev && prev.status !== nextStatus ? { ...prev, status: nextStatus } : prev
      );
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId && m.status !== nextStatus ? { ...m, status: nextStatus } : m))
      );
    };

    void pollStatus();
    const intervalMs = session.status === 'Onay Bekliyor' ? 5000 : 15000;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollStatus();
      }
    }, intervalMs);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void pollStatus();
      }
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [session?.memberId, session?.role, session?.status]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-board-members-v1', JSON.stringify(boardMembers));
    } catch {
      // Ignore storage errors
    }
  }, [boardMembers]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-bank-transfer-v1', JSON.stringify(bankTransferInfo));
    } catch {
      // Ignore storage errors
    }
  }, [bankTransferInfo]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-blocked-users-v1', JSON.stringify(blockedUsers));
    } catch {
      // Ignore storage errors
    }
  }, [blockedUsers]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sihli-reports-v1', JSON.stringify(reports));
    } catch {
      // Ignore storage errors
    }
  }, [reports]);

  const handleUpdatePassword = useCallback(
    async (currentPass: string, newPass: string): Promise<{ ok: boolean; message: string }> => {
      if (!session) return { ok: false, message: 'Aktif oturum bulunamadı.' };
      if (newPass.trim().length < 6) {
        return { ok: false, message: 'Yeni şifre en az 6 karakter olmalıdır.' };
      }
      const res = await updateMemberPasswordRemote(currentPass, newPass);
      if (!res.ok) {
        return { ok: false, message: res.message };
      }
      if (res.authKey) {
        setSession((prev) => (prev ? { ...prev, authKey: res.authKey } : prev));
      }
      showToast(res.message);
      return { ok: true, message: res.message };
    },
    [session, showToast]
  );

  const handleDeleteAccount = useCallback(() => {
    if (!session) return;
    const sDigits = session.phone.replace(/\D/g, '');
    setMembers((prev) =>
      prev.filter(
        (m) =>
          !(
            (sDigits && m.phone.replace(/\D/g, '') === sDigits) ||
            m.fullName.toLowerCase() === session.fullName.toLowerCase()
          )
      )
    );
    void deleteMemberAccountRemote();
    handleLogout();
    showToast('Hesabınız ve kişisel profil kaydınız kalıcı olarak silindi.');
  }, [handleLogout, session, showToast]);

  const handleAddBoardMember = useCallback(
    async (member: Omit<BoardMember, 'id'>) => {
      const prevBoard = boardMembers;
      const entry: BoardMember = { ...member, id: `bm-${Date.now()}` };
      setBoardMembers((prev) => [...prev, entry]);
      const res = await savePublicCatalogDoc(
        'boardMembers',
        entry.id!,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setBoardMembers(prevBoard);
        reportSaveFailure(res);
        return;
      }
      showToast(`${member.name} yönetim kuruluna eklendi.`);
    },
    [boardMembers, reportSaveFailure, showToast]
  );

  const handleUpdateBoardMember = useCallback(
    async (updated: BoardMember) => {
      const prevBoard = boardMembers;
      const key = updated.id || updated.name;
      const docId = updated.id || sanitizeFirestoreId(updated.name);
      const nextItem: BoardMember = { ...updated, id: docId };
      setBoardMembers((prev) =>
        prev.map((b) => ((b.id || b.name) === key ? { ...b, ...nextItem } : b))
      );
      const res = await savePublicCatalogDoc(
        'boardMembers',
        docId,
        nextItem as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setBoardMembers(prevBoard);
        reportSaveFailure(res);
        return;
      }
      showToast(`${updated.name} yönetici bilgileri güncellendi.`);
    },
    [boardMembers, reportSaveFailure, showToast]
  );

  const handleDeleteBoardMember = useCallback(
    async (idOrName: string) => {
      const prevBoard = boardMembers;
      const target = boardMembers.find((b) => (b.id || b.name) === idOrName);
      setBoardMembers((prev) => prev.filter((b) => (b.id || b.name) !== idOrName));
      const docId = target?.id || (idOrName.startsWith('bm-') ? idOrName : '');
      if (docId) {
        const res = await deleteCollectionDoc('boardMembers', docId);
        if (!res.ok) {
          setBoardMembers(prevBoard);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Yönetici kaydı silindi.');
    },
    [boardMembers, reportSaveFailure, showToast]
  );

  const handleUpdateBankTransferInfo = useCallback(
    async (next: BankTransferConfig): Promise<boolean> => {
      const prevInfo = bankTransferInfo;
      setBankTransferInfo(next);
      syncLocalStorageSetting('sihli-bank-transfer-v1', next);
      const res = await saveAppSettingDoc(
        'bankTransferInfo',
        next as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setBankTransferInfo(prevInfo);
        syncLocalStorageSetting('sihli-bank-transfer-v1', prevInfo);
        reportSaveFailure(res);
        return false;
      }
      showToast('Havale / EFT banka hesap bilgileri güncellendi.');
      return true;
    },
    [bankTransferInfo, reportSaveFailure, showToast]
  );

  const handleBlockUser = useCallback(
    (authorName: string) => {
      const clean = authorName.trim();
      if (!clean) return;
      setBlockedUsers((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
      showToast(`${clean} engellendi. Paylaşımları ve yorumları artık gizlenecek.`);
    },
    [showToast]
  );

  const handleUnblockUser = useCallback(
    (authorName: string) => {
      setBlockedUsers((prev) => prev.filter((name) => name !== authorName));
      showToast(`${authorName} engeli kaldırıldı.`);
    },
    [showToast]
  );

  const handleReportContent = useCallback(
    (payload: {
      targetType: 'post' | 'comment';
      targetId: string;
      postId?: string;
      targetAuthor: string;
      targetContent: string;
      reason: string;
    }) => {
      const record: ReportRecord = {
        id: `rep-${Date.now()}`,
        ...payload,
        reportedBy: session?.fullName || 'Üye',
        createdAt: formatTurkishTimestamp(new Date()),
        status: 'İnceleniyor',
      };
      setReports((prev) => [record, ...prev]);
      void saveCollectionDoc('reports', record.id, record as unknown as Record<string, unknown>);
      showToast('Şikayetiniz yönetici incelemesine iletildi.');
    },
    [session, showToast]
  );

  const handleResolveReport = useCallback(
    async (reportId: string) => {
      const prevReports = reports;
      const target = reports.find((r) => r.id === reportId);
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: 'Çözüldü' } : r))
      );
      if (target) {
        const res = await saveCollectionDoc('reports', reportId, { ...target, status: 'Çözüldü' });
        if (!res.ok) {
          setReports(prevReports);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Şikayet kaydı çözüldü olarak işaretlendi.');
    },
    [reportSaveFailure, reports, showToast]
  );

  const handleDeleteReport = useCallback(
    async (reportId: string) => {
      const prevReports = reports;
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      const res = await deleteCollectionDoc('reports', reportId);
      if (!res.ok) {
        setReports(prevReports);
        reportSaveFailure(res);
        return;
      }
      showToast('Şikayet kaydı kaldırıldı.');
    },
    [reportSaveFailure, reports, showToast]
  );

  const handleUpdateYouTubeConfig = useCallback(
    async (next: YouTubeConfig): Promise<boolean> => {
      const prevCfg = youtubeConfig;
      setYoutubeConfig(next);
      syncLocalStorageSetting('sihli-youtube-config-v2', next);
      const res = await saveAppSettingDoc('youtubeConfig', next as unknown as Record<string, unknown>);
      if (!res.ok) {
        setYoutubeConfig(prevCfg);
        syncLocalStorageSetting('sihli-youtube-config-v2', prevCfg);
        reportSaveFailure(res);
        return false;
      }
      if (!next.channelUrl && !next.videoUrl) {
        showToast('YouTube kanal ve video bağlantıları kaldırıldı.');
      } else {
        showToast('YouTube kanal ve video önizlemesi güncellendi.');
      }
      return true;
    },
    [reportSaveFailure, showToast, youtubeConfig]
  );

  const handleAddProduct = useCallback(
    async (product: Omit<StoreProduct, 'id'>) => {
      const prevProducts = products;
      const entry: StoreProduct = {
        ...product,
        id: `prod-${Date.now()}`,
      };
      setProducts((prev) => [entry, ...prev]);
      const res = await savePublicCatalogDoc(
        'products',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setProducts(prevProducts);
        reportSaveFailure(res);
        return;
      }
      showToast(`${product.name} Store’a eklendi.`);
    },
    [products, reportSaveFailure, showToast]
  );

  const handleUpdateProduct = useCallback(
    async (updated: StoreProduct) => {
      const prevProducts = products;
      const prevCart = cart;
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setCart((prev) =>
        prev.map((item) => {
          if (item.product.id !== updated.id) return item;
          const validSize =
            updated.sizes && updated.sizes.length > 0
              ? item.selectedSize && updated.sizes.includes(item.selectedSize)
                ? item.selectedSize
                : updated.sizes[0]
              : undefined;
          return { ...item, product: updated, selectedSize: validSize };
        })
      );
      const res = await savePublicCatalogDoc(
        'products',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setProducts(prevProducts);
        setCart(prevCart);
        reportSaveFailure(res);
        return;
      }
      showToast(`${updated.name} bilgileri güncellendi.`);
    },
    [cart, products, reportSaveFailure, showToast]
  );

  const handleDeleteProduct = useCallback(
    async (productId: string) => {
      const prevProducts = products;
      const prevCart = cart;
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setCart((prev) => prev.filter((c) => c.product.id !== productId));
      const res = await deleteCollectionDoc('products', productId);
      if (!res.ok) {
        setProducts(prevProducts);
        setCart(prevCart);
        reportSaveFailure(res);
        return;
      }
      showToast('Ürün Store’dan kaldırıldı.');
    },
    [cart, products, reportSaveFailure, showToast]
  );

  const handleToggleProductStock = useCallback(
    async (productId: string) => {
      const prevProducts = products;
      const target = products.find((p) => p.id === productId);
      if (!target) return;
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, inStock: !p.inStock } : p))
      );
      const res = await savePublicCatalogDoc('products', productId, {
        ...(target as unknown as Record<string, unknown>),
        inStock: !target.inStock,
      });
      if (!res.ok) {
        setProducts(prevProducts);
        reportSaveFailure(res);
        return;
      }
      showToast('Ürün stok durumu güncellendi.');
    },
    [products, reportSaveFailure, showToast]
  );

  const handleUpdatePrayerLocation = useCallback(
    (province: string, district: string) => {
      const next: PrayerLocationState = {
        province,
        district,
        updatedAt: formatTurkishTimestamp(new Date()),
      };
      setPrayerLocation(next);
      try {
        window.localStorage.setItem('sihli-prayer-location-v2', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast(`${province} / ${district} namaz vakitleri güncellendi.`);
    },
    [showToast]
  );

  const handleAddToCart = useCallback(
    (product: StoreProduct, size?: string) => {
      if (!product.inStock) {
        showToast(`${product.name} şu anda stokta yok.`);
        return;
      }
      const resolvedSize =
        size ?? (product.sizes?.includes('M') ? 'M' : product.sizes?.[0]);
      setCart((prev) => {
        const existing = prev.find(
          (i) =>
            i.product.id === product.id &&
            (i.selectedSize ?? '') === (resolvedSize ?? '')
        );
        if (existing) {
          return prev.map((i) =>
            i.product.id === product.id &&
            (i.selectedSize ?? '') === (resolvedSize ?? '')
              ? { ...i, quantity: i.quantity + 1 }
              : i
          );
        }
        return [...prev, { product, quantity: 1, selectedSize: resolvedSize }];
      });
      showToast(
        `${product.name}${resolvedSize ? ` (${resolvedSize})` : ''} sepete eklendi.`
      );
    },
    [showToast]
  );

  const handleUpdateCartQty = useCallback(
    (productId: string, delta: number, size?: string) => {
      setCart((prev) =>
        prev
          .map((item) => {
            const matches =
              item.product.id === productId &&
              (size === undefined || (item.selectedSize ?? '') === (size ?? ''));
            return matches ? { ...item, quantity: item.quantity + delta } : item;
          })
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const handleCheckout = useCallback(
    (payload: {
      paymentMethod: PaymentMethod;
      deliveryLocation: string;
      transferReference?: string;
    }) => {
      if (cart.length === 0 || !session) return;
      const totalAmount = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
      const itemsSummary = cart
        .map(
          (i) =>
            `${i.quantity}× ${i.product.name}${
              i.selectedSize ? ` (${i.selectedSize})` : ''
            }`
        )
        .join(', ');
      const isTransfer = payload.paymentMethod === 'Havale / EFT';
      const newOrder: OrderRecord = {
        id: `ORD-${Math.floor(2412 + Math.random() * 500)}`,
        customerName: session.fullName,
        customerPhone: session.phone,
        itemsSummary,
        totalAmount,
        paymentMethod: payload.paymentMethod,
        paymentVerified: !isTransfer,
        transferReference: payload.transferReference,
        deliveryLocation: payload.deliveryLocation,
        status: isTransfer ? 'Havale/EFT Onayı Bekliyor' : 'Onaylandı & Hazırlanıyor',
        date: '30 Kasım 2026',
      };
      setOrders((prev) => [newOrder, ...prev]);
      void saveOrderWithMirror(newOrder, session.authKey);
      setNotifications((prev) => [
        {
          id: `not-${Date.now()}`,
          title: isTransfer
            ? `Havale/EFT Siparişi Alındı (${newOrder.id})`
            : `Siparişiniz Onaya İletildi (${newOrder.id})`,
          detail: isTransfer
            ? `${totalAmount} TL tutarındaki Havale/EFT ödemeniz yönetici kontrolü sonrası hazırlanacaktır. Teslimat: ${payload.deliveryLocation}`
            : `${totalAmount} TL tutarındaki siparişiniz elden nakit ödeme ile teslimat sırasına alındı.`,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'profile',
          recipientPhone: session.phone,
        },
        ...prev,
      ]);
      setCart([]);
      setCartModalOpen(false);
      showToast(
        isTransfer
          ? `${newOrder.id} alındı · Havale/EFT onayı bekleniyor.`
          : `${newOrder.id} alındı · Hazırlanıyor.`
      );
    },
    [cart, session, showToast]
  );

  const handleClearCart = useCallback(() => {
    setCart([]);
    setCartModalOpen(false);
    showToast('Sepet iptal edildi.');
  }, [showToast]);

  const handleToggleLike = useCallback(
    (postId: string) => {
      const target = posts.find((p) => p.id === postId);
      const nextLikes = target
        ? target.likedByMe
          ? Math.max(0, target.likes - 1)
          : target.likes + 1
        : undefined;
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                likedByMe: !post.likedByMe,
                likes: post.likedByMe ? Math.max(0, post.likes - 1) : post.likes + 1,
              }
            : post
        )
      );
      if (typeof nextLikes === 'number') {
        void updatePostLikesInFirestore(postId, nextLikes);
      }
    },
    [posts]
  );

  const handleAddComment = useCallback(
    (postId: string, text: string) => {
      const author = session?.fullName || 'Üye';
      const newComment = {
        id: `c-${Date.now()}`,
        authorName: author,
        text,
        timeAgo: 'Şimdi',
        isOwn: true,
      };
      const target = posts.find((p) => p.id === postId);
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: [...post.comments, newComment],
              }
            : post
        )
      );
      if (target) {
        void updatePostCommentsInFirestore(postId, [...target.comments, newComment]);
      }
      showToast('Yorumunuz eklendi.');
    },
    [posts, session, showToast]
  );

  const handleEditComment = useCallback(
    (postId: string, commentId: string, newText: string) => {
      const trimmed = newText.trim();
      if (!trimmed) return;
      const target = posts.find((p) => p.id === postId);
      const nextComments = target
        ? target.comments.map((c) =>
            c.id === commentId ? { ...c, text: trimmed, edited: true } : c
          )
        : null;
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: post.comments.map((c) =>
                  c.id === commentId ? { ...c, text: trimmed, edited: true } : c
                ),
              }
            : post
        )
      );
      if (nextComments) {
        void updatePostCommentsInFirestore(postId, nextComments);
      }
      showToast('Yorum güncellendi.');
    },
    [posts, showToast]
  );

  const handleDeleteComment = useCallback(
    (postId: string, commentId: string) => {
      const target = posts.find((p) => p.id === postId);
      const nextComments = target ? target.comments.filter((c) => c.id !== commentId) : null;
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: post.comments.filter((c) => c.id !== commentId),
              }
            : post
        )
      );
      if (nextComments) {
        void updatePostCommentsInFirestore(postId, nextComments);
      }
      showToast('Yorum silindi.');
    },
    [posts, showToast]
  );

  const handleDeletePost = useCallback(
    async (postId: string) => {
      const prevPosts = posts;
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      const res = await deleteCollectionDoc('posts', postId);
      if (!res.ok) {
        setPosts(prevPosts);
        reportSaveFailure(res);
        return;
      }
      showToast('Paylaşım silindi.');
    },
    [posts, reportSaveFailure, showToast]
  );

  const handlePublishPost = useCallback(
    async (content: string, location: string, image?: string) => {
      const prevPosts = posts;
      const author = session?.fullName || 'Üye';
      const isAdminUser = session?.role === 'admin';
      const newPost: CommunityPost = {
        id: `post-${Date.now()}`,
        authorName: author,
        authorLocation: location,
        authorAvatar: session?.avatar || MEMBER_AVATAR_IMAGE,
        isOwn: true,
        content,
        image,
        createdAt: 'Şimdi',
        likes: 0,
        likedByMe: false,
        comments: [],
        approvalStatus: isAdminUser ? 'approved' : 'pending',
      };
      setPosts((prev) => [newPost, ...prev]);
      const res = await saveCollectionDoc(
        'posts',
        newPost.id,
        newPost as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setPosts(prevPosts);
        reportSaveFailure(res);
        return;
      }
      handleNavigate('services', 'community');
      showToast(
        isAdminUser
          ? 'Fotoğrafınız topluluk akışında paylaşıldı.'
          : 'Paylaşımınız yönetici onayına gönderildi. Onay sonrası akışta yayınlanacaktır.'
      );
    },
    [handleNavigate, posts, reportSaveFailure, session, showToast]
  );

  const handleApprovePost = useCallback(
    async (postId: string) => {
      const prevPosts = posts;
      const target = posts.find((p) => p.id === postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, approvalStatus: 'approved', createdAt: 'Şimdi' } : p
        )
      );
      if (target) {
        const res = await saveCollectionDoc('posts', postId, {
          ...(target as unknown as Record<string, unknown>),
          approvalStatus: 'approved',
          createdAt: 'Şimdi',
        });
        if (!res.ok) {
          setPosts(prevPosts);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Paylaşım onaylandı ve topluluk akışında yayınlandı.');
    },
    [posts, reportSaveFailure, showToast]
  );

  const handleRejectPost = useCallback(
    async (postId: string) => {
      const prevPosts = posts;
      const target = posts.find((p) => p.id === postId);
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, approvalStatus: 'rejected' } : p))
      );
      if (target) {
        const res = await saveCollectionDoc('posts', postId, {
          ...(target as unknown as Record<string, unknown>),
          approvalStatus: 'rejected',
        });
        if (!res.ok) {
          setPosts(prevPosts);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Paylaşım yayından kaldırıldı / reddedildi.');
    },
    [posts, reportSaveFailure, showToast]
  );

  const handleSubmitWeddingRequest = useCallback(
    async (payload: {
      title: string;
      dateLabel: string;
      timeLabel: string;
      location: string;
      contactName: string;
      contactPhone: string;
      description: string;
    }) => {
      if (!parseWeddingDateKey(payload.dateLabel)) {
        showToast('Lütfen takvimden geçerli bir düğün tarihi seçin.');
        return;
      }
      const conflict = findApprovedWeddingConflict(announcements, payload.dateLabel);
      if (conflict) {
        showToast(
          `${payload.dateLabel} tarihinde onaylı bir düğün (${conflict.title}) mevcut. Aynı güne ikinci düğün eklenemez.`
        );
        return;
      }
      const prevAnns = announcements;
      const newWedding: AnnouncementItem = {
        id: `ann-dugun-${Date.now()}`,
        category: 'dugun',
        title: payload.title,
        summary: `${payload.dateLabel} · ${payload.location}`,
        description: payload.description,
        dateLabel: payload.dateLabel,
        timeLabel: payload.timeLabel,
        location: payload.location,
        contactName: payload.contactName,
        contactPhone: payload.contactPhone,
        submittedBy: session?.fullName || 'Üye',
        approvalStatus: 'pending',
        published: false,
        createdAt: 'Şimdi',
        createdTimestamp: Date.now(),
      };
      setAnnouncements((prev) => sortAnnouncementsNewestFirst([newWedding, ...prev]));
      const res = await saveCollectionDoc(
        'announcements',
        newWedding.id,
        newWedding as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setAnnouncements(prevAnns);
        reportSaveFailure(res);
        return;
      }
      showToast('Düğün tarihi yönetici onayına gönderildi.');
    },
    [announcements, reportSaveFailure, session, showToast]
  );

  const handleSubmitJobProposal = useCallback(
    (payload: {
      title: string;
      companyName: string;
      contactName: string;
      contactPhone: string;
      location: string;
      employmentType: string;
      description: string;
    }) => {
      const newJob: AnnouncementItem = {
        id: `ann-is-${Date.now()}`,
        category: 'is',
        title: payload.title,
        companyName: payload.companyName,
        summary: `${payload.employmentType} · ${payload.location}`,
        description: payload.description,
        dateLabel: formatTurkishTimestamp(new Date()),
        location: payload.location,
        mapQuery: payload.location,
        employmentType: payload.employmentType,
        contactName: payload.contactName,
        contactPhone: payload.contactPhone,
        submittedBy: session?.fullName || 'Üye',
        approvalStatus: 'pending',
        published: false,
        createdAt: 'Şimdi',
        createdTimestamp: Date.now(),
      };
      setAnnouncements((prev) => sortAnnouncementsNewestFirst([newJob, ...prev]));
      void saveCollectionDoc(
        'announcements',
        newJob.id,
        newJob as unknown as Record<string, unknown>
      );
      showToast('İş ilanı yönetici onayına gönderildi.');
    },
    [session, showToast]
  );

  const handleSelectAnnouncement = useCallback(
    (item: AnnouncementItem) => {
      setSelectedAnnouncement(item);
      if (!readAnnouncementIds.includes(item.id)) {
        const nextIds = [...readAnnouncementIds, item.id];
        setReadAnnouncementIds(nextIds);
        if (session?.authKey) {
          void syncMemberReadAnnouncements(session.authKey, nextIds);
        }
      }
    },
    [readAnnouncementIds, session?.authKey]
  );

  const handleSubmitVolunteer = useCallback(
    (payload: { skillArea: string; note: string }) => {
      const newVol: VolunteerApplication = {
        id: `vol-${Date.now()}`,
        fullName: formatPersonName(session?.fullName || 'Üye'),
        phone: session?.phone || '-',
        neighborhood: session?.neighborhood || 'Şıhlı',
        skillArea: payload.skillArea,
        note: payload.note,
        status: 'Bekliyor',
        dateLabel: formatTurkishTimestamp(new Date()),
      };
      setVolunteers((prev) => [newVol, ...prev]);
      void saveCollectionDoc('volunteers', newVol.id, {
        ...(newVol as unknown as Record<string, unknown>),
        ...(session?.authKey ? { ownerAuthKey: session.authKey } : {}),
      });
      showToast('Gönüllülük başvurunuz alındı ve ekranınıza eklendi.');
    },
    [session, showToast]
  );

  const handleAddVolunteerArea = useCallback(
    async (area: string) => {
      const cleaned = area.trim();
      if (!cleaned) return;
      if (volunteerAreas.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
        showToast('Bu gönüllülük alanı zaten listede mevcut.');
        return;
      }
      const prevAreas = volunteerAreas;
      const nextAreas = [...volunteerAreas, cleaned];
      setVolunteerAreas(nextAreas);
      const res = await saveAppSettingDoc('volunteerAreas', { areas: nextAreas });
      if (!res.ok) {
        setVolunteerAreas(prevAreas);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${cleaned}" gönüllülük alanı eklendi.`);
    },
    [reportSaveFailure, showToast, volunteerAreas]
  );

  const handleUpdateVolunteerArea = useCallback(
    async (oldArea: string, nextArea: string) => {
      const cleaned = nextArea.trim();
      if (!cleaned) return;
      const prevAreas = volunteerAreas;
      const prevVolunteers = volunteers;
      const nextAreas = volunteerAreas.map((a) => (a === oldArea ? cleaned : a));
      setVolunteerAreas(nextAreas);
      setVolunteers((prev) =>
        prev.map((v) => (v.skillArea === oldArea ? { ...v, skillArea: cleaned } : v))
      );
      const res = await saveAppSettingDoc('volunteerAreas', { areas: nextAreas });
      if (!res.ok) {
        setVolunteerAreas(prevAreas);
        setVolunteers(prevVolunteers);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${cleaned}" olarak güncellendi.`);
    },
    [reportSaveFailure, showToast, volunteerAreas, volunteers]
  );

  const handleDeleteVolunteerArea = useCallback(
    async (area: string) => {
      if (volunteerAreas.length <= 1) {
        showToast('En az bir gönüllülük alanı aktif kalmalıdır.');
        return;
      }
      const prevAreas = volunteerAreas;
      const nextAreas = volunteerAreas.filter((a) => a !== area);
      setVolunteerAreas(nextAreas);
      const res = await saveAppSettingDoc('volunteerAreas', { areas: nextAreas });
      if (!res.ok) {
        setVolunteerAreas(prevAreas);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${area}" gönüllülük alanı kaldırıldı.`);
    },
    [reportSaveFailure, showToast, volunteerAreas]
  );

  const handleSubmitEventApplication = useCallback(
    (eventId: string, answers: { question: string; answer: string }[]) => {
      const ev = announcements.find((a) => a.id === eventId);
      if (!ev || !session) return;
      const newApp: EventApplication = {
        id: `eapp-${Date.now()}`,
        eventId,
        eventTitle: ev.title,
        applicantName: session.fullName,
        applicantPhone: session.phone,
        answers,
        status: 'pending',
        submittedAt: 'Şimdi',
      };
      setEventApplications((prev) => [newApp, ...prev]);
      void saveCollectionDoc('eventApplications', newApp.id, {
        ...(newApp as unknown as Record<string, unknown>),
        ...(session.authKey ? { ownerAuthKey: session.authKey } : {}),
      });
      showToast('Etkinlik başvuru sorularınız yönetici onayına gönderildi.');
    },
    [announcements, session, showToast]
  );

  const handleDecideEventApplication = useCallback(
    async (appId: string, decision: 'approved' | 'rejected' | 'pending') => {
      const prevApps = eventApplications;
      const target = eventApplications.find((a) => a.id === appId);
      if (!target) return;

      if (decision === 'approved') {
        const ev = announcements.find((a) => a.id === target.eventId);
        const limit = ev?.capacityLimit ?? 70;
        const alreadyApproved = eventApplications.filter(
          (a) => a.eventId === target.eventId && a.status === 'approved'
        ).length;
        if (alreadyApproved >= limit) {
          showToast(`Kontenjan dolu (${limit}/${limit}). Yeni onay için mevcut bir kaydı reddedin.`);
          return;
        }
      }

      setEventApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: decision } : a))
      );
      const res = await saveCollectionDoc('eventApplications', appId, {
        ...(target as unknown as Record<string, unknown>),
        status: decision,
      });
      if (!res.ok) {
        setEventApplications(prevApps);
        reportSaveFailure(res);
        return;
      }

      if (decision === 'pending') {
        showToast(`${target.applicantName} başvurusu tekrar incelemeye alındı.`);
        return;
      }

      const notif: AppNotification = {
        id: `not-${Date.now()}`,
        title:
          decision === 'approved'
            ? 'Etkinlik Başvurunuz Kabul Edildi'
            : 'Etkinlik Başvurunuz Reddedildi',
        detail: `${target.eventTitle} başvurunuz yönetici tarafından ${
          decision === 'approved' ? 'onaylandı' : 'reddedildi'
        }.`,
        timeLabel: 'Şimdi',
        read: false,
        targetTab: 'profile',
        recipientPhone: target.applicantPhone,
        isBroadcast: false,
      };
      setNotifications((prev) => [notif, ...prev]);
      void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);

      showToast(
        decision === 'approved'
          ? `${target.applicantName} etkinliğe kabul edildi.`
          : `${target.applicantName} başvurusu reddedildi.`
      );
    },
    [announcements, eventApplications, reportSaveFailure, showToast]
  );

  const handleDecideVolunteer = useCallback(
    async (volId: string, status: 'Onaylandı' | 'Reddedildi' | 'Bekliyor') => {
      const prevVolunteers = volunteers;
      const target = volunteers.find((v) => v.id === volId);
      setVolunteers((prev) =>
        prev.map((v) => (v.id === volId ? { ...v, status } : v))
      );
      if (target) {
        const res = await saveCollectionDoc('volunteers', volId, {
          ...(target as unknown as Record<string, unknown>),
          status,
        });
        if (!res.ok) {
          setVolunteers(prevVolunteers);
          reportSaveFailure(res);
          return;
        }
      }
      showToast(
        status === 'Bekliyor'
          ? 'Gönüllü başvurusu beklemeye geri alındı.'
          : `Gönüllü başvurusu ${status.toLowerCase()}.`
      );
    },
    [reportSaveFailure, showToast, volunteers]
  );

  const handleSubmitJobApplication = useCallback(
    (payload: {
      jobId: string;
      jobTitle: string;
      companyName: string;
      applicantPhone: string;
      note: string;
    }) => {
      const entry: JobApplicationRecord = {
        id: `japp-${Date.now()}`,
        jobId: payload.jobId,
        jobTitle: payload.jobTitle,
        companyName: payload.companyName,
        applicantName: session?.fullName || 'Üye',
        applicantPhone: payload.applicantPhone,
        note: payload.note,
        status: 'Değerlendiriliyor',
        dateLabel: formatTurkishTimestamp(new Date()),
      };
      setJobApplications((prev) => [entry, ...prev]);
      void saveCollectionDoc('jobApplications', entry.id, {
        ...(entry as unknown as Record<string, unknown>),
        ...(session?.authKey ? { ownerAuthKey: session.authKey } : {}),
      });
      showToast('İş ilanı başvurunuz yönetime ve firmaya iletildi.');
    },
    [session, showToast]
  );

  const handleDecideJobApplication = useCallback(
    async (appId: string, status: 'Onaylandı' | 'Reddedildi' | 'Değerlendiriliyor') => {
      const prevApps = jobApplications;
      const target = jobApplications.find((j) => j.id === appId);
      setJobApplications((prev) =>
        prev.map((j) => (j.id === appId ? { ...j, status } : j))
      );
      if (target) {
        const res = await saveCollectionDoc('jobApplications', appId, {
          ...(target as unknown as Record<string, unknown>),
          status,
        });
        if (!res.ok) {
          setJobApplications(prevApps);
          reportSaveFailure(res);
          return;
        }
      }
      showToast(
        status === 'Değerlendiriliyor'
          ? 'İlan başvurusu değerlendirmeye geri alındı.'
          : `İlan başvurusu ${status.toLowerCase()}.`
      );
    },
    [jobApplications, reportSaveFailure, showToast]
  );

  const handleSubmitContactMessage = useCallback(
    (payload: {
      senderName: string;
      senderPhone: string;
      subject: string;
      message: string;
    }) => {
      const entry: ContactMessageRecord = {
        id: `cnt-${Date.now()}`,
        senderName: payload.senderName,
        senderPhone: payload.senderPhone,
        subject: payload.subject,
        message: payload.message,
        status: 'Yeni',
        dateLabel: formatTurkishTimestamp(new Date()),
      };
      setContactMessages((prev) => [entry, ...prev]);
      void saveCollectionDoc('contactMessages', entry.id, {
        ...(entry as unknown as Record<string, unknown>),
        ...(session?.authKey ? { ownerAuthKey: session.authKey } : {}),
      });
      showToast('İletişim mesajınız yönetim kuruluna iletildi.');
    },
    [session?.authKey, showToast]
  );

  const handleMarkContactReplied = useCallback(
    async (msgId: string) => {
      const prevMsgs = contactMessages;
      const target = contactMessages.find((c) => c.id === msgId);
      setContactMessages((prev) =>
        prev.map((c) => (c.id === msgId ? { ...c, status: 'Yanıtlandı' } : c))
      );
      if (target) {
        const res = await saveCollectionDoc('contactMessages', msgId, {
          ...(target as unknown as Record<string, unknown>),
          status: 'Yanıtlandı',
        });
        if (!res.ok) {
          setContactMessages(prevMsgs);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('İletişim mesajı yanıtlandı olarak işaretlendi.');
    },
    [contactMessages, reportSaveFailure, showToast]
  );

  const handleRevertContactReplied = useCallback(
    async (msgId: string) => {
      const prevMsgs = contactMessages;
      const target = contactMessages.find((c) => c.id === msgId);
      setContactMessages((prev) =>
        prev.map((c) => (c.id === msgId ? { ...c, status: 'Yeni' } : c))
      );
      if (target) {
        const res = await saveCollectionDoc('contactMessages', msgId, {
          ...(target as unknown as Record<string, unknown>),
          status: 'Yeni',
        });
        if (!res.ok) {
          setContactMessages(prevMsgs);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('İletişim mesajı durumu Yeni olarak geri alındı.');
    },
    [contactMessages, reportSaveFailure, showToast]
  );

  const handleSubmitAidRequest = useCallback(
    (payload: {
      category: string;
      title: string;
      detail: string;
      applicantPhone: string;
    }) => {
      const entry: AidRequestRecord = {
        id: `aid-${Date.now()}`,
        applicantName: session?.fullName || 'Üye',
        applicantPhone: payload.applicantPhone,
        category: payload.category,
        title: payload.title,
        detail: payload.detail,
        status: 'İnceleniyor',
        dateLabel: formatTurkishTimestamp(new Date()),
      };
      setAidRequests((prev) => [entry, ...prev]);
      void saveCollectionDoc('aidRequests', entry.id, {
        ...(entry as unknown as Record<string, unknown>),
        ...(session?.authKey ? { ownerAuthKey: session.authKey } : {}),
      });
      showToast('Yardım talebiniz gizlilikle yönetime iletildi.');
    },
    [session, showToast]
  );

  const handleDecideAidRequest = useCallback(
    async (
      reqId: string,
      status: 'Onaylandı' | 'Tamamlandı' | 'Reddedildi' | 'İnceleniyor'
    ) => {
      const prevReqs = aidRequests;
      const target = aidRequests.find((a) => a.id === reqId);
      setAidRequests((prev) =>
        prev.map((a) => (a.id === reqId ? { ...a, status } : a))
      );
      if (target) {
        const res = await saveCollectionDoc('aidRequests', reqId, {
          ...(target as unknown as Record<string, unknown>),
          status,
        });
        if (!res.ok) {
          setAidRequests(prevReqs);
          reportSaveFailure(res);
          return;
        }
      }
      showToast(`Yardım talebi durumu: ${status}`);
    },
    [aidRequests, reportSaveFailure, showToast]
  );

  const buildReplyEntry = useCallback(
    (text: string): FormReplyMessage => {
      const isAdminUser = session?.role === 'admin';
      return {
        id: `rep-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        senderRole: isAdminUser ? 'admin' : 'member',
        senderName: isAdminUser ? 'Dernek Yönetimi' : session?.fullName || 'Üye',
        text: text.trim(),
        createdAt: formatTurkishTimestamp(new Date()),
      };
    },
    [session]
  );

  const handleReplyContactMessage = useCallback(
    (msgId: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const entry = buildReplyEntry(cleaned);
      const target = contactMessages.find((c) => c.id === msgId);
      const nextStatus = entry.senderRole === 'admin' ? 'Yanıtlandı' : target?.status || 'Yeni';
      const nextReplies = [...(target?.replies || []), entry];
      setContactMessages((prev) =>
        prev.map((c) =>
          c.id === msgId
            ? {
                ...c,
                status: nextStatus,
                replies: nextReplies,
              }
            : c
        )
      );
      if (target && effectiveAdmin) {
        void saveCollectionDoc('contactMessages', msgId, {
          ...(target as unknown as Record<string, unknown>),
          status: nextStatus,
          replies: nextReplies,
        });
      }
      if (entry.senderRole === 'admin' && target) {
        const notif: AppNotification = {
          id: `not-cnt-${Date.now()}`,
          title: `İletişim Mesajınıza Yanıt Var: ${target.subject}`,
          detail: cleaned,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          recipientPhone: target.senderPhone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(
        entry.senderRole === 'admin'
          ? 'Yanıtınız üyeye iletildi.'
          : 'Yanıtınız yönetime iletildi.'
      );
    },
    [buildReplyEntry, contactMessages, effectiveAdmin, showToast]
  );

  const handleReplyAidRequest = useCallback(
    (reqId: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const entry = buildReplyEntry(cleaned);
      const target = aidRequests.find((r) => r.id === reqId);
      const nextReplies = [...(target?.replies || []), entry];
      setAidRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, replies: nextReplies } : r))
      );
      if (target && effectiveAdmin) {
        void saveCollectionDoc('aidRequests', reqId, {
          ...(target as unknown as Record<string, unknown>),
          replies: nextReplies,
        });
      }
      if (entry.senderRole === 'admin' && target) {
        const notif: AppNotification = {
          id: `not-aid-${Date.now()}`,
          title: `Yardım Talebinize Yanıt: ${target.title}`,
          detail: cleaned,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          recipientPhone: target.applicantPhone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(
        entry.senderRole === 'admin'
          ? 'Yardım talebi yanıtınız üyeye iletildi.'
          : 'Yanıtınız yönetime iletildi.'
      );
    },
    [aidRequests, buildReplyEntry, effectiveAdmin, showToast]
  );

  const handleReplyVolunteer = useCallback(
    (volId: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const entry = buildReplyEntry(cleaned);
      const target = volunteers.find((v) => v.id === volId);
      const nextReplies = [...(target?.replies || []), entry];
      setVolunteers((prev) =>
        prev.map((v) => (v.id === volId ? { ...v, replies: nextReplies } : v))
      );
      if (target && effectiveAdmin) {
        void saveCollectionDoc('volunteers', volId, {
          ...(target as unknown as Record<string, unknown>),
          replies: nextReplies,
        });
      }
      if (entry.senderRole === 'admin' && target) {
        const notif: AppNotification = {
          id: `not-vol-${Date.now()}`,
          title: `Gönüllülük Başvurunuza Yanıt: ${target.skillArea}`,
          detail: cleaned,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          recipientPhone: target.phone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(
        entry.senderRole === 'admin'
          ? 'Yanıtınız gönüllü adayına iletildi.'
          : 'Yanıtınız yönetime iletildi.'
      );
    },
    [buildReplyEntry, effectiveAdmin, showToast, volunteers]
  );

  const handleReplyJobApplication = useCallback(
    (appId: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const entry = buildReplyEntry(cleaned);
      const target = jobApplications.find((j) => j.id === appId);
      const nextReplies = [...(target?.replies || []), entry];
      setJobApplications((prev) =>
        prev.map((j) => (j.id === appId ? { ...j, replies: nextReplies } : j))
      );
      if (target && effectiveAdmin) {
        void saveCollectionDoc('jobApplications', appId, {
          ...(target as unknown as Record<string, unknown>),
          replies: nextReplies,
        });
      }
      if (entry.senderRole === 'admin' && target) {
        const notif: AppNotification = {
          id: `not-japp-${Date.now()}`,
          title: `İş Başvurunuza Yanıt: ${target.jobTitle}`,
          detail: cleaned,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          recipientPhone: target.applicantPhone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(
        entry.senderRole === 'admin'
          ? 'Yanıtınız başvuru sahibine iletildi.'
          : 'Yanıtınız yönetime iletildi.'
      );
    },
    [buildReplyEntry, effectiveAdmin, jobApplications, showToast]
  );

  const handleReplyAnnouncement = useCallback(
    (annId: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const entry = buildReplyEntry(cleaned);
      const target = announcements.find((a) => a.id === annId);
      const nextReplies = [...(target?.replies || []), entry];
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === annId ? { ...a, replies: nextReplies } : a))
      );
      void updateAnnouncementRepliesInFirestore(annId, nextReplies);
      if (entry.senderRole === 'admin' && target) {
        const matchedMember = target.submittedBy
          ? members.find(
              (m) => m.fullName.toLowerCase() === target.submittedBy?.toLowerCase()
            )
          : undefined;
        if (target.contactPhone || matchedMember) {
          const notif: AppNotification = {
            id: `not-ann-${Date.now()}`,
            title: `Talebinize Yönetim Yanıtı: ${target.title}`,
            detail: cleaned,
            timeLabel: 'Şimdi',
            read: false,
            targetTab: 'services',
            recipientPhone: target.contactPhone || matchedMember?.phone,
            recipientMemberId: matchedMember?.id,
            isBroadcast: false,
          };
          setNotifications((prev) => [notif, ...prev]);
          void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
        }
      }
      showToast(
        entry.senderRole === 'admin'
          ? 'Talep yanıtınız üyeye iletildi.'
          : 'Yanıtınız yönetime iletildi.'
      );
    },
    [announcements, buildReplyEntry, members, showToast]
  );

  // Resmi Kurumlar CRUD (Sadece Yönetici)
  const handleAddOfficialInstitution = useCallback(
    async (item: Omit<OfficialInstitutionRecord, 'id'>): Promise<boolean> => {
      const prevItems = officialInstitutions;
      const entry: OfficialInstitutionRecord = {
        ...item,
        id: `official-${Date.now()}`,
      };
      setOfficialInstitutions((prev) => sortOfficialInstitutions([...prev, entry]));
      const res = await savePublicCatalogDoc(
        'officialInstitutions',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setOfficialInstitutions(prevItems);
        reportSaveFailure(res);
        return false;
      }
      showToast(`${entry.name} resmi kurumlara eklendi.`);
      return true;
    },
    [officialInstitutions, reportSaveFailure, showToast]
  );

  const handleUpdateOfficialInstitution = useCallback(
    async (updated: OfficialInstitutionRecord): Promise<boolean> => {
      const prevItems = officialInstitutions;
      setOfficialInstitutions((prev) =>
        sortOfficialInstitutions(prev.map((o) => (o.id === updated.id ? updated : o)))
      );
      const res = await savePublicCatalogDoc(
        'officialInstitutions',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setOfficialInstitutions(prevItems);
        reportSaveFailure(res);
        return false;
      }
      showToast(`${updated.name} bilgileri güncellendi.`);
      return true;
    },
    [officialInstitutions, reportSaveFailure, showToast]
  );

  const handleDeleteOfficialInstitution = useCallback(
    async (id: string): Promise<boolean> => {
      const prevItems = officialInstitutions;
      setOfficialInstitutions((prev) => prev.filter((o) => o.id !== id));
      const res = await deleteCollectionDoc('officialInstitutions', id);
      if (!res.ok) {
        setOfficialInstitutions(prevItems);
        reportSaveFailure(res);
        return false;
      }
      showToast('Resmi kurum kaydı silindi.');
      return true;
    },
    [officialInstitutions, reportSaveFailure, showToast]
  );

  // Anketler (Admin Oluştur / Kapat / Sil & Üye Oy Kullan)
  const handleCreateSurvey = useCallback(
    async (payload: {
      title: string;
      description?: string;
      options: string[];
      notifyMembers?: boolean;
    }): Promise<boolean> => {
      const prevSurveys = surveys;
      const surveyId = `srv-${Date.now()}`;
      const entry: SurveyPollRecord = {
        id: surveyId,
        title: payload.title.trim(),
        description: payload.description?.trim() || undefined,
        options: payload.options.map((label, idx) => ({
          id: `opt-${idx + 1}-${Date.now()}`,
          text: label.trim(),
          votes: 0,
        })),
        status: 'active',
        createdAt: formatTurkishTimestamp(new Date()),
        createdTimestamp: Date.now(),
        isPublic: true,
        voterKeys: [],
        voterChoices: {},
      };
      setSurveys((prev) => [entry, ...prev]);
      const res = await savePublicCatalogDoc(
        'surveys',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setSurveys(prevSurveys);
        reportSaveFailure(res);
        return false;
      }
      if (payload.notifyMembers) {
        const notif: AppNotification = {
          id: `not-srv-${Date.now()}`,
          title: `Yeni Dernek Anketi: ${entry.title}`,
          detail: 'Görüşünüz bizim için önemli. Anketler ekranından tek tıkla oyunuzu kullanabilirsiniz.',
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          targetServiceTab: 'surveys',
          isBroadcast: true,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast('Yeni anket yayınlandı.');
      return true;
    },
    [reportSaveFailure, session?.fullName, showToast, surveys]
  );

  const handleToggleSurveyStatus = useCallback(
    async (surveyId: string, nextStatus: 'active' | 'closed'): Promise<boolean> => {
      const prevSurveys = surveys;
      const target = surveys.find((s) => s.id === surveyId);
      if (!target) return false;
      const updated: SurveyPollRecord = { ...target, status: nextStatus };
      setSurveys((prev) => prev.map((s) => (s.id === surveyId ? updated : s)));
      const res = await savePublicCatalogDoc(
        'surveys',
        surveyId,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setSurveys(prevSurveys);
        reportSaveFailure(res);
        return false;
      }
      showToast(nextStatus === 'closed' ? 'Anket oylamaya kapatıldı.' : 'Anket yeniden oylamaya açıldı.');
      return true;
    },
    [reportSaveFailure, showToast, surveys]
  );

  const handleDeleteSurvey = useCallback(
    async (surveyId: string): Promise<boolean> => {
      const prevSurveys = surveys;
      setSurveys((prev) => prev.filter((s) => s.id !== surveyId));
      const res = await deleteCollectionDoc('surveys', surveyId);
      if (!res.ok) {
        setSurveys(prevSurveys);
        reportSaveFailure(res);
        return false;
      }
      showToast('Anket silindi.');
      return true;
    },
    [reportSaveFailure, showToast, surveys]
  );

  const handleVoteSurvey = useCallback(
    async (surveyId: string, optionId: string): Promise<boolean> => {
      const voterKey = session?.authKey || session?.memberId || session?.phone || 'member-local';
      const target = surveys.find((s) => s.id === surveyId);
      if (!target) return false;
      if (target.status === 'closed') {
        showToast('Bu anket oylamaya kapatılmıştır.');
        return false;
      }
      const prevChoices = target.voterChoices || {};
      const prevOptionId = prevChoices[voterKey];
      if (prevOptionId && prevOptionId === optionId) {
        showToast('Zaten bu seçeneğe oy verdiniz.');
        return false;
      }
      const isSwitch = Boolean(prevOptionId && prevOptionId !== optionId);
      const prevSurveys = surveys;
      const existingKeys = target.voterKeys || [];
      const optimistic: SurveyPollRecord = {
        ...target,
        options: target.options.map((opt) => {
          const votes = opt.votes || 0;
          if (opt.id === optionId) return { ...opt, votes: votes + 1 };
          if (isSwitch && opt.id === prevOptionId) return { ...opt, votes: Math.max(0, votes - 1) };
          return opt;
        }),
        voterKeys: existingKeys.includes(voterKey) ? existingKeys : [...existingKeys, voterKey],
        voterChoices: { ...prevChoices, [voterKey]: optionId },
      };
      setSurveys((prev) => prev.map((s) => (s.id === surveyId ? optimistic : s)));
      const res = await voteOnSurveyRemote(surveyId, optionId, voterKey);
      if (!res.ok) {
        setSurveys(prevSurveys);
        showToast(res.error || 'Oyunuz kaydedilemedi.');
        return false;
      }
      if (res.survey) {
        setSurveys((prev) => prev.map((s) => (s.id === surveyId ? res.survey! : s)));
      }
      if (res.unchanged) {
        showToast('Zaten bu seçeneğe oy verdiniz.');
      } else if (res.changed ?? isSwitch) {
        showToast('Oyunuz yeni seçiminize göre güncellendi.');
      } else {
        showToast('Oyunuz kaydedildi. Katılımınız için teşekkürler!');
      }
      return true;
    },
    [session?.authKey, session?.memberId, session?.phone, showToast, surveys]
  );

  // Köyün Sorunlarını İlet (Üye -> Dernek Ekibi -> Resmi Birim)
  const handleSubmitVillageIssue = useCallback(
    async (payload: {
      category: string;
      location: string;
      title: string;
      description: string;
      image?: string;
    }): Promise<boolean> => {
      const prevIssues = villageIssues;
      const entry: VillageIssueRecord = {
        id: `issue-${Date.now()}`,
        reporterName: session?.fullName || 'Üye',
        reporterPhone: session?.phone || '',
        category: payload.category,
        location: payload.location,
        title: payload.title,
        description: payload.description,
        image: payload.image,
        status: 'İnceleniyor',
        dateLabel: formatTurkishTimestamp(new Date()),
        ownerAuthKey: session?.authKey,
      };
      setVillageIssues((prev) => [entry, ...prev]);
      const res = await saveCollectionDoc('villageIssues', entry.id, {
        ...(entry as unknown as Record<string, unknown>),
        ...(session?.authKey ? { ownerAuthKey: session.authKey } : {}),
      });
      if (!res.ok) {
        setVillageIssues(prevIssues);
        reportSaveFailure(res);
        return false;
      }
      showToast('Sorun bildiriminiz dernek ekibine iletildi.');
      return true;
    },
    [reportSaveFailure, session?.authKey, session?.fullName, session?.phone, showToast, villageIssues]
  );

  const handleForwardVillageIssue = useCallback(
    async (issueId: string, forwardedUnit: string, forwardedNote?: string): Promise<boolean> => {
      const prevIssues = villageIssues;
      const target = villageIssues.find((v) => v.id === issueId);
      if (!target) return false;
      const updated: VillageIssueRecord = {
        ...target,
        status: 'Resmi Birime İletildi',
        forwardedUnit: forwardedUnit.trim(),
        forwardedNote: forwardedNote?.trim() || undefined,
        forwardedAt: formatTurkishTimestamp(new Date()),
      };
      setVillageIssues((prev) => prev.map((v) => (v.id === issueId ? updated : v)));
      const res = await saveCollectionDoc('villageIssues', issueId, {
        ...(updated as unknown as Record<string, unknown>),
      });
      if (!res.ok) {
        setVillageIssues(prevIssues);
        reportSaveFailure(res);
        return false;
      }
      if (target.reporterPhone) {
        const notif: AppNotification = {
          id: `not-issue-${Date.now()}`,
          title: `Bildirdiğiniz Sorun İletildi: ${target.title}`,
          detail: `Talebiniz "${updated.forwardedUnit}" birimine iletildi.${
            updated.forwardedNote ? ` Not: ${updated.forwardedNote}` : ''
          }`,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          targetServiceTab: 'village-issues',
          recipientPhone: target.reporterPhone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(`Sorun "${updated.forwardedUnit}" birimine iletildi.`);
      return true;
    },
    [reportSaveFailure, showToast, villageIssues]
  );

  const handleUpdateVillageIssueStatus = useCallback(
    async (issueId: string, status: VillageIssueRecord['status']): Promise<boolean> => {
      const prevIssues = villageIssues;
      const target = villageIssues.find((v) => v.id === issueId);
      if (!target) return false;
      const updated: VillageIssueRecord = { ...target, status };
      setVillageIssues((prev) => prev.map((v) => (v.id === issueId ? updated : v)));
      const res = await saveCollectionDoc('villageIssues', issueId, {
        ...(updated as unknown as Record<string, unknown>),
      });
      if (!res.ok) {
        setVillageIssues(prevIssues);
        reportSaveFailure(res);
        return false;
      }
      if (status === 'Çözüldü' && target.reporterPhone) {
        const notif: AppNotification = {
          id: `not-issue-done-${Date.now()}`,
          title: `Köy Sorunu Çözüldü: ${target.title}`,
          detail: 'Bildirdiğiniz sorun dernek ekibi ve ilgili birimlerce çözüme kavuşturuldu.',
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          targetServiceTab: 'village-issues',
          recipientPhone: target.reporterPhone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(`Sorun durumu güncellendi: ${status}`);
      return true;
    },
    [reportSaveFailure, showToast, villageIssues]
  );

  const handleDeleteVillageIssue = useCallback(
    async (issueId: string): Promise<boolean> => {
      const prevIssues = villageIssues;
      setVillageIssues((prev) => prev.filter((v) => v.id !== issueId));
      const res = await deleteCollectionDoc('villageIssues', issueId);
      if (!res.ok) {
        setVillageIssues(prevIssues);
        reportSaveFailure(res);
        return false;
      }
      showToast('Köy sorunu kaydı silindi.');
      return true;
    },
    [reportSaveFailure, showToast, villageIssues]
  );

  const handleReplyVillageIssue = useCallback(
    (issueId: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const entry = buildReplyEntry(cleaned);
      const target = villageIssues.find((v) => v.id === issueId);
      const nextReplies = [...(target?.replies || []), entry];
      setVillageIssues((prev) =>
        prev.map((v) => (v.id === issueId ? { ...v, replies: nextReplies } : v))
      );
      if (target) {
        void saveCollectionDoc('villageIssues', issueId, {
          ...(target as unknown as Record<string, unknown>),
          replies: nextReplies,
          ...(target.ownerAuthKey || session?.authKey
            ? { ownerAuthKey: target.ownerAuthKey || session?.authKey }
            : {}),
        });
      }
      if (entry.senderRole === 'admin' && target?.reporterPhone) {
        const notif: AppNotification = {
          id: `not-vrep-${Date.now()}`,
          title: `Köy Sorunu Bildiriminize Yanıt: ${target.title}`,
          detail: cleaned,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'services',
          targetServiceTab: 'village-issues',
          recipientPhone: target.reporterPhone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(
        entry.senderRole === 'admin'
          ? 'Yanıtınız bildirim sahibine iletildi.'
          : 'Yanıtınız dernek ekibine iletildi.'
      );
    },
    [buildReplyEntry, session?.authKey, showToast, villageIssues]
  );

  const handleUpdateSocialMedia = useCallback(
    async (next: SocialMediaConfig): Promise<boolean> => {
      const prevMedia = socialMedia;
      setSocialMedia(next);
      syncLocalStorageSetting('sihli-social-media-v1', next);
      const res = await saveAppSettingDoc('socialMedia', next as unknown as Record<string, unknown>);
      if (!res.ok) {
        setSocialMedia(prevMedia);
        syncLocalStorageSetting('sihli-social-media-v1', prevMedia);
        reportSaveFailure(res);
        return false;
      }
      showToast('Sosyal medya hesap bağlantıları güncellendi.');
      return true;
    },
    [reportSaveFailure, showToast, socialMedia]
  );

  const handleAddGalleryPhoto = useCallback(
    async (photo: Omit<GalleryPhoto, 'id' | 'dateLabel'>) => {
      const prevPhotos = galleryPhotos;
      const isAdminUser = session?.role === 'admin';
      const entry: GalleryPhoto = {
        ...photo,
        id: `gal-${Date.now()}`,
        dateLabel: formatTurkishTimestamp(new Date()),
        approvalStatus: photo.approvalStatus || (isAdminUser ? 'approved' : 'pending'),
      };
      setGalleryPhotos((prev) => [entry, ...prev]);
      const res = await saveCollectionDoc(
        'galleryPhotos',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setGalleryPhotos(prevPhotos);
        reportSaveFailure(res);
        return;
      }
      showToast(
        entry.approvalStatus === 'approved'
          ? 'Fotoğraf köy galerisine eklendi.'
          : 'Fotoğrafınız yönetici onayına gönderildi.'
      );
    },
    [galleryPhotos, reportSaveFailure, session, showToast]
  );

  const handleApproveGalleryPhoto = useCallback(
    async (id: string) => {
      const prevPhotos = galleryPhotos;
      const target = galleryPhotos.find((g) => g.id === id);
      setGalleryPhotos((prev) =>
        prev.map((g) => (g.id === id ? { ...g, approvalStatus: 'approved' } : g))
      );
      if (target) {
        const res = await saveCollectionDoc('galleryPhotos', id, {
          ...(target as unknown as Record<string, unknown>),
          approvalStatus: 'approved',
        });
        if (!res.ok) {
          setGalleryPhotos(prevPhotos);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Fotoğraf onaylandı ve köy galerisinde yayınlandı.');
    },
    [galleryPhotos, reportSaveFailure, showToast]
  );

  const handleRejectGalleryPhoto = useCallback(
    async (id: string) => {
      const prevPhotos = galleryPhotos;
      const target = galleryPhotos.find((g) => g.id === id);
      setGalleryPhotos((prev) =>
        prev.map((g) => (g.id === id ? { ...g, approvalStatus: 'rejected' } : g))
      );
      if (target) {
        const res = await saveCollectionDoc('galleryPhotos', id, {
          ...(target as unknown as Record<string, unknown>),
          approvalStatus: 'rejected',
        });
        if (!res.ok) {
          setGalleryPhotos(prevPhotos);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Galeri fotoğrafı reddedildi.');
    },
    [galleryPhotos, reportSaveFailure, showToast]
  );

  const handleUpdateGalleryPhoto = useCallback(
    async (updated: GalleryPhoto) => {
      const prevPhotos = galleryPhotos;
      setGalleryPhotos((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      const res = await saveCollectionDoc(
        'galleryPhotos',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setGalleryPhotos(prevPhotos);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${updated.title}" galeri kaydı güncellendi.`);
    },
    [galleryPhotos, reportSaveFailure, showToast]
  );

  const handleDeleteGalleryPhoto = useCallback(
    async (id: string) => {
      const prevPhotos = galleryPhotos;
      setGalleryPhotos((prev) => prev.filter((g) => g.id !== id));
      const res = await deleteCollectionDoc('galleryPhotos', id);
      if (!res.ok) {
        setGalleryPhotos(prevPhotos);
        reportSaveFailure(res);
        return;
      }
      showToast('Fotoğraf galeriden kaldırıldı.');
    },
    [galleryPhotos, reportSaveFailure, showToast]
  );

  const handleAddLugatEntry = useCallback(
    async (entry: LugatEntry) => {
      const prevEntries = lugatEntries;
      const isAdminUser = session?.role === 'admin';
      const status = entry.approvalStatus || (isAdminUser ? 'approved' : 'pending');
      const withId: LugatEntry = {
        ...entry,
        id: entry.id || `lug-${Date.now()}`,
        approvalStatus: status,
      };
      setLugatEntries((prev) => [withId, ...prev]);
      const res = await saveCollectionDoc(
        'lugatEntries',
        withId.id!,
        withId as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setLugatEntries(prevEntries);
        reportSaveFailure(res);
        return;
      }
      showToast(
        status === 'approved'
          ? `"${entry.word}" sözlüğe eklendi.`
          : `"${entry.word}" öneriniz yönetici onayına gönderildi.`
      );
    },
    [lugatEntries, reportSaveFailure, session, showToast]
  );

  const handleApproveLugatEntry = useCallback(
    async (wordOrId: string) => {
      const prevEntries = lugatEntries;
      const target = lugatEntries.find((item) => (item.id || item.word) === wordOrId);
      setLugatEntries((prev) =>
        prev.map((item) =>
          (item.id || item.word) === wordOrId ? { ...item, approvalStatus: 'approved' } : item
        )
      );
      if (target) {
        const docId = target.id || sanitizeFirestoreId(target.word);
        const res = await saveCollectionDoc('lugatEntries', docId, {
          ...(target as unknown as Record<string, unknown>),
          id: docId,
          approvalStatus: 'approved',
        });
        if (!res.ok) {
          setLugatEntries(prevEntries);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Sözcük onaylandı ve sözlükte yayınlandı.');
    },
    [lugatEntries, reportSaveFailure, showToast]
  );

  const handleRejectLugatEntry = useCallback(
    async (wordOrId: string) => {
      const prevEntries = lugatEntries;
      const target = lugatEntries.find((item) => (item.id || item.word) === wordOrId);
      setLugatEntries((prev) =>
        prev.map((item) =>
          (item.id || item.word) === wordOrId ? { ...item, approvalStatus: 'rejected' } : item
        )
      );
      if (target) {
        const docId = target.id || sanitizeFirestoreId(target.word);
        const res = await saveCollectionDoc('lugatEntries', docId, {
          ...(target as unknown as Record<string, unknown>),
          id: docId,
          approvalStatus: 'rejected',
        });
        if (!res.ok) {
          setLugatEntries(prevEntries);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Sözcük önerisi reddedildi.');
    },
    [lugatEntries, reportSaveFailure, showToast]
  );

  const handleUpdateLugatEntry = useCallback(
    async (prevWordOrId: string, updated: LugatEntry) => {
      const prevEntries = lugatEntries;
      const existing = lugatEntries.find((item) => (item.id || item.word) === prevWordOrId);
      const resolvedId = existing?.id || updated.id || `lug-${Date.now()}`;
      const nextEntry = { ...updated, id: resolvedId };
      setLugatEntries((prev) =>
        prev.map((item) => ((item.id || item.word) === prevWordOrId ? nextEntry : item))
      );
      const res = await saveCollectionDoc(
        'lugatEntries',
        resolvedId,
        nextEntry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setLugatEntries(prevEntries);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${updated.word}" sözlük kaydı güncellendi.`);
    },
    [lugatEntries, reportSaveFailure, showToast]
  );

  const handleDeleteLugatEntry = useCallback(
    async (wordOrId: string) => {
      const prevEntries = lugatEntries;
      const target = lugatEntries.find((item) => (item.id || item.word) === wordOrId);
      setLugatEntries((prev) => prev.filter((item) => (item.id || item.word) !== wordOrId));
      if (target?.id) {
        const res = await deleteCollectionDoc('lugatEntries', target.id);
        if (!res.ok) {
          setLugatEntries(prevEntries);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Sözlük kelimesi silindi.');
    },
    [lugatEntries, reportSaveFailure, showToast]
  );

  const handleAddCultureStory = useCallback(
    async (story: Omit<CultureStory, 'id'>) => {
      const prevStories = cultureStories;
      const entry: CultureStory = { ...story, id: `cul-${Date.now()}` };
      setCultureStories((prev) => [entry, ...prev]);
      const res = await savePublicCatalogDoc(
        'cultureStories',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setCultureStories(prevStories);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${story.title}" Müzik & Kültür bölümüne eklendi.`);
    },
    [cultureStories, reportSaveFailure, showToast]
  );

  const handleUpdateCultureStory = useCallback(
    async (updated: CultureStory) => {
      const prevStories = cultureStories;
      setCultureStories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      const res = await savePublicCatalogDoc(
        'cultureStories',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setCultureStories(prevStories);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${updated.title}" güncellendi.`);
    },
    [cultureStories, reportSaveFailure, showToast]
  );

  const handleDeleteCultureStory = useCallback(
    async (id: string) => {
      const prevStories = cultureStories;
      setCultureStories((prev) => prev.filter((c) => c.id !== id));
      const res = await deleteCollectionDoc('cultureStories', id);
      if (!res.ok) {
        setCultureStories(prevStories);
        reportSaveFailure(res);
        return;
      }
      showToast('Müzik & Kültür kaydı kaldırıldı.');
    },
    [cultureStories, reportSaveFailure, showToast]
  );

  const handleUpdateAboutConfig = useCallback(
    async (next: AboutConfig): Promise<boolean> => {
      const prevAbout = aboutConfig;
      setAboutConfig(next);
      const res = await saveAppSettingDoc('aboutConfig', next as unknown as Record<string, unknown>);
      if (!res.ok) {
        setAboutConfig(prevAbout);
        reportSaveFailure(res);
        return false;
      }
      showToast('Dernek Hakkında sayfası güncellendi.');
      return true;
    },
    [aboutConfig, reportSaveFailure, showToast]
  );

  const handleAddImportantPhone = useCallback(
    async (phone: Omit<ImportantPhone, 'id'>) => {
      const prevPhones = importantPhones;
      const entry: ImportantPhone = { ...phone, id: `phone-${Date.now()}` };
      setImportantPhones((prev) => [entry, ...prev]);
      const res = await savePublicCatalogDoc(
        'importantPhones',
        entry.id!,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setImportantPhones(prevPhones);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${phone.unit}" telefon rehberine eklendi.`);
    },
    [importantPhones, reportSaveFailure, showToast]
  );

  const handleUpdateImportantPhone = useCallback(
    async (updated: ImportantPhone) => {
      const prevPhones = importantPhones;
      const targetKey = updated.id || updated.unit;
      const docId = updated.id || sanitizeFirestoreId(updated.unit);
      const nextPhone: ImportantPhone = { ...updated, id: docId };
      setImportantPhones((prev) =>
        prev.map((row) => ((row.id || row.unit) === targetKey ? { ...row, ...nextPhone } : row))
      );
      const res = await savePublicCatalogDoc(
        'importantPhones',
        docId,
        nextPhone as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setImportantPhones(prevPhones);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${updated.unit}" telefon kaydı güncellendi.`);
    },
    [importantPhones, reportSaveFailure, showToast]
  );

  const handleDeleteImportantPhone = useCallback(
    async (idOrUnit: string) => {
      const prevPhones = importantPhones;
      const target = importantPhones.find((row) => (row.id || row.unit) === idOrUnit);
      setImportantPhones((prev) => prev.filter((row) => (row.id || row.unit) !== idOrUnit));
      if (target?.id) {
        const res = await deleteCollectionDoc('importantPhones', target.id);
        if (!res.ok) {
          setImportantPhones(prevPhones);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Telefon kaydı silindi.');
    },
    [importantPhones, reportSaveFailure, showToast]
  );

  const handleSubmitRequest = useCallback(
    (typeLabel: string, title: string, detail: string) => {
      const entry: AidRequestRecord = {
        id: `aid-${Date.now()}`,
        applicantName: session?.fullName || 'Üye',
        applicantPhone: session?.phone || '-',
        category: typeLabel,
        title,
        detail,
        status: 'İnceleniyor',
        dateLabel: formatTurkishTimestamp(new Date()),
      };
      setAidRequests((prev) => [entry, ...prev]);
      void saveCollectionDoc('aidRequests', entry.id, {
        ...(entry as unknown as Record<string, unknown>),
        ...(session?.authKey ? { ownerAuthKey: session.authKey } : {}),
      });
      showToast(`${typeLabel} (${title}) yönetime iletildi.`);
    },
    [session, showToast]
  );

  const sendWelcomeNotification = useCallback((member: MemberRecord) => {
    const nowMs = Date.now();
    const formattedName = formatPersonName(member.fullName);
    const welcomeNotification: AppNotification = {
      id: `not-welcome-${member.id}-${nowMs}`,
      title: `Hoşgeldiniz, ${formattedName}!`,
      detail:
        'Şıhlı Yardımlaşma ve Dayanışma Derneği üyeliğiniz onaylandı. Dernek duyurularına, etkinliklere ve tüm üye hizmetlerine artık tam erişebilirsiniz.',
      timeLabel: 'Şimdi',
      read: false,
      targetTab: 'home',
      recipientMemberId: member.id,
      recipientPhone: member.phone,
      isBroadcast: false,
    };
    setNotifications((prev) => [welcomeNotification, ...prev]);
    void saveCollectionDoc(
      'notifications',
      welcomeNotification.id,
      welcomeNotification as unknown as Record<string, unknown>
    );
  }, []);

  const handleUpdateMemberStatus = useCallback(
    async (memberId: string, nextStatus: 'Aktif' | 'Onaylandı' | 'Onay Bekliyor') => {
      const prevMembers = members;
      const target = members.find((m) => m.id === memberId);
      if (!target || target.status === nextStatus) return;

      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, status: nextStatus } : m))
      );
      const res = await updateMemberStatusByAdmin(target, nextStatus);
      if (!res.ok) {
        setMembers(prevMembers);
        reportSaveFailure(res);
        return;
      }

      const targetDigits = target.phone.replace(/\D/g, '');
      setSession((prev) => {
        if (!prev) return prev;
        const sessionDigits = prev.phone.replace(/\D/g, '');
        if (
          (targetDigits && sessionDigits === targetDigits) ||
          prev.fullName.toLowerCase() === target.fullName.toLowerCase()
        ) {
          return { ...prev, status: nextStatus };
        }
        return prev;
      });

      const wasApproved = target.status === 'Aktif' || target.status === 'Onaylandı';
      if (nextStatus === 'Onaylandı' && !wasApproved) {
        sendWelcomeNotification(target);
        showToast(
          `${formatPersonName(target.fullName)} üyeliği "Onaylandı" olarak güncellendi ve Hoşgeldiniz bildirimi gönderildi.`
        );
      } else {
        showToast(
          `${formatPersonName(target.fullName)} üyelik durumu "${nextStatus}" olarak güncellendi.`
        );
      }
    },
    [members, reportSaveFailure, sendWelcomeNotification, showToast]
  );

  const handleToggleMemberStatus = useCallback(
    (memberId: string) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      const nextStatus =
        target.status === 'Aktif' || target.status === 'Onaylandı'
          ? 'Onay Bekliyor'
          : 'Onaylandı';
      void handleUpdateMemberStatus(memberId, nextStatus);
    },
    [handleUpdateMemberStatus, members]
  );

  const getNextAnnouncementTimestamp = useCallback(
    () =>
      Math.max(
        Date.now(),
        ...announcements.map((a) => (Number(a.createdTimestamp) || 0) + 1000)
      ),
    [announcements]
  );

  const handleApproveAnnouncement = useCallback(
    async (annId: string) => {
      const prevAnns = announcements;
      const target = announcements.find((a) => a.id === annId);
      if (target && target.category === 'dugun') {
        const conflict = findApprovedWeddingConflict(announcements, target.dateLabel, annId);
        if (conflict) {
          showToast(
            `${target.dateLabel} tarihinde zaten onaylı bir düğün (${conflict.title}) bulunuyor. Aynı güne ikinci düğün onaylanamaz.`
          );
          return;
        }
      }
      const nextTs = getNextAnnouncementTimestamp();
      const updatedTarget = target
        ? {
            ...target,
            approvalStatus: 'approved' as const,
            published: true,
            createdAt: 'Şimdi',
            createdTimestamp: nextTs,
          }
        : null;
      setAnnouncements((prev) =>
        sortAnnouncementsNewestFirst(
          prev.map((a) =>
            a.id === annId
              ? {
                  ...a,
                  approvalStatus: 'approved',
                  published: true,
                  createdAt: 'Şimdi',
                  createdTimestamp: nextTs,
                }
              : a
          )
        )
      );
      if (updatedTarget) {
        const res = await saveCollectionDoc(
          'announcements',
          annId,
          updatedTarget as unknown as Record<string, unknown>
        );
        if (!res.ok) {
          setAnnouncements(prevAnns);
          reportSaveFailure(res);
          return;
        }
        const catLabel = getAnnouncementCategoryLabel(updatedTarget.category);
        const notif: AppNotification = {
          id: `not-${Date.now()}`,
          title: `Yeni ${catLabel}: ${updatedTarget.title}`,
          detail: updatedTarget.summary || updatedTarget.description,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'announcements',
          isBroadcast: true,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast('Onaylandı, yayına alındı ve bildirimlere iletildi.');
    },
    [announcements, getNextAnnouncementTimestamp, reportSaveFailure, showToast]
  );

  const handleRejectAnnouncement = useCallback(
    async (annId: string) => {
      const prevAnns = announcements;
      const target = announcements.find((a) => a.id === annId);
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === annId ? { ...a, approvalStatus: 'rejected', published: false } : a
        )
      );
      if (target) {
        const res = await saveCollectionDoc('announcements', annId, {
          ...(target as unknown as Record<string, unknown>),
          approvalStatus: 'rejected',
          published: false,
        });
        if (!res.ok) {
          setAnnouncements(prevAnns);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Talep reddedildi.');
    },
    [announcements, reportSaveFailure, showToast]
  );

  const handleRevertAnnouncement = useCallback(
    async (annId: string) => {
      const prevAnns = announcements;
      const target = announcements.find((a) => a.id === annId);
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === annId ? { ...a, approvalStatus: 'pending', published: false } : a
        )
      );
      if (target) {
        const res = await saveCollectionDoc('announcements', annId, {
          ...(target as unknown as Record<string, unknown>),
          approvalStatus: 'pending',
          published: false,
        });
        if (!res.ok) {
          setAnnouncements(prevAnns);
          reportSaveFailure(res);
          return;
        }
      }
      showToast('Talep tekrar onay bekleyenler listesine alındı.');
    },
    [announcements, reportSaveFailure, showToast]
  );

  const handleToggleAnnouncementPublish = useCallback(
    async (annId: string) => {
      const prevAnns = announcements;
      const target = announcements.find((a) => a.id === annId);
      if (!target) return;
      const nextPublished = !target.published;
      const nextTs = nextPublished ? getNextAnnouncementTimestamp() : target.createdTimestamp;
      if (target.category === 'dugun' && nextPublished) {
        const conflict = findApprovedWeddingConflict(announcements, target.dateLabel, annId);
        if (conflict) {
          showToast(
            `${target.dateLabel} tarihinde zaten yayında olan başka bir düğün (${conflict.title}) var. Aynı güne ikinci düğün yayınlanamaz.`
          );
          return;
        }
      }
      setAnnouncements((prev) =>
        sortAnnouncementsNewestFirst(
          prev.map((a) =>
            a.id === annId
              ? {
                  ...a,
                  published: nextPublished,
                  ...(nextPublished
                    ? {
                        approvalStatus: 'approved' as const,
                        createdAt: 'Şimdi',
                        createdTimestamp: nextTs,
                      }
                    : {}),
                }
              : a
          )
        )
      );
      const res = await saveCollectionDoc('announcements', annId, {
        ...(target as unknown as Record<string, unknown>),
        published: nextPublished,
        ...(nextPublished
          ? {
              approvalStatus: 'approved',
              createdAt: 'Şimdi',
              createdTimestamp: nextTs,
            }
          : {}),
      });
      if (!res.ok) {
        setAnnouncements(prevAnns);
        reportSaveFailure(res);
        return;
      }
      if (nextPublished) {
        const catLabel = getAnnouncementCategoryLabel(target.category);
        const notif: AppNotification = {
          id: `not-${Date.now()}`,
          title: `Yeni ${catLabel}: ${target.title}`,
          detail: target.summary || target.description,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'announcements',
          isBroadcast: true,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast('Yayın durumu güncellendi.');
    },
    [announcements, getNextAnnouncementTimestamp, reportSaveFailure, showToast]
  );

  const handleDeleteAnnouncement = useCallback(
    async (annId: string) => {
      const prevAnns = announcements;
      setAnnouncements((prev) => prev.filter((a) => a.id !== annId));
      const res = await deleteCollectionDoc('announcements', annId);
      if (!res.ok) {
        setAnnouncements(prevAnns);
        reportSaveFailure(res);
        return;
      }
      showToast('Kayıt silindi.');
    },
    [announcements, reportSaveFailure, showToast]
  );

  const handleCreateAnnouncement = useCallback(
    async (payload: Omit<AnnouncementItem, 'id' | 'createdAt'>) => {
      if (
        payload.category === 'dugun' &&
        payload.approvalStatus === 'approved' &&
        payload.published
      ) {
        const conflict = findApprovedWeddingConflict(announcements, payload.dateLabel);
        if (conflict) {
          showToast(
            `${payload.dateLabel} tarihinde zaten onaylı bir düğün (${conflict.title}) bulunuyor. Aynı güne ikinci düğün eklenemez.`
          );
          return;
        }
      }
      const prevAnns = announcements;
      const nowMs = Date.now();
      const nextTs = getNextAnnouncementTimestamp();
      const newAnn: AnnouncementItem = {
        ...payload,
        id: `ann-${nowMs}`,
        createdAt: 'Şimdi',
        createdTimestamp: nextTs,
      };
      setAnnouncements((prev) => sortAnnouncementsNewestFirst([newAnn, ...prev]));
      const res = await saveCollectionDoc(
        'announcements',
        newAnn.id,
        newAnn as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setAnnouncements(prevAnns);
        reportSaveFailure(res);
        return;
      }
      if (newAnn.published && newAnn.approvalStatus === 'approved') {
        const catLabel = getAnnouncementCategoryLabel(newAnn.category);
        const notif: AppNotification = {
          id: `not-${nowMs}`,
          title: `Yeni ${catLabel}: ${newAnn.title}`,
          detail: newAnn.summary || newAnn.description,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'announcements',
          isBroadcast: true,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast('Yeni duyuru yayınlandı ve bildirimlere eklendi.');
    },
    [announcements, getNextAnnouncementTimestamp, reportSaveFailure, showToast]
  );

  const handleApproveOrderPayment = useCallback(
    async (orderId: string) => {
      const prevOrders = orders;
      const target = orders.find((o) => o.id === orderId);
      const updated = target
        ? {
            ...target,
            paymentVerified: true,
            status: 'Onaylandı & Hazırlanıyor' as const,
          }
        : null;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentVerified: true,
                status: 'Onaylandı & Hazırlanıyor',
              }
            : o
        )
      );
      if (updated) {
        const res = await updateOrderWithMirror(updated);
        if (!res.ok) {
          setOrders(prevOrders);
          reportSaveFailure(res);
          return;
        }
        const notif: AppNotification = {
          id: `not-${Date.now()}`,
          title: `${orderId} Havale/EFT Ödemesi Onaylandı`,
          detail: `${updated.totalAmount} TL tutarındaki ödemeniz onaylandı. Siparişiniz hazırlanıyor.`,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: 'profile',
          recipientPhone: updated.customerPhone,
          isBroadcast: false,
        };
        setNotifications((prev) => [notif, ...prev]);
        void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      }
      showToast(`${orderId} Havale/EFT ödemesi onaylandı, sipariş hazırlanıyor.`);
    },
    [orders, reportSaveFailure, showToast]
  );

  const handleAdvanceOrderStatus = useCallback(
    async (orderId: string) => {
      const prevOrders = orders;
      const target = orders.find((o) => o.id === orderId);
      if (!target || target.status === 'İptal Edildi') return;

      let nextStatus: OrderRecord['status'] = target.status;
      if (target.status === 'Havale/EFT Onayı Bekliyor') {
        nextStatus = 'Onaylandı & Hazırlanıyor';
      } else if (target.status === 'Onaylandı & Hazırlanıyor') {
        nextStatus = 'Teslimata İletildi';
      } else if (target.status === 'Teslimata İletildi') {
        nextStatus = 'Teslim Edildi';
      } else if (target.status === 'Teslim Edildi') {
        nextStatus = 'Teslim Edildi';
      }

      const updated: OrderRecord = {
        ...target,
        paymentVerified: true,
        status: nextStatus,
      };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      const res = await updateOrderWithMirror(updated);
      if (!res.ok) {
        setOrders(prevOrders);
        reportSaveFailure(res);
        return;
      }
      const notif: AppNotification = {
        id: `not-${Date.now()}`,
        title: `Sipariş Güncellemesi (${orderId})`,
        detail: `Sipariş durumunuz "${nextStatus}" olarak güncellendi. Teslimat: ${target.deliveryLocation}`,
        timeLabel: 'Şimdi',
        read: false,
        targetTab: 'profile',
        recipientPhone: target.customerPhone,
        isBroadcast: false,
      };
      setNotifications((prev) => [notif, ...prev]);
      void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      showToast(`${orderId} durumu: ${nextStatus}`);
    },
    [orders, reportSaveFailure, showToast]
  );

  const handleRevertOrderStatus = useCallback(
    async (orderId: string) => {
      const prevOrders = orders;
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;

      let prevStatus: OrderRecord['status'] = target.status;
      let nextVerified = target.paymentVerified;

      if (target.status === 'İptal Edildi') {
        prevStatus =
          target.paymentMethod === 'Havale / EFT' && !target.paymentVerified
            ? 'Havale/EFT Onayı Bekliyor'
            : 'Onaylandı & Hazırlanıyor';
      } else if (target.status === 'Teslim Edildi') {
        prevStatus = 'Teslimata İletildi';
      } else if (target.status === 'Teslimata İletildi') {
        prevStatus = 'Onaylandı & Hazırlanıyor';
      } else if (
        target.status === 'Onaylandı & Hazırlanıyor' &&
        target.paymentMethod === 'Havale / EFT'
      ) {
        prevStatus = 'Havale/EFT Onayı Bekliyor';
        nextVerified = false;
      }

      if (prevStatus === target.status) return;

      const updated: OrderRecord = {
        ...target,
        status: prevStatus,
        paymentVerified: nextVerified,
      };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      const res = await updateOrderWithMirror(updated);
      if (!res.ok) {
        setOrders(prevOrders);
        reportSaveFailure(res);
        return;
      }

      const notif: AppNotification = {
        id: `not-${Date.now()}`,
        title: `Sipariş Durumu Güncellendi (${orderId})`,
        detail: `${orderId} numaralı siparişin durumu "${prevStatus}" aşamasına geri alındı.`,
        timeLabel: 'Şimdi',
        read: false,
        targetTab: 'profile',
        recipientPhone: target.customerPhone,
        isBroadcast: false,
      };
      setNotifications((prev) => [notif, ...prev]);
      void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      showToast(`${orderId} geri alındı: ${prevStatus}`);
    },
    [orders, reportSaveFailure, showToast]
  );

  const handleCancelOrder = useCallback(
    async (orderId: string) => {
      const prevOrders = orders;
      const target = orders.find((o) => o.id === orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'İptal Edildi' } : o))
      );
      if (target) {
        const res = await updateOrderWithMirror({ ...target, status: 'İptal Edildi' });
        if (!res.ok) {
          setOrders(prevOrders);
          reportSaveFailure(res);
          return;
        }
      }
      const notif: AppNotification = {
        id: `not-${Date.now()}`,
        title: `Sipariş İptal Edildi (${orderId})`,
        detail: `${orderId} numaralı sipariş yönetici tarafından iptal edildi.`,
        timeLabel: 'Şimdi',
        read: false,
        targetTab: 'profile',
        recipientPhone: target?.customerPhone,
        isBroadcast: false,
      };
      setNotifications((prev) => [notif, ...prev]);
      void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      showToast(`${orderId} numaralı sipariş iptal edildi.`);
    },
    [orders, reportSaveFailure, showToast]
  );

  const handleSync405Schedule = useCallback(async () => {
    const prevBus = busSchedules;
    setBusSchedules(INITIAL_BUS_SCHEDULES);
    const results = await Promise.all(
      INITIAL_BUS_SCHEDULES.map((row) =>
        savePublicCatalogDoc('busSchedules', row.id, row as unknown as Record<string, unknown>)
      )
    );
    const failed = results.find((r) => !r.ok);
    if (failed) {
      setBusSchedules(prevBus);
      reportSaveFailure(failed);
      return;
    }
    showToast('ABB 405 Akçatur–Tekel–Pozantı sefer saatleri resmi tarife ile güncellendi.');
  }, [busSchedules, reportSaveFailure, showToast]);

  const handleAddBusSchedule = useCallback(
    async (row: Omit<BusScheduleRow, 'id'>) => {
      const prevBus = busSchedules;
      const entry: BusScheduleRow = { ...row, id: `bus-${Date.now()}` };
      setBusSchedules((prev) => [...prev, entry]);
      const res = await savePublicCatalogDoc(
        'busSchedules',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setBusSchedules(prevBus);
        reportSaveFailure(res);
        return;
      }
      showToast('Yeni ulaşım seferi eklendi.');
    },
    [busSchedules, reportSaveFailure, showToast]
  );

  const handleUpdateBusSchedule = useCallback(
    async (updated: BusScheduleRow) => {
      const prevBus = busSchedules;
      setBusSchedules((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      const res = await savePublicCatalogDoc(
        'busSchedules',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setBusSchedules(prevBus);
        reportSaveFailure(res);
        return;
      }
      showToast('Ulaşım saati güncellendi.');
    },
    [busSchedules, reportSaveFailure, showToast]
  );

  const handleDeleteBusSchedule = useCallback(
    async (id: string) => {
      const prevBus = busSchedules;
      setBusSchedules((prev) => prev.filter((b) => b.id !== id));
      const res = await deleteCollectionDoc('busSchedules', id);
      if (!res.ok) {
        setBusSchedules(prevBus);
        reportSaveFailure(res);
        return;
      }
      showToast('Sefer listeden kaldırıldı.');
    },
    [busSchedules, reportSaveFailure, showToast]
  );

  const handleAddDolmusStop = useCallback(
    async (stop: Omit<DolmusStopRecord, 'id'>): Promise<boolean> => {
      const prevStops = dolmusStops;
      const entry: DolmusStopRecord = { ...stop, id: `dolmus-${Date.now()}` };
      setDolmusStops((prev) => [...prev, entry]);
      const res = await savePublicCatalogDoc(
        'dolmusStops',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setDolmusStops(prevStops);
        reportSaveFailure(res);
        return false;
      }
      showToast(`${stop.stopName} durak listesine eklendi.`);
      return true;
    },
    [dolmusStops, reportSaveFailure, showToast]
  );

  const handleUpdateDolmusStop = useCallback(
    async (updated: DolmusStopRecord): Promise<boolean> => {
      const prevStops = dolmusStops;
      setDolmusStops((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      const res = await savePublicCatalogDoc(
        'dolmusStops',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setDolmusStops(prevStops);
        reportSaveFailure(res);
        return false;
      }
      showToast(`${updated.stopName} bilgileri güncellendi.`);
      return true;
    },
    [dolmusStops, reportSaveFailure, showToast]
  );

  const handleDeleteDolmusStop = useCallback(
    async (id: string): Promise<boolean> => {
      const prevStops = dolmusStops;
      setDolmusStops((prev) => prev.filter((d) => d.id !== id));
      const res = await deleteCollectionDoc('dolmusStops', id);
      if (!res.ok) {
        setDolmusStops(prevStops);
        reportSaveFailure(res);
        return false;
      }
      showToast('Dolmuş durağı kaldırıldı.');
      return true;
    },
    [dolmusStops, reportSaveFailure, showToast]
  );

  const handleAddAdBanner = useCallback(
    async (ad: Omit<AdBannerItem, 'id'>) => {
      const prevAds = adBanners;
      const entry: AdBannerItem = { ...ad, id: `ad-${Date.now()}` };
      setAdBanners((prev) => sortSponsorsMainFirst([entry, ...prev]));
      const res = await savePublicCatalogDoc(
        'adBanners',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setAdBanners(prevAds);
        reportSaveFailure(res);
        return;
      }
      showToast(`${ad.sponsorName} sponsor reklamı yayınlandı.`);
    },
    [adBanners, reportSaveFailure, showToast]
  );

  const handleUpdateAdBanner = useCallback(
    async (updated: AdBannerItem) => {
      const prevAds = adBanners;
      setAdBanners((prev) =>
        sortSponsorsMainFirst(prev.map((a) => (a.id === updated.id ? updated : a)))
      );
      const res = await savePublicCatalogDoc(
        'adBanners',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setAdBanners(prevAds);
        reportSaveFailure(res);
        return;
      }
      showToast(`${updated.sponsorName} reklamı güncellendi.`);
    },
    [adBanners, reportSaveFailure, showToast]
  );

  const handleDeleteAdBanner = useCallback(
    async (id: string) => {
      const prevAds = adBanners;
      setAdBanners((prev) => prev.filter((a) => a.id !== id));
      const res = await deleteCollectionDoc('adBanners', id);
      if (!res.ok) {
        setAdBanners(prevAds);
        reportSaveFailure(res);
        return;
      }
      showToast('Sponsor reklamı kaldırıldı.');
    },
    [adBanners, reportSaveFailure, showToast]
  );

  const handleAddPromoSlide = useCallback(
    async (slide: Omit<PromoSlide, 'id'>) => {
      const prevSlides = promoSlides;
      const isPublished = slide.published !== false;
      const entry: PromoSlide = { ...slide, published: isPublished, id: `slide-${Date.now()}` };
      setPromoSlides((prev) => [entry, ...prev]);
      const res = await saveCollectionDoc(
        'promoSlides',
        entry.id,
        entry as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setPromoSlides(prevSlides);
        reportSaveFailure(res);
        return;
      }
      showToast(
        isPublished
          ? `"${slide.title}" reklamı ana sayfada yayınlandı.`
          : `"${slide.title}" reklam taslak olarak kaydedildi.`
      );
    },
    [promoSlides, reportSaveFailure, showToast]
  );

  const handleUpdatePromoSlide = useCallback(
    async (updated: PromoSlide) => {
      const prevSlides = promoSlides;
      setPromoSlides((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      const res = await saveCollectionDoc(
        'promoSlides',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setPromoSlides(prevSlides);
        reportSaveFailure(res);
        return;
      }
      showToast(`"${updated.title}" reklam içeriği güncellendi.`);
    },
    [promoSlides, reportSaveFailure, showToast]
  );

  const handleTogglePromoSlidePublish = useCallback(
    async (id: string) => {
      const prevSlides = promoSlides;
      const target = promoSlides.find((s) => s.id === id);
      if (!target) return;
      const nextPublished = !(target.published !== false);
      setPromoSlides((prev) =>
        prev.map((s) => (s.id === id ? { ...s, published: nextPublished } : s))
      );
      const res = await saveCollectionDoc('promoSlides', id, {
        ...(target as unknown as Record<string, unknown>),
        published: nextPublished,
      });
      if (!res.ok) {
        setPromoSlides(prevSlides);
        reportSaveFailure(res);
        return;
      }
      showToast(
        nextPublished
          ? `"${target.title}" reklamı tekrar yayına alındı.`
          : `"${target.title}" reklamı yayından kaldırıldı.`
      );
    },
    [promoSlides, reportSaveFailure, showToast]
  );

  const handleDeletePromoSlide = useCallback(
    async (id: string) => {
      const prevSlides = promoSlides;
      setPromoSlides((prev) => prev.filter((s) => s.id !== id));
      const res = await deleteCollectionDoc('promoSlides', id);
      if (!res.ok) {
        setPromoSlides(prevSlides);
        reportSaveFailure(res);
        return;
      }
      showToast('Reklam bannerı tamamen silindi.');
    },
    [promoSlides, reportSaveFailure, showToast]
  );

  const handleSendOrScheduleNotification = useCallback(
    async (payload: {
      title: string;
      detail: string;
      targetTab: NavTab;
      mode: 'immediate' | 'scheduled';
      scheduledDate?: string;
      scheduledTime?: string;
    }) => {
      const prevScheduled = scheduledNotifications;
      const prevNotifs = notifications;
      const nowMs = Date.now();
      const nowLabel = formatTurkishTimestamp(new Date(nowMs));
      const isoTarget =
        payload.mode === 'scheduled' && payload.scheduledDate && payload.scheduledTime
          ? new Date(`${payload.scheduledDate}T${payload.scheduledTime}:00`).toISOString()
          : new Date(nowMs).toISOString();
      const targetMs = Date.parse(isoTarget);
      const sendImmediately =
        payload.mode === 'immediate' || !Number.isFinite(targetMs) || targetMs <= nowMs;

      const scheduledLabel =
        payload.mode === 'scheduled' && payload.scheduledDate && payload.scheduledTime
          ? `${payload.scheduledDate.split('-').reverse().join('.')} · ${payload.scheduledTime}`
          : nowLabel;

      const record: ScheduledNotificationRecord = {
        id: `sched-${nowMs}`,
        title: payload.title,
        detail: payload.detail,
        targetTab: payload.targetTab,
        mode: payload.mode,
        scheduledForIso: isoTarget,
        scheduledLabel,
        status: sendImmediately ? 'Gönderildi' : 'Bekliyor',
        createdAt: nowLabel,
        sentAt: sendImmediately ? nowLabel : undefined,
      };

      setScheduledNotifications((prev) => [record, ...prev]);
      const schedRes = await saveCollectionDoc(
        'scheduledNotifications',
        record.id,
        record as unknown as Record<string, unknown>
      );
      if (!schedRes.ok) {
        setScheduledNotifications(prevScheduled);
        reportSaveFailure(schedRes);
        return;
      }

      if (sendImmediately) {
        const notif: AppNotification = {
          id: `not-admin-${nowMs}`,
          title: payload.title,
          detail: payload.detail,
          timeLabel: 'Şimdi',
          read: false,
          targetTab: payload.targetTab,
          isBroadcast: payload.targetTab !== 'dashboard',
        };
        setNotifications((prev) => [notif, ...prev]);
        const notifRes = await saveCollectionDoc(
          'notifications',
          notif.id,
          notif as unknown as Record<string, unknown>
        );
        if (!notifRes.ok) {
          setNotifications(prevNotifs);
          reportSaveFailure(notifRes);
          return;
        }
        showToast('Bildirim tüm üyelere ve telefon bildirim ekranına gönderildi.');
      } else {
        showToast(`Bildirim ${scheduledLabel} için zamanlandı.`);
      }
    },
    [notifications, reportSaveFailure, scheduledNotifications, showToast]
  );

  const handleTriggerScheduledNow = useCallback(
    async (id: string) => {
      const prevScheduled = scheduledNotifications;
      const target = scheduledNotifications.find((s) => s.id === id);
      if (!target || target.status === 'Gönderildi') return;
      const nowLabel = formatTurkishTimestamp(new Date());
      setScheduledNotifications((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'Gönderildi', sentAt: nowLabel } : s))
      );
      const res = await saveCollectionDoc('scheduledNotifications', id, {
        ...(target as unknown as Record<string, unknown>),
        status: 'Gönderildi',
        sentAt: nowLabel,
      });
      if (!res.ok) {
        setScheduledNotifications(prevScheduled);
        reportSaveFailure(res);
        return;
      }
      const notif: AppNotification = {
        id: `not-sched-now-${Date.now()}`,
        title: target.title,
        detail: target.detail,
        timeLabel: 'Şimdi',
        read: false,
        targetTab: target.targetTab,
        isBroadcast: target.targetTab !== 'dashboard',
      };
      setNotifications((prev) => [notif, ...prev]);
      void saveCollectionDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      showToast(`"${target.title}" bildirimi hemen gönderildi.`);
    },
    [reportSaveFailure, scheduledNotifications, showToast]
  );

  const handleDeleteScheduledNotification = useCallback(
    async (id: string) => {
      const prevScheduled = scheduledNotifications;
      setScheduledNotifications((prev) => prev.filter((s) => s.id !== id));
      const res = await deleteCollectionDoc('scheduledNotifications', id);
      if (!res.ok) {
        setScheduledNotifications(prevScheduled);
        reportSaveFailure(res);
        return;
      }
      cancelNativeScheduledNotification(id).catch(() => undefined);
      showToast('Bildirim kaydı kaldırıldı.');
    },
    [reportSaveFailure, scheduledNotifications, showToast]
  );

  const handleUpdateDailyNotificationConfig = useCallback(
    async (next: DailyNotificationConfig): Promise<boolean> => {
      const prevConfig = dailyNotificationConfig;
      const normalized = normalizeDailyNotificationConfig(next);
      setDailyNotificationConfig(normalized);
      syncLocalStorageSetting('sihli-daily-notif-config-v1', normalized);
      const res = await saveAppSettingDoc(
        'dailyNotificationConfig',
        normalized as unknown as Record<string, unknown>
      );
      if (!res.ok) {
        setDailyNotificationConfig(prevConfig);
        syncLocalStorageSetting('sihli-daily-notif-config-v1', prevConfig);
        reportSaveFailure(res);
        return false;
      }
      void seedInitialFirestoreData();
      const count = normalized.dailyCount ?? 5;
      showToast(
        normalized.enabled
          ? `Günlük otomatik bildirimler güncellendi (Günde ${count} vakit).`
          : 'Günlük otomatik bildirimler duraklatıldı.'
      );
      return true;
    },
    [dailyNotificationConfig, reportSaveFailure, showToast]
  );

  const handleUpdateNotificationPool = useCallback(
    async (next: NotificationPoolItem[]): Promise<boolean> => {
      const prevPool = notificationPool;
      const normalized = normalizeNotificationPool(next);
      setNotificationPool(normalized);
      syncLocalStorageSetting('sihli-notification-pool-v1', normalized);
      const res = await saveAppSettingDoc('notificationPool', {
        items: normalized,
        updatedAt: new Date().toISOString(),
      });
      if (!res.ok) {
        setNotificationPool(prevPool);
        syncLocalStorageSetting('sihli-notification-pool-v1', prevPool);
        reportSaveFailure(res);
        return false;
      }
      void seedInitialFirestoreData();
      showToast(`Bildirim havuzu kaydedildi (${normalized.length} bildirim).`);
      return true;
    },
    [notificationPool, reportSaveFailure, showToast]
  );

  useEffect(() => {
    registerNotificationServiceWorker((tab, serviceTab) => {
      setShowWelcomeSplash(false);
      setNotificationsModalOpen(false);
      setSearchModalOpen(false);
      setCartModalOpen(false);
      setCreateModalOpen(false);
      setSelectedSponsor(null);
      setSelectedAnnouncement(null);
      if (!session || (session.role !== 'admin' && session.status === 'Onay Bekliyor')) {
        pendingNotificationTargetRef.current = { tab, serviceTab };
        return;
      }
      handleNavigate(tab, serviceTab);
    }).catch(() => undefined);
  }, [handleNavigate, session]);

  if (!session) {
    if (showWelcomeSplash) {
      return <WelcomeSplashView onContinue={() => setShowWelcomeSplash(false)} />;
    }
    return (
      <AuthView
        members={members}
        onLoginSuccess={handleLoginSuccess}
        onRegisterMember={handleRegisterMember}
      />
    );
  }

  const supportWhatsappPhone =
    socialMedia.whatsappPhone?.trim() || aboutConfig.phone || '05363737902';

  if (session.role !== 'admin' && session.status === 'Onay Bekliyor') {
    return (
      <>
        <PendingApprovalView
          session={session}
          supportWhatsappPhone={supportWhatsappPhone}
          isDark={isDark}
          onToggleDark={toggleDarkMode}
          onRefreshStatus={handleRefreshPendingStatus}
          onLogout={handleLogout}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#202124] text-white text-xs font-medium shadow-lg whitespace-nowrap"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  const sessionDigits = session.phone.replace(/\D/g, '');
  const currentMemberRecord = members.find(
    (m) =>
      (sessionDigits && m.phone.replace(/\D/g, '') === sessionDigits) ||
      m.fullName.toLowerCase() === session.fullName.toLowerCase()
  );
  const isNotificationVisibleToSession = (n: AppNotification) => {
    if (n.targetTab === 'dashboard' && session.role !== 'admin') return false;
    if (!n.recipientMemberId && !n.recipientPhone) return true;
    const recipientDigits = (n.recipientPhone || '').replace(/\D/g, '');
    if (recipientDigits && sessionDigits && recipientDigits === sessionDigits) return true;
    if (n.recipientMemberId && currentMemberRecord?.id === n.recipientMemberId) return true;
    return false;
  };
  const visibleNotifications = notifications.filter(isNotificationVisibleToSession);
  const unreadNotifications = visibleNotifications.filter((n) => !n.read).length;
  const publishedApprovedAnnouncements = announcements.filter(
    (a) => a.published && a.approvalStatus === 'approved'
  );
  const unreadAnnouncements = publishedApprovedAnnouncements.filter(
    (a) => !readAnnouncementIds.includes(a.id)
  ).length;
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const firstName = formatPersonName(session.fullName.split(' ')[0] || session.fullName);

  return (
    <>
      <AppShell
        activeTab={activeTab}
        isDark={isDark}
        isAdmin={session.role === 'admin'}
        onToggleDark={toggleDarkMode}
        onSelectTab={(tab) => handleNavigate(tab)}
        onOpenPhotoShare={handleOpenPhotoShare}
        onOpenSearch={() => setSearchModalOpen(true)}
        onOpenNotifications={() => setNotificationsModalOpen(true)}
        onOpenCart={() => setCartModalOpen(true)}
        unreadNotifications={unreadNotifications}
        unreadAnnouncements={unreadAnnouncements}
        cartCount={cartCount}
        memberName={session.fullName}
        memberPhone={session.phone}
        memberAvatar={session.avatar}
        supportWhatsappPhone={supportWhatsappPhone}
      >
        {activeTab === 'home' && (
          <HomeView
            memberFirstName={firstName}
            memberFullName={session.fullName}
            slides={promoSlides.filter((slide) => slide.published !== false)}
            adBanners={adBanners}
            announcements={announcements}
            unreadAnnouncements={unreadAnnouncements}
            readAnnouncementIds={readAnnouncementIds}
            eventApplications={eventApplications}
            posts={posts}
            blockedUsers={blockedUsers}
            products={products}
            youtubeConfig={youtubeConfig}
            socialMedia={socialMedia}
            prayerLocation={prayerLocation}
            onNavigate={handleNavigate}
            onSelectAnnouncement={handleSelectAnnouncement}
            onSelectSponsor={setSelectedSponsor}
            onToggleLike={handleToggleLike}
            onOpenPhotoShare={handleOpenPhotoShare}
          />
        )}

        {activeTab === 'services' && (
          <ServicesView
            activeTab={activeServiceTab}
            viewMode={serviceViewMode}
            onChangeViewMode={setServiceViewMode}
            onChangeTab={setActiveServiceTab}
            onBackHome={() => handleNavigate('home')}
            memberName={session.fullName}
            memberPhone={session.phone}
            isAdmin={session.role === 'admin'}
            announcements={announcements}
            jobApplications={jobApplications}
            contactMessages={contactMessages}
            volunteers={volunteers}
            volunteerAreas={volunteerAreas}
            aidRequests={aidRequests}
            posts={posts}
            galleryPhotos={galleryPhotos}
            lugatEntries={lugatEntries}
            dailyNotificationConfig={dailyNotificationConfig}
            cultureStories={cultureStories}
            aboutConfig={aboutConfig}
            boardMembers={boardMembers}
            importantPhones={importantPhones}
            officialInstitutions={officialInstitutions}
            surveys={surveys}
            villageIssues={villageIssues}
            memberAuthKey={session.authKey || session.memberId}
            prayerLocation={prayerLocation}
            onUpdatePrayerLocation={handleUpdatePrayerLocation}
            busSchedules={busSchedules}
            dolmusStops={dolmusStops}
            adBanners={adBanners}
            socialMedia={socialMedia}
            blockedUsers={blockedUsers}
            onSelectAnnouncement={handleSelectAnnouncement}
            onSelectSponsor={setSelectedSponsor}
            onAddAdBanner={handleAddAdBanner}
            onSubmitJobApplication={handleSubmitJobApplication}
            onSubmitContactMessage={handleSubmitContactMessage}
            onSubmitVolunteer={handleSubmitVolunteer}
            onSubmitAidRequest={handleSubmitAidRequest}
            onReplyJobApplication={handleReplyJobApplication}
            onReplyContactMessage={handleReplyContactMessage}
            onReplyVolunteer={handleReplyVolunteer}
            onReplyAidRequest={handleReplyAidRequest}
            onReplyAnnouncement={handleReplyAnnouncement}
            onVoteSurvey={handleVoteSurvey}
            onSubmitVillageIssue={handleSubmitVillageIssue}
            onReplyVillageIssue={handleReplyVillageIssue}
            onToggleLike={handleToggleLike}
            onAddComment={handleAddComment}
            onEditComment={handleEditComment}
            onDeleteComment={handleDeleteComment}
            onDeletePost={handleDeletePost}
            onBlockUser={handleBlockUser}
            onReportContent={handleReportContent}
            onAddGalleryPhoto={handleAddGalleryPhoto}
            onAddLugatEntry={handleAddLugatEntry}
            onOpenPhotoShare={handleOpenPhotoShare}
            onOpenWeddingCreate={(preselectedDate) =>
              handleOpenSubmission('wedding', preselectedDate)
            }
            onOpenJobCreate={() => handleOpenSubmission('job')}
            onOpenSubmission={handleOpenSubmission}
            onNavigateToAnnouncements={() => handleNavigate('announcements')}
            onNotify={showToast}
          />
        )}

        {activeTab === 'store' && (
          <StoreView
            products={products}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onOpenCart={() => setCartModalOpen(true)}
          />
        )}

        {activeTab === 'announcements' && (
          <AnnouncementsView
            announcements={announcements}
            eventApplications={eventApplications}
            readAnnouncementIds={readAnnouncementIds}
            memberName={session.fullName}
            onSelectAnnouncement={handleSelectAnnouncement}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            memberName={session.fullName}
            memberPhone={session.phone}
            memberNeighborhood={session.neighborhood}
            memberVillageAddress={session.villageAddress}
            memberAdanaAddress={session.adanaAddress}
            memberStatus={session.status}
            memberAvatar={session.avatar}
            supportWhatsappPhone={supportWhatsappPhone}
            isAdmin={session.role === 'admin'}
            isDark={isDark}
            onToggleDark={toggleDarkMode}
            notificationsEnabled={notificationsEnabled}
            onToggleNotificationsEnabled={handleToggleNotificationsEnabled}
            orders={orders}
            eventApplications={eventApplications}
            volunteers={volunteers}
            blockedUsers={blockedUsers}
            onUnblockUser={handleUnblockUser}
            onUpdateProfile={(name, phone, villageAddr, adanaAddr) => {
              const formatted = formatPersonName(name);
              const oldDigits = session.phone.replace(/\D/g, '');
              if (session.authKey) {
                void syncMemberProfileSelf(session.authKey, {
                  fullName: formatted,
                  phone,
                  neighborhood: villageAddr,
                  villageAddress: villageAddr,
                  adanaAddress: adanaAddr,
                });
              }
              setMembers((prevMembers) =>
                prevMembers.map((m) => {
                  const mDigits = m.phone.replace(/\D/g, '');
                  if (
                    (oldDigits && mDigits === oldDigits) ||
                    m.fullName.toLowerCase() === session.fullName.toLowerCase()
                  ) {
                    return {
                      ...m,
                      fullName: formatted,
                      phone,
                      neighborhood: villageAddr,
                      villageAddress: villageAddr,
                      adanaAddress: adanaAddr,
                    };
                  }
                  return m;
                })
              );
              setSession((prev) =>
                prev
                  ? {
                      ...prev,
                      fullName: formatted,
                      phone,
                      neighborhood: villageAddr,
                      villageAddress: villageAddr,
                      adanaAddress: adanaAddr,
                    }
                  : prev
              );
            }}
            onUpdatePassword={handleUpdatePassword}
            onDeleteAccount={handleDeleteAccount}
            onUpdateAvatar={handleUpdateAvatar}
            onLogout={handleLogout}
            onNotify={showToast}
          />
        )}

        {activeTab === 'dashboard' && session.role === 'admin' && (
          <DashboardView
            members={members}
            announcements={announcements}
            eventApplications={eventApplications}
            jobApplications={jobApplications}
            contactMessages={contactMessages}
            volunteers={volunteers}
            volunteerAreas={volunteerAreas}
            onAddVolunteerArea={handleAddVolunteerArea}
            onUpdateVolunteerArea={handleUpdateVolunteerArea}
            onDeleteVolunteerArea={handleDeleteVolunteerArea}
            aidRequests={aidRequests}
            orders={orders}
            products={products}
            busSchedules={busSchedules}
            dolmusStops={dolmusStops}
            promoSlides={promoSlides}
            onAddPromoSlide={handleAddPromoSlide}
            onUpdatePromoSlide={handleUpdatePromoSlide}
            onTogglePromoSlidePublish={handleTogglePromoSlidePublish}
            onDeletePromoSlide={handleDeletePromoSlide}
            adBanners={adBanners}
            posts={posts}
            postsCount={posts.length}
            youtubeConfig={youtubeConfig}
            onUpdateYouTubeConfig={handleUpdateYouTubeConfig}
            isDark={isDark}
            onToggleDark={toggleDarkMode}
            notificationsEnabled={notificationsEnabled}
            onToggleNotificationsEnabled={handleToggleNotificationsEnabled}
            onBackToApp={() => handleNavigate('home')}
            onLogout={handleLogout}
            onToggleMemberStatus={handleToggleMemberStatus}
            onUpdateMemberStatus={handleUpdateMemberStatus}
            onApproveAnnouncement={handleApproveAnnouncement}
            onRejectAnnouncement={handleRejectAnnouncement}
            onRevertAnnouncement={handleRevertAnnouncement}
            onToggleAnnouncementPublish={handleToggleAnnouncementPublish}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onCreateAnnouncement={handleCreateAnnouncement}
            onApprovePost={handleApprovePost}
            onRejectPost={handleRejectPost}
            onDeletePost={handleDeletePost}
            onDeleteComment={handleDeleteComment}
            onDecideEventApplication={handleDecideEventApplication}
            onDecideJobApplication={handleDecideJobApplication}
            onMarkContactReplied={handleMarkContactReplied}
            onRevertContactReplied={handleRevertContactReplied}
            onDecideVolunteer={handleDecideVolunteer}
            onDecideAidRequest={handleDecideAidRequest}
            onApproveOrderPayment={handleApproveOrderPayment}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onRevertOrderStatus={handleRevertOrderStatus}
            onCancelOrder={handleCancelOrder}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onToggleProductStock={handleToggleProductStock}
            cultureStories={cultureStories}
            onAddCultureStory={handleAddCultureStory}
            onUpdateCultureStory={handleUpdateCultureStory}
            onDeleteCultureStory={handleDeleteCultureStory}
            lugatEntries={lugatEntries}
            onAddLugatEntry={handleAddLugatEntry}
            onUpdateLugatEntry={handleUpdateLugatEntry}
            onDeleteLugatEntry={handleDeleteLugatEntry}
            onApproveLugatEntry={handleApproveLugatEntry}
            onRejectLugatEntry={handleRejectLugatEntry}
            galleryPhotos={galleryPhotos}
            onAddGalleryPhoto={handleAddGalleryPhoto}
            onUpdateGalleryPhoto={handleUpdateGalleryPhoto}
            onDeleteGalleryPhoto={handleDeleteGalleryPhoto}
            onApproveGalleryPhoto={handleApproveGalleryPhoto}
            onRejectGalleryPhoto={handleRejectGalleryPhoto}
            aboutConfig={aboutConfig}
            onUpdateAboutConfig={handleUpdateAboutConfig}
            boardMembers={boardMembers}
            onAddBoardMember={handleAddBoardMember}
            onUpdateBoardMember={handleUpdateBoardMember}
            onDeleteBoardMember={handleDeleteBoardMember}
            bankTransferInfo={bankTransferInfo}
            onUpdateBankTransferInfo={handleUpdateBankTransferInfo}
            reports={reports}
            onResolveReport={handleResolveReport}
            onDeleteReport={handleDeleteReport}
            importantPhones={importantPhones}
            onAddImportantPhone={handleAddImportantPhone}
            onUpdateImportantPhone={handleUpdateImportantPhone}
            onDeleteImportantPhone={handleDeleteImportantPhone}
            onSync405Schedule={handleSync405Schedule}
            onAddBusSchedule={handleAddBusSchedule}
            onUpdateBusSchedule={handleUpdateBusSchedule}
            onDeleteBusSchedule={handleDeleteBusSchedule}
            onAddDolmusStop={handleAddDolmusStop}
            onUpdateDolmusStop={handleUpdateDolmusStop}
            onDeleteDolmusStop={handleDeleteDolmusStop}
            onAddAdBanner={handleAddAdBanner}
            onUpdateAdBanner={handleUpdateAdBanner}
            onDeleteAdBanner={handleDeleteAdBanner}
            socialMedia={socialMedia}
            onUpdateSocialMedia={handleUpdateSocialMedia}
            scheduledNotifications={scheduledNotifications}
            onSendOrScheduleNotification={handleSendOrScheduleNotification}
            onTriggerScheduledNow={handleTriggerScheduledNow}
            onDeleteScheduledNotification={handleDeleteScheduledNotification}
            onReplyJobApplication={handleReplyJobApplication}
            onReplyContactMessage={handleReplyContactMessage}
            onReplyVolunteer={handleReplyVolunteer}
            onReplyAidRequest={handleReplyAidRequest}
            onReplyAnnouncement={handleReplyAnnouncement}
            onNotify={showToast}
            dailyNotificationConfig={dailyNotificationConfig}
            onUpdateDailyNotificationConfig={handleUpdateDailyNotificationConfig}
            notificationPool={notificationPool}
            onUpdateNotificationPool={handleUpdateNotificationPool}
            officialInstitutions={officialInstitutions}
            onAddOfficialInstitution={handleAddOfficialInstitution}
            onUpdateOfficialInstitution={handleUpdateOfficialInstitution}
            onDeleteOfficialInstitution={handleDeleteOfficialInstitution}
            surveys={surveys}
            onCreateSurvey={handleCreateSurvey}
            onToggleSurveyStatus={handleToggleSurveyStatus}
            onDeleteSurvey={handleDeleteSurvey}
            villageIssues={villageIssues}
            onForwardVillageIssue={handleForwardVillageIssue}
            onUpdateVillageIssueStatus={handleUpdateVillageIssueStatus}
            onReplyVillageIssue={handleReplyVillageIssue}
            onDeleteVillageIssue={handleDeleteVillageIssue}
            isFirebaseAdminVerified={isFirebaseAdmin}
            firebaseAdminEmail={firebaseUser?.email}
            onVerifyFirebaseAdmin={handleVerifyFirebaseAdmin}
          />
        )}
      </AppShell>

      <AnnouncementDetailModal
        item={selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
        onShareFeedback={showToast}
        eventApplications={eventApplications}
        currentMemberName={session.fullName}
        onSubmitEventApplication={handleSubmitEventApplication}
      />

      <SponsorDetailModal
        sponsor={selectedSponsor}
        onClose={() => setSelectedSponsor(null)}
        onNotify={showToast}
      />

      <CreateSheetModal
        key={`${createDefaultMode}-${createPhotoOnly ? 'photo' : 'sub'}-${createInitialWeddingDate}`}
        open={createModalOpen}
        onClose={() => {
          setCreateModalOpen(false);
          setCreateInitialWeddingDate('');
        }}
        defaultMode={createDefaultMode}
        photoOnly={createPhotoOnly}
        volunteerAreas={volunteerAreas}
        announcements={announcements}
        initialWeddingDate={createInitialWeddingDate}
        onPublishPost={handlePublishPost}
        onSubmitWeddingRequest={handleSubmitWeddingRequest}
        onSubmitJobProposal={handleSubmitJobProposal}
        onSubmitVolunteer={(payload) => {
          handleSubmitVolunteer(payload);
          handleNavigate('services', 'volunteer');
        }}
        onSubmitRequest={handleSubmitRequest}
      />

      <CartModal
        open={cartModalOpen}
        items={cart}
        bankTransferInfo={bankTransferInfo}
        defaultVillageAddress={session.villageAddress}
        defaultAdanaAddress={session.adanaAddress}
        onClose={() => setCartModalOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={handleClearCart}
        onCheckout={handleCheckout}
      />

      <NotificationsModal
        open={notificationsModalOpen}
        notifications={visibleNotifications}
        notificationsEnabled={notificationsEnabled}
        onToggleNotificationsEnabled={handleToggleNotificationsEnabled}
        onClose={() => setNotificationsModalOpen(false)}
        onMarkAllRead={() =>
          setNotifications((prev) =>
            prev.map((n) => (isNotificationVisibleToSession(n) ? { ...n, read: true } : n))
          )
        }
        onSelectTarget={(id, targetTab, targetServiceTab) => {
          setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, read: true } : n))
          );
          setNotificationsModalOpen(false);
          handleNavigate(targetTab, targetServiceTab);
        }}
      />

      <GlobalSearchModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        announcements={announcements}
        posts={posts}
        blockedUsers={blockedUsers}
        products={products}
        onSelectAnnouncement={handleSelectAnnouncement}
        onSelectPost={() => handleNavigate('services', 'community')}
        onSelectProduct={() => handleNavigate('store')}
        onAddToCart={handleAddToCart}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#202124] text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}
