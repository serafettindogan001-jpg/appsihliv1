import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  BellRing,
  BookOpen,
  Bus,
  Calendar,
  CalendarHeart,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Flag,
  HandHeart,
  ImagePlus,
  Landmark,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Moon,
  MoreVertical,
  Music,
  Package,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Shuffle,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Tag,
  Ticket,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
  Youtube,
} from 'lucide-react';
import type {
  AboutConfig,
  AboutSectionBlock,
  AdBannerItem,
  AidRequestRecord,
  AnnouncementCategory,
  AnnouncementItem,
  BankTransferConfig,
  BoardMember,
  BusScheduleRow,
  CommunityPost,
  ContactMessageRecord,
  CultureStory,
  DailyNotificationConfig,
  DailyPoolMixMode,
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
  PromoSlide,
  ReportRecord,
  ScheduledNotificationRecord,
  SocialMediaConfig,
  StoreProduct,
  SurveyPollRecord,
  VillageIssueRecord,
  VolunteerApplication,
  YouTubeConfig,
} from '../../types/sihli';
import {
  dispatchPhoneNotification,
  getPhoneNotificationPermission,
  requestPhoneNotificationPermission,
  type PhoneNotificationPermission,
} from '../../utils/phoneNotifications';
import {
  buildDailyNotificationsForDay,
  DEFAULT_DAILY_COUNT,
  DEFAULT_DAILY_SLOT_TIMES,
  getIstanbulDateParts,
  isQuietHourTime,
  normalizeDailyNotificationConfig,
  parseBulkNotificationLines,
} from '../../utils/dailyNotifications';
import { sortOfficialInstitutions, sortSponsorsMainFirst } from '../../utils/text';
import {
  ABB_405_OFFICIAL_URL,
  CULTURE_BANNER_IMAGE,
  DASHBOARD_WEEKLY_SERIES,
  DEFAULT_10_EVENT_QUESTIONS,
  HERO_MOUNTAIN_IMAGE,
  INITIAL_VOLUNTEER_AREAS,
  MEMBER_AVATAR_IMAGE,
  PRODUCT_MUG_IMAGE,
  PRODUCT_TSHIRT_IMAGE,
  SIHLI_LOGO_IMAGE,
} from '../../data/sihliData';
import { downloadCsvFile, downloadExcelWorkbook, type ExcelSheetData } from '../../utils/excelExport';
import { resolveYouTubePreview } from '../../utils/youtube';
import { buildMemberApprovedWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';
import {
  findApprovedWeddingConflict,
  parseWeddingDateKey,
} from '../../utils/weddingCalendar';
import type { GoogleAuthAttemptResult } from '../../services/sihliFirestore';
import { WeddingCalendar } from '../ui/WeddingCalendar';
import {
  FacebookIcon,
  InstagramIcon,
  JobListingIcon,
  SafeImage,
  SihliCrestLogo,
  TwitterXIcon,
  WhatsAppIcon,
} from '../ui/BrandMark';

interface DashboardViewProps {
  members: MemberRecord[];
  announcements: AnnouncementItem[];
  eventApplications: EventApplication[];
  jobApplications: JobApplicationRecord[];
  contactMessages: ContactMessageRecord[];
  volunteers: VolunteerApplication[];
  volunteerAreas?: string[];
  onAddVolunteerArea?: (area: string) => void;
  onUpdateVolunteerArea?: (oldArea: string, nextArea: string) => void;
  onDeleteVolunteerArea?: (area: string) => void;
  aidRequests: AidRequestRecord[];
  orders: OrderRecord[];
  products: StoreProduct[];
  busSchedules: BusScheduleRow[];
  dolmusStops: DolmusStopRecord[];
  promoSlides?: PromoSlide[];
  onAddPromoSlide?: (slide: Omit<PromoSlide, 'id'>) => void;
  onUpdatePromoSlide?: (slide: PromoSlide) => void;
  onTogglePromoSlidePublish?: (id: string) => void;
  onDeletePromoSlide?: (id: string) => void;
  adBanners: AdBannerItem[];
  posts: CommunityPost[];
  postsCount: number;
  youtubeConfig: YouTubeConfig;
  onUpdateYouTubeConfig: (next: YouTubeConfig) => Promise<boolean> | void;
  isDark: boolean;
  onToggleDark: () => void;
  notificationsEnabled?: boolean;
  onToggleNotificationsEnabled?: () => void;
  onBackToApp: () => void;
  onLogout: () => void;
  onToggleMemberStatus: (memberId: string) => void;
  onUpdateMemberStatus: (memberId: string, nextStatus: 'Onaylandı' | 'Onay Bekliyor') => void;
  onApproveAnnouncement: (annId: string) => void;
  onRejectAnnouncement: (annId: string) => void;
  onRevertAnnouncement: (annId: string) => void;
  onToggleAnnouncementPublish: (annId: string) => void;
  onDeleteAnnouncement: (annId: string) => void;
  onCreateAnnouncement: (payload: Omit<AnnouncementItem, 'id' | 'createdAt'>) => void;
  onApprovePost: (postId: string) => void;
  onRejectPost: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onDecideEventApplication: (appId: string, decision: 'approved' | 'rejected' | 'pending') => void;
  onDecideJobApplication: (appId: string, status: 'Onaylandı' | 'Reddedildi' | 'Değerlendiriliyor') => void;
  onMarkContactReplied: (msgId: string) => void;
  onRevertContactReplied: (msgId: string) => void;
  onDecideVolunteer: (volId: string, status: 'Onaylandı' | 'Reddedildi' | 'Bekliyor') => void;
  onDecideAidRequest: (
    reqId: string,
    status: 'Onaylandı' | 'Tamamlandı' | 'Reddedildi' | 'İnceleniyor'
  ) => void;
  onApproveOrderPayment: (orderId: string) => void;
  onAdvanceOrderStatus: (orderId: string) => void;
  onRevertOrderStatus: (orderId: string) => void;
  onCancelOrder: (orderId: string) => void;
  onAddProduct: (product: Omit<StoreProduct, 'id'>) => void;
  onUpdateProduct: (product: StoreProduct) => void;
  onDeleteProduct: (productId: string) => void;
  onToggleProductStock: (productId: string) => void;
  cultureStories: CultureStory[];
  onAddCultureStory: (story: Omit<CultureStory, 'id'>) => void;
  onUpdateCultureStory: (story: CultureStory) => void;
  onDeleteCultureStory: (id: string) => void;
  lugatEntries: LugatEntry[];
  onAddLugatEntry: (entry: LugatEntry) => void;
  onUpdateLugatEntry: (prevWordOrId: string, updated: LugatEntry) => void;
  onDeleteLugatEntry: (wordOrId: string) => void;
  onApproveLugatEntry: (wordOrId: string) => void;
  onRejectLugatEntry: (wordOrId: string) => void;
  galleryPhotos: GalleryPhoto[];
  onAddGalleryPhoto: (photo: Omit<GalleryPhoto, 'id' | 'dateLabel'>) => void;
  onUpdateGalleryPhoto: (photo: GalleryPhoto) => void;
  onDeleteGalleryPhoto: (id: string) => void;
  onApproveGalleryPhoto: (photoId: string) => void;
  onRejectGalleryPhoto: (photoId: string) => void;
  aboutConfig: AboutConfig;
  onUpdateAboutConfig: (next: AboutConfig) => Promise<boolean> | void;
  boardMembers: BoardMember[];
  onAddBoardMember: (member: Omit<BoardMember, 'id'>) => void;
  onUpdateBoardMember: (member: BoardMember) => void;
  onDeleteBoardMember: (idOrName: string) => void;
  bankTransferInfo: BankTransferConfig;
  onUpdateBankTransferInfo: (next: BankTransferConfig) => Promise<boolean> | void;
  reports: ReportRecord[];
  onResolveReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => void;
  importantPhones: ImportantPhone[];
  onAddImportantPhone: (phone: Omit<ImportantPhone, 'id'>) => void;
  onUpdateImportantPhone: (phone: ImportantPhone) => void;
  onDeleteImportantPhone: (idOrUnit: string) => void;
  onSync405Schedule: () => void;
  onAddBusSchedule: (row: Omit<BusScheduleRow, 'id'>) => void;
  onUpdateBusSchedule: (row: BusScheduleRow) => void;
  onDeleteBusSchedule: (id: string) => void;
  onAddDolmusStop: (stop: Omit<DolmusStopRecord, 'id'>) => Promise<boolean> | void;
  onUpdateDolmusStop: (stop: DolmusStopRecord) => Promise<boolean> | void;
  onDeleteDolmusStop: (id: string) => Promise<boolean> | void;
  onAddAdBanner: (ad: Omit<AdBannerItem, 'id'>) => void;
  onUpdateAdBanner?: (ad: AdBannerItem) => void;
  onDeleteAdBanner: (id: string) => void;
  socialMedia: SocialMediaConfig;
  onUpdateSocialMedia: (next: SocialMediaConfig) => Promise<boolean> | void;
  scheduledNotifications: ScheduledNotificationRecord[];
  onSendOrScheduleNotification: (payload: {
    title: string;
    detail: string;
    targetTab: NavTab;
    mode: 'immediate' | 'scheduled';
    scheduledDate?: string;
    scheduledTime?: string;
  }) => void;
  onTriggerScheduledNow: (id: string) => void;
  onDeleteScheduledNotification: (id: string) => void;
  onReplyJobApplication: (appId: string, text: string) => void;
  onReplyContactMessage: (msgId: string, text: string) => void;
  onReplyVolunteer: (volId: string, text: string) => void;
  onReplyAidRequest: (reqId: string, text: string) => void;
  onReplyAnnouncement: (annId: string, text: string) => void;
  onNotify?: (msg: string) => void;
  dailyNotificationConfig?: DailyNotificationConfig;
  onUpdateDailyNotificationConfig?: (next: DailyNotificationConfig) => Promise<boolean> | void;
  notificationPool?: NotificationPoolItem[];
  onUpdateNotificationPool?: (next: NotificationPoolItem[]) => Promise<boolean> | void;
  officialInstitutions?: OfficialInstitutionRecord[];
  onAddOfficialInstitution?: (item: Omit<OfficialInstitutionRecord, 'id'>) => Promise<boolean> | void;
  onUpdateOfficialInstitution?: (item: OfficialInstitutionRecord) => Promise<boolean> | void;
  onDeleteOfficialInstitution?: (id: string) => Promise<boolean> | void;
  surveys?: SurveyPollRecord[];
  onCreateSurvey?: (payload: {
    title: string;
    description?: string;
    options: string[];
    notifyMembers?: boolean;
  }) => Promise<boolean> | void;
  onToggleSurveyStatus?: (surveyId: string, nextStatus: 'active' | 'closed') => Promise<boolean> | void;
  onDeleteSurvey?: (surveyId: string) => Promise<boolean> | void;
  villageIssues?: VillageIssueRecord[];
  onForwardVillageIssue?: (
    issueId: string,
    forwardedUnit: string,
    forwardedNote?: string
  ) => Promise<boolean> | void;
  onUpdateVillageIssueStatus?: (
    issueId: string,
    status: VillageIssueRecord['status']
  ) => Promise<boolean> | void;
  onReplyVillageIssue?: (issueId: string, text: string) => void;
  onDeleteVillageIssue?: (issueId: string) => Promise<boolean> | void;
  isFirebaseAdminVerified?: boolean;
  firebaseAdminEmail?: string | null;
  onVerifyFirebaseAdmin?: () => Promise<GoogleAuthAttemptResult | void> | void;
}

type DashboardSection =
  | 'overview'
  | 'approvals'
  | 'events'
  | 'announcements'
  | 'notifications'
  | 'notificationPool'
  | 'surveys'
  | 'officials'
  | 'orders'
  | 'store'
  | 'content'
  | 'reports'
  | 'transport'
  | 'promoBanner'
  | 'sponsors'
  | 'socialMedia';

type ApprovalSubTab =
  | 'weddings'
  | 'jobs'
  | 'jobApps'
  | 'contacts'
  | 'volunteers'
  | 'aid'
  | 'villageIssues'
  | 'members'
  | 'community'
  | 'dictionary'
  | 'gallery'
  | 'contentReports';

type ReportTab =
  | 'summary'
  | 'orders'
  | 'members'
  | 'events'
  | 'announcements'
  | 'support'
  | 'products';

const DEFAULT_TSHIRT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const STORE_IMAGE_PRESETS = [
  { label: 'Tişört', url: PRODUCT_TSHIRT_IMAGE },
  { label: 'Kupa', url: PRODUCT_MUG_IMAGE },
  { label: 'Kültür', url: CULTURE_BANNER_IMAGE },
  { label: 'Yayla', url: HERO_MOUNTAIN_IMAGE },
];

export function DashboardView({
  members,
  announcements,
  eventApplications,
  jobApplications,
  contactMessages,
  volunteers,
  volunteerAreas = INITIAL_VOLUNTEER_AREAS,
  onAddVolunteerArea,
  onUpdateVolunteerArea,
  onDeleteVolunteerArea,
  aidRequests,
  orders,
  products,
  busSchedules,
  dolmusStops,
  promoSlides = [],
  onAddPromoSlide,
  onUpdatePromoSlide,
  onTogglePromoSlidePublish,
  onDeletePromoSlide,
  adBanners,
  posts,
  postsCount,
  youtubeConfig,
  onUpdateYouTubeConfig,
  isDark,
  onToggleDark,
  notificationsEnabled = true,
  onToggleNotificationsEnabled,
  onBackToApp,
  onLogout,
  onToggleMemberStatus,
  onUpdateMemberStatus,
  onApproveAnnouncement,
  onRejectAnnouncement,
  onRevertAnnouncement,
  onToggleAnnouncementPublish,
  onDeleteAnnouncement,
  onCreateAnnouncement,
  onApprovePost,
  onRejectPost,
  onDeletePost,
  onDeleteComment,
  onDecideEventApplication,
  onDecideJobApplication,
  onMarkContactReplied,
  onRevertContactReplied,
  onDecideVolunteer,
  onDecideAidRequest,
  onApproveOrderPayment,
  onAdvanceOrderStatus,
  onRevertOrderStatus,
  onCancelOrder,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onToggleProductStock,
  cultureStories,
  onAddCultureStory,
  onUpdateCultureStory,
  onDeleteCultureStory,
  lugatEntries,
  onAddLugatEntry,
  onUpdateLugatEntry,
  onDeleteLugatEntry,
  onApproveLugatEntry,
  onRejectLugatEntry,
  galleryPhotos,
  onAddGalleryPhoto,
  onUpdateGalleryPhoto,
  onDeleteGalleryPhoto,
  onApproveGalleryPhoto,
  onRejectGalleryPhoto,
  aboutConfig,
  onUpdateAboutConfig,
  boardMembers,
  onAddBoardMember,
  onUpdateBoardMember,
  onDeleteBoardMember,
  bankTransferInfo,
  onUpdateBankTransferInfo,
  reports,
  onResolveReport,
  onDeleteReport,
  importantPhones,
  onAddImportantPhone,
  onUpdateImportantPhone,
  onDeleteImportantPhone,
  onSync405Schedule,
  onAddBusSchedule,
  onUpdateBusSchedule,
  onDeleteBusSchedule,
  onAddDolmusStop,
  onUpdateDolmusStop,
  onDeleteDolmusStop,
  onAddAdBanner,
  onUpdateAdBanner,
  onDeleteAdBanner,
  socialMedia,
  onUpdateSocialMedia,
  scheduledNotifications,
  onSendOrScheduleNotification,
  onTriggerScheduledNow,
  onDeleteScheduledNotification,
  onReplyJobApplication,
  onReplyContactMessage,
  onReplyVolunteer,
  onReplyAidRequest,
  onReplyAnnouncement,
  onNotify,
  dailyNotificationConfig,
  onUpdateDailyNotificationConfig,
  notificationPool = [],
  onUpdateNotificationPool,
  officialInstitutions = [],
  onAddOfficialInstitution,
  onUpdateOfficialInstitution,
  onDeleteOfficialInstitution,
  surveys = [],
  onCreateSurvey,
  onToggleSurveyStatus,
  onDeleteSurvey,
  villageIssues = [],
  onForwardVillageIssue,
  onUpdateVillageIssueStatus,
  onReplyVillageIssue,
  onDeleteVillageIssue,
}: DashboardViewProps) {
  const [section, setSection] = useState<DashboardSection>('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [approvalSubTab, setApprovalSubTab] = useState<ApprovalSubTab>('weddings');
  const [contentSubTab, setContentSubTab] = useState<
    'culture' | 'dictionary' | 'gallery' | 'community' | 'phones' | 'about'
  >('culture');
  const [reportTab, setReportTab] = useState<ReportTab>('summary');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewAnnForm, setShowNewAnnForm] = useState(false);

  // YouTube Config Draft
  const [ytDraft, setYtDraft] = useState<YouTubeConfig>(youtubeConfig);
  const ytDirtyRef = useRef(false);
  const lastYtPropJsonRef = useRef(JSON.stringify(youtubeConfig));
  const [ytSavedFlash, setYtSavedFlash] = useState(false);

  useEffect(() => {
    const incomingJson = JSON.stringify(youtubeConfig);
    if (incomingJson === lastYtPropJsonRef.current) return;
    lastYtPropJsonRef.current = incomingJson;
    if (!ytDirtyRef.current) {
      setYtDraft(youtubeConfig);
    }
  }, [youtubeConfig]);

  // Social Media Config Draft
  const [socialDraft, setSocialDraft] = useState<SocialMediaConfig>(socialMedia);
  const socialDirtyRef = useRef(false);
  const lastSocialPropJsonRef = useRef(JSON.stringify(socialMedia));
  const [socialSavedFlash, setSocialSavedFlash] = useState(false);
  const [recentlyApprovedMember, setRecentlyApprovedMember] = useState<MemberRecord | null>(null);

  // Notification Composer & Scheduler Draft
  const [notifTitle, setNotifTitle] = useState('');
  const [notifDetail, setNotifDetail] = useState('');
  const [notifTargetTab, setNotifTargetTab] = useState<NavTab>('announcements');
  const [notifMode, setNotifMode] = useState<'immediate' | 'scheduled'>('immediate');
  const [notifDate, setNotifDate] = useState(() => {
    const d = new Date(Date.now() + 10 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [notifTime, setNotifTime] = useState(() => {
    const d = new Date(Date.now() + 10 * 60 * 1000);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  });
  const [dailyDraft, setDailyDraft] = useState<DailyNotificationConfig>(() =>
    normalizeDailyNotificationConfig(dailyNotificationConfig)
  );
  const dailyDirtyRef = useRef(false);
  const lastDailyPropJsonRef = useRef(
    JSON.stringify(
      dailyNotificationConfig ? normalizeDailyNotificationConfig(dailyNotificationConfig) : null
    )
  );
  useEffect(() => {
    if (!dailyNotificationConfig) return;
    const normalized = normalizeDailyNotificationConfig(dailyNotificationConfig);
    const incomingJson = JSON.stringify(normalized);
    if (incomingJson === lastDailyPropJsonRef.current) return;
    lastDailyPropJsonRef.current = incomingJson;
    if (!dailyDirtyRef.current) {
      setDailyDraft(normalized);
    }
  }, [dailyNotificationConfig]);
  const [deviceNotifPerm, setDeviceNotifPerm] = useState<PhoneNotificationPermission>(() =>
    getPhoneNotificationPermission()
  );

  // Notification Pool (Bulk 50-60+ & Shuffled Auto-Delivery) State
  const [poolInputTab, setPoolInputTab] = useState<'bulk' | 'single'>('bulk');
  const [poolBulkText, setPoolBulkText] = useState('');
  const [poolBulkDefaultTitle, setPoolBulkDefaultTitle] = useState('Şıhlı Yardımlaşma ve Dayanışma Derneği');
  const [poolBulkTargetTab, setPoolBulkTargetTab] = useState<NavTab>('home');
  const [poolSingleTitle, setPoolSingleTitle] = useState('');
  const [poolSingleDetail, setPoolSingleDetail] = useState('');
  const [poolSingleTargetTab, setPoolSingleTargetTab] = useState<NavTab>('home');
  const [poolSearch, setPoolSearch] = useState('');
  const [poolFilter, setPoolFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [poolClearConfirm, setPoolClearConfirm] = useState(false);
  const [poolSaving, setPoolSaving] = useState(false);

  const parsedBulkPreview = useMemo(
    () =>
      parseBulkNotificationLines(poolBulkText, {
        defaultTitle: poolBulkDefaultTitle,
        defaultTargetTab: poolBulkTargetTab,
      }),
    [poolBulkText, poolBulkDefaultTitle, poolBulkTargetTab]
  );

  useEffect(() => {
    const incomingJson = JSON.stringify(socialMedia);
    if (incomingJson === lastSocialPropJsonRef.current) return;
    lastSocialPropJsonRef.current = incomingJson;
    if (!socialDirtyRef.current) {
      setSocialDraft(socialMedia);
    }
  }, [socialMedia]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  // Store Product Form State
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState('Tişört');
  const [prodCustomCat, setProdCustomCat] = useState('');
  const [prodPrice, setProdPrice] = useState('350');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImg, setProdImg] = useState(PRODUCT_TSHIRT_IMAGE);
  const [prodEnableSizes, setProdEnableSizes] = useState(true);
  const [prodSizes, setProdSizes] = useState<string[]>(DEFAULT_TSHIRT_SIZES);
  const [prodCustomSize, setProdCustomSize] = useState('');

  // Culture / Music CMS State
  const [editingCultureId, setEditingCultureId] = useState<string | null>(null);
  const [culTitle, setCulTitle] = useState('');
  const [culType, setCulType] = useState<CultureStory['type']>('Türkü & Ses');
  const [culDuration, setCulDuration] = useState('3 dk');
  const [culExcerpt, setCulExcerpt] = useState('');
  const [culNotesText, setCulNotesText] = useState('');
  const [culHasAudio, setCulHasAudio] = useState(true);
  const [culAudioUrl, setCulAudioUrl] = useState('');

  // Dictionary (Sözlük) CMS State
  const [editingLugatKey, setEditingLugatKey] = useState<string | null>(null);
  const [lugWord, setLugWord] = useState('');
  const [lugMeaning, setLugMeaning] = useState('');
  const [lugExample, setLugExample] = useState('');
  const [lugContributor, setLugContributor] = useState('Dernek Kültür Kurulu');

  // Gallery CMS State
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [galTitle, setGalTitle] = useState('');
  const [galAlbum, setGalAlbum] = useState<GalleryPhoto['album']>('Yayla & Doğa');
  const [galPhotographer, setGalPhotographer] = useState('Dernek Arşivi');
  const [galDateLabel, setGalDateLabel] = useState('30 Kasım 2026');
  const [galCaption, setGalCaption] = useState('');
  const [galImage, setGalImage] = useState(HERO_MOUNTAIN_IMAGE);

  // About CMS State
  const [aboutDraft, setAboutDraft] = useState<AboutConfig>(aboutConfig);
  const aboutDirtyRef = useRef(false);
  const lastAboutPropJsonRef = useRef(JSON.stringify(aboutConfig));
  const [newAboutSecTitle, setNewAboutSecTitle] = useState('');
  const [newAboutSecDesc, setNewAboutSecDesc] = useState('');
  const [aboutSavedFlash, setAboutSavedFlash] = useState(false);

  useEffect(() => {
    const incomingJson = JSON.stringify(aboutConfig);
    if (incomingJson === lastAboutPropJsonRef.current) return;
    lastAboutPropJsonRef.current = incomingJson;
    if (!aboutDirtyRef.current) {
      setAboutDraft(aboutConfig);
    }
  }, [aboutConfig]);

  // Board Members CMS State
  const [editingBoardKey, setEditingBoardKey] = useState<string | null>(null);
  const [bmName, setBmName] = useState('');
  const [bmTitle, setBmTitle] = useState('');
  const [bmTerm, setBmTerm] = useState('2024 – 2027');

  // Bank Transfer Info Draft State
  const [bankDraft, setBankDraft] = useState<BankTransferConfig>(bankTransferInfo);
  const bankDirtyRef = useRef(false);
  const lastBankPropJsonRef = useRef(JSON.stringify(bankTransferInfo));
  const [bankSavedFlash, setBankSavedFlash] = useState(false);

  useEffect(() => {
    const incomingJson = JSON.stringify(bankTransferInfo);
    if (incomingJson === lastBankPropJsonRef.current) return;
    lastBankPropJsonRef.current = incomingJson;
    if (!bankDirtyRef.current) {
      setBankDraft(bankTransferInfo);
    }
  }, [bankTransferInfo]);

  // Phone Directory CMS State
  const [editingPhoneKey, setEditingPhoneKey] = useState<string | null>(null);
  const [phoneUnit, setPhoneUnit] = useState('');
  const [phoneContact, setPhoneContact] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  // Admin Create Announcement / Wedding / Funeral / Job form state
  const [newCat, setNewCat] = useState<AnnouncementCategory>('cenaze');
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newDate, setNewDate] = useState('1 Aralık 2026');
  const [newTime, setNewTime] = useState('');
  const [newLocation, setNewLocation] = useState('Şıhlı Merkez');
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  // Funeral 5 specific fields
  const [burialDate, setBurialDate] = useState('');
  const [burialTime, setBurialTime] = useState('');
  const [burialPlace, setBurialPlace] = useState('');
  const [condolenceHouse, setCondolenceHouse] = useState('');
  const [condolenceLocation, setCondolenceLocation] = useState('');
  // Job specific
  const [newCompany, setNewCompany] = useState('');
  const [newEmploymentType, setNewEmploymentType] = useState('Tam Zamanlı');

  // Admin Create Event state
  const [showNewEventForm, setShowNewEventForm] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evSummary, setEvSummary] = useState('');
  const [evDate, setEvDate] = useState('24 Aralık 2026');
  const [evTime, setEvTime] = useState('10:00 – 16:00');
  const [evLocation, setEvLocation] = useState('Şıhlı Meydanı');
  const [evCapType, setEvCapType] = useState<'unlimited' | 'limited'>('limited');
  const [evCapLimit, setEvCapLimit] = useState(70);
  const [evQuestions, setEvQuestions] = useState<string[]>(DEFAULT_10_EVENT_QUESTIONS);
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);

  // Bus schedule editor state (Adana <-> Pozantı simplified pairs)
  const [editingBusId, setEditingBusId] = useState<string | null>(null);
  const [editBusDraft, setEditBusDraft] = useState<BusScheduleRow | null>(null);
  const [newBusLineCode, setNewBusLineCode] = useState('405');
  const [newBusDirection, setNewBusDirection] = useState<'Adana → Pozantı' | 'Pozantı → Adana'>(
    'Adana → Pozantı'
  );
  const [newBusDepTime, setNewBusDepTime] = useState('');
  const [newBusArrTime, setNewBusArrTime] = useState('');

  // Dolmuş stops editor state
  const [editingDolmusId, setEditingDolmusId] = useState<string | null>(null);
  const [editDolmusDraft, setEditDolmusDraft] = useState<DolmusStopRecord | null>(null);
  const [newDolmusStopName, setNewDolmusStopName] = useState('');
  const [newDolmusDriver, setNewDolmusDriver] = useState('');
  const [newDolmusPhone, setNewDolmusPhone] = useState('');
  const [newDolmusNote, setNewDolmusNote] = useState('15 dk arayla · Akçatur Hattı');

  // Sponsor / Ad Banner editor state
  const [editingSponsorId, setEditingSponsorId] = useState<string | null>(null);
  const [spName, setSpName] = useState('');
  const [spSector, setSpSector] = useState('');
  const [spHeadline, setSpHeadline] = useState('');
  const [spDesc, setSpDesc] = useState('');
  const [spContact, setSpContact] = useState('');
  const [spLocation, setSpLocation] = useState('');
  const [spSlotLabel, setSpSlotLabel] = useState('Sponsor Reklamı');
  const [spLogo, setSpLogo] = useState<string>(SIHLI_LOGO_IMAGE);
  const [spBackground, setSpBackground] = useState(CULTURE_BANNER_IMAGE);
  const [spIsMainSponsor, setSpIsMainSponsor] = useState(false);

  // Resmi Kurumlar editor state
  const [editingOfficialId, setEditingOfficialId] = useState<string | null>(null);
  const [officialOrder, setOfficialOrder] = useState<string>('1');
  const [officialName, setOfficialName] = useState('');
  const [officialDesc, setOfficialDesc] = useState('');
  const [officialPersonName, setOfficialPersonName] = useState('');
  const [officialPersonTitle, setOfficialPersonTitle] = useState('');
  const [officialLocation, setOfficialLocation] = useState('');
  const [officialPhone, setOfficialPhone] = useState('');
  const [officialLogo, setOfficialLogo] = useState<string>(SIHLI_LOGO_IMAGE);

  // Anket oluşturma form state
  const [surveyTitle, setSurveyTitle] = useState('');
  const [surveyDesc, setSurveyDesc] = useState('');
  const [surveyOptions, setSurveyOptions] = useState<string[]>(['Evet', 'Hayır']);
  const [surveyNotifyMembers, setSurveyNotifyMembers] = useState(true);

  // Köyün Sorunları resmi birime iletme taslak state
  const [issueForwardUnitMap, setIssueForwardUnitMap] = useState<Record<string, string>>({});
  const [issueForwardCustomMap, setIssueForwardCustomMap] = useState<Record<string, string>>({});
  const [issueForwardNoteMap, setIssueForwardNoteMap] = useState<Record<string, string>>({});

  // YouTube-adjacent Promo Banner slider editor state
  const promoFormRef = useRef<HTMLFormElement | null>(null);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoKicker, setPromoKicker] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoSubtitle, setPromoSubtitle] = useState('');
  const [promoCtaLabel, setPromoCtaLabel] = useState('Detayları Gör');
  const [promoTargetTab, setPromoTargetTab] = useState<NavTab>('announcements');
  const [promoImage, setPromoImage] = useState<string>(CULTURE_BANNER_IMAGE);
  const [promoPublished, setPromoPublished] = useState<boolean>(true);

  // Volunteer Areas editor state
  const [newVolAreaInput, setNewVolAreaInput] = useState('');
  const [editingVolAreaOld, setEditingVolAreaOld] = useState<string | null>(null);
  const [editingVolAreaDraft, setEditingVolAreaDraft] = useState('');

  // Derived metrics & "Eksikleri Gör"
  const activeMembersCount = members.filter(
    (m) => m.status === 'Aktif' || m.status === 'Onaylandı'
  ).length;
  const pendingMembers = members.filter((m) => m.status === 'Onay Bekliyor');
  const pendingWeddings = announcements.filter(
    (a) => a.category === 'dugun' && a.approvalStatus === 'pending'
  );
  const rejectedWeddings = announcements.filter(
    (a) => a.category === 'dugun' && a.approvalStatus === 'rejected'
  );
  const pendingJobs = announcements.filter(
    (a) => a.category === 'is' && a.approvalStatus === 'pending'
  );
  const rejectedJobs = announcements.filter(
    (a) => a.category === 'is' && a.approvalStatus === 'rejected'
  );
  const pendingVolunteers = volunteers.filter((v) => v.status === 'Bekliyor');
  const pendingJobApps = jobApplications.filter((j) => j.status === 'Değerlendiriliyor');
  const pendingContacts = contactMessages.filter((c) => c.status === 'Yeni');
  const pendingAidRequests = aidRequests.filter((a) => a.status === 'İnceleniyor');
  const pendingEventApps = eventApplications.filter((e) => e.status === 'pending');
  const pendingOrders = orders.filter(
    (o) =>
      o.status === 'Havale/EFT Onayı Bekliyor' ||
      o.status === 'Onaylandı & Hazırlanıyor' ||
      o.status === 'Teslimata İletildi'
  );
  const unpublishedAnnouncements = announcements.filter(
    (a) => a.approvalStatus === 'approved' && !a.published
  );
  const missingInfoItems = announcements.filter(
    (a) =>
      (a.category === 'cenaze' && (!a.condolenceLocation || !a.burialPlace)) ||
      (a.category === 'is' && (!a.contactPhone || !a.contactName))
  );

  const pendingLugat = lugatEntries.filter((l) => l.approvalStatus === 'pending');
  const pendingGallery = galleryPhotos.filter((g) => g.approvalStatus === 'pending');
  const pendingPosts = posts.filter((p) => p.approvalStatus === 'pending');
  const openReports = reports.filter((r) => r.status === 'İnceleniyor');
  const openVillageIssues = villageIssues.filter((v) => v.status === 'İnceleniyor');
  const totalCommentsCount = posts.reduce((sum, p) => sum + p.comments.length, 0);

  const totalPendingApprovals =
    pendingMembers.length +
    pendingWeddings.length +
    pendingJobs.length +
    pendingJobApps.length +
    pendingContacts.length +
    pendingVolunteers.length +
    pendingAidRequests.length +
    openVillageIssues.length +
    pendingPosts.length +
    pendingLugat.length +
    pendingGallery.length +
    openReports.length;

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.neighborhood.toLowerCase().includes(q) ||
        m.phone.includes(q)
    );
  }, [members, searchQuery]);

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements
      .filter((a) => a.approvalStatus === 'approved')
      .filter((a) => {
        if (!q) return true;
        return (
          a.title.toLowerCase().includes(q) ||
          a.location.toLowerCase().includes(q) ||
          (a.companyName?.toLowerCase().includes(q) ?? false)
        );
      });
  }, [announcements, searchQuery]);

  const limitedEvents = announcements.filter(
    (a) => a.category === 'etkinlik' && a.capacityType === 'limited'
  );

  const handleCreateAnnouncementSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) return;
    if (newCat === 'dugun') {
      if (!parseWeddingDateKey(newDate)) {
        onNotify?.('Lütfen düğün takviminden geçerli bir tarih seçin.');
        return;
      }
      const conflict = findApprovedWeddingConflict(announcements, newDate);
      if (conflict) {
        onNotify?.(
          `${newDate} tarihinde zaten onaylı bir düğün (${conflict.title}) mevcut. Aynı güne ikinci düğün eklenemez.`
        );
        return;
      }
    }
    onCreateAnnouncement({
      category: newCat,
      title: newTitle.trim(),
      summary: newSummary.trim(),
      description: newSummary.trim(),
      dateLabel: newCat === 'cenaze' ? burialDate.trim() || newDate.trim() : newDate.trim(),
      timeLabel: newCat === 'cenaze' ? burialTime.trim() || newTime.trim() : newTime.trim() || undefined,
      location:
        newCat === 'cenaze'
          ? burialPlace.trim() || newLocation.trim()
          : newLocation.trim() || 'Şıhlı Merkez',
      mapQuery:
        newCat === 'cenaze'
          ? condolenceLocation.trim() || condolenceHouse.trim()
          : newLocation.trim(),
      contactName: newContactName.trim() || undefined,
      contactPhone: newContactPhone.trim() || undefined,
      companyName: newCat === 'is' ? newCompany.trim() || 'Şıhlı İşletmesi' : undefined,
      employmentType: newCat === 'is' ? newEmploymentType : undefined,
      burialDate: newCat === 'cenaze' ? burialDate.trim() || newDate.trim() : undefined,
      burialTime: newCat === 'cenaze' ? burialTime.trim() || '13:00' : undefined,
      burialPlace: newCat === 'cenaze' ? burialPlace.trim() || 'Şıhlı Mezarlığı' : undefined,
      condolenceHouse: newCat === 'cenaze' ? condolenceHouse.trim() || 'Şıhlı Taziye Evi' : undefined,
      condolenceLocation: newCat === 'cenaze' ? condolenceLocation.trim() || newLocation.trim() : undefined,
      condolenceMapQuery: newCat === 'cenaze' ? condolenceLocation.trim() || newLocation.trim() : undefined,
      approvalStatus: 'approved',
      published: true,
    });
    setNewTitle('');
    setNewSummary('');
    setNewCompany('');
    setBurialDate('');
    setBurialTime('');
    setBurialPlace('');
    setCondolenceHouse('');
    setCondolenceLocation('');
    setShowNewAnnForm(false);
  };

  const handleCreateEventSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evSummary.trim()) return;
    const cleanQuestions = evQuestions.map((q) => q.trim()).filter(Boolean);
    onCreateAnnouncement({
      category: 'etkinlik',
      title: evTitle.trim(),
      summary: evSummary.trim(),
      description: evSummary.trim(),
      dateLabel: evDate.trim() || '24 Aralık 2026',
      timeLabel: evTime.trim() || '10:00 – 16:00',
      location: evLocation.trim() || 'Şıhlı Meydanı',
      mapQuery: evLocation.trim() || 'Sihli',
      capacityType: evCapType,
      capacityLimit: evCapType === 'limited' ? Math.max(1, Number(evCapLimit) || 70) : undefined,
      eventQuestions: evCapType === 'limited' ? cleanQuestions : undefined,
      approvalStatus: 'approved',
      published: true,
    });
    setEvTitle('');
    setEvSummary('');
    setShowNewEventForm(false);
  };

  const handleAddBusSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newBusDepTime.trim() || !newBusArrTime.trim()) return;
    const isAdana = newBusDirection === 'Adana → Pozantı';
    onAddBusSchedule({
      lineCode: newBusLineCode.trim() || '405',
      direction: newBusDirection,
      departureLocation: isAdana ? 'Adana Kalkış' : 'Pozantı Kalkış',
      departureTime: newBusDepTime.trim(),
      arrivalLocation: isAdana ? 'Pozantı Varış' : 'Adana Varış',
      arrivalTime: newBusArrTime.trim(),
    });
    setNewBusDepTime('');
    setNewBusArrTime('');
  };

  const handleAddDolmusSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newDolmusStopName.trim() || !newDolmusDriver.trim() || !newDolmusPhone.trim()) return;
    const ok = await onAddDolmusStop({
      stopName: newDolmusStopName.trim(),
      driverName: newDolmusDriver.trim(),
      phone: newDolmusPhone.trim(),
      routeNote: newDolmusNote.trim() || 'Akçatur Dolmuş Hattı',
    });
    if (ok !== false) {
      setNewDolmusStopName('');
      setNewDolmusDriver('');
      setNewDolmusPhone('');
    }
  };

  const handleSaveYouTubeSettings = async (e: FormEvent) => {
    e.preventDefault();
    const nextConfig: YouTubeConfig = {
      channelUrl: ytDraft.channelUrl.trim(),
      videoUrl: ytDraft.videoUrl.trim(),
      title: ytDraft.title.trim() || 'Şıhlı Köyü Resmi YouTube Kanalı',
      description: ytDraft.description.trim() || 'Köyümüzden güncel video ve yayınlar.',
    };
    const ok = await onUpdateYouTubeConfig(nextConfig);
    if (ok !== false) {
      ytDirtyRef.current = false;
      lastYtPropJsonRef.current = JSON.stringify(nextConfig);
      setYtDraft(nextConfig);
      setYtSavedFlash(true);
      window.setTimeout(() => setYtSavedFlash(false), 2000);
    }
  };

  const handleClearYouTubeLinks = async () => {
    const prevDraft = ytDraft;
    const cleared: YouTubeConfig = {
      ...ytDraft,
      channelUrl: '',
      videoUrl: '',
    };
    setYtDraft(cleared);
    const ok = await onUpdateYouTubeConfig(cleared);
    if (ok === false) {
      setYtDraft(prevDraft);
      return;
    }
    ytDirtyRef.current = false;
    lastYtPropJsonRef.current = JSON.stringify(cleared);
    setYtSavedFlash(true);
    window.setTimeout(() => setYtSavedFlash(false), 2000);
  };

  const handleAddCustomProdSize = () => {
    const cleaned = prodCustomSize.trim().toUpperCase();
    if (!cleaned) return;
    if (!prodSizes.includes(cleaned)) {
      setProdSizes((prev) => [...prev, cleaned]);
    }
    setProdCustomSize('');
  };

  const resetProductForm = () => {
    setEditingProdId(null);
    setProdName('');
    setProdCat('Tişört');
    setProdCustomCat('');
    setProdPrice('350');
    setProdDesc('');
    setProdImg(PRODUCT_TSHIRT_IMAGE);
    setProdEnableSizes(true);
    setProdSizes(DEFAULT_TSHIRT_SIZES);
    setProdCustomSize('');
  };

  const handleStartEditProduct = (product: StoreProduct) => {
    const standardCats = ['Tişört', 'Kupa Bardak', 'Atkı', 'Anahtarlık'];
    setEditingProdId(product.id);
    setProdName(product.name);
    if (standardCats.includes(product.category)) {
      setProdCat(product.category);
      setProdCustomCat('');
    } else {
      setProdCat('Diğer');
      setProdCustomCat(product.category);
    }
    setProdPrice(String(product.price));
    setProdDesc(product.description);
    setProdImg(product.image || PRODUCT_TSHIRT_IMAGE);
    const hasSizes = Boolean(product.sizes && product.sizes.length > 0);
    setProdEnableSizes(hasSizes);
    setProdSizes(hasSizes && product.sizes ? product.sizes : DEFAULT_TSHIRT_SIZES);
    setProdCustomSize('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddProductSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    const category = prodCat === 'Diğer' ? prodCustomCat.trim() || 'Özel Ürün' : prodCat;
    const price = Math.max(1, Number(prodPrice) || 100);
    const existing = editingProdId ? products.find((p) => p.id === editingProdId) : undefined;
    const payload = {
      name: prodName.trim(),
      category,
      price,
      description:
        prodDesc.trim() || `${prodName.trim()} — Şıhlı Yardımlaşma ve Dayanışma Derneği resmi store ürünü.`,
      image: prodImg || undefined,
      accentTone: existing?.accentTone || 'bg-[#F5EBEB]',
      inStock: existing ? existing.inStock : true,
      sizes: prodEnableSizes && prodSizes.length > 0 ? prodSizes : undefined,
    };
    if (existing) {
      onUpdateProduct({ ...payload, id: existing.id });
    } else {
      onAddProduct(payload);
    }
    resetProductForm();
  };

  const resetCultureForm = () => {
    setEditingCultureId(null);
    setCulTitle('');
    setCulType('Türkü & Ses');
    setCulDuration('3 dk');
    setCulExcerpt('');
    setCulNotesText('');
    setCulHasAudio(true);
    setCulAudioUrl('');
  };

  const handleStartEditCulture = (story: CultureStory) => {
    setEditingCultureId(story.id);
    setCulTitle(story.title);
    setCulType(story.type);
    setCulDuration(story.duration);
    setCulExcerpt(story.excerpt);
    setCulNotesText(story.notes.join('\n'));
    setCulHasAudio(Boolean(story.hasAudio || story.audioUrl || story.id === 'cul-1'));
    setCulAudioUrl(story.audioUrl || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCultureSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!culTitle.trim() || !culExcerpt.trim()) return;
    const parsedNotes = culNotesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const notes = parsedNotes.length > 0 ? parsedNotes : [culExcerpt.trim()];
    const payload: Omit<CultureStory, 'id'> = {
      title: culTitle.trim(),
      type: culType,
      duration: culDuration.trim() || '3 dk',
      excerpt: culExcerpt.trim(),
      notes,
      hasAudio: culHasAudio || Boolean(culAudioUrl.trim()),
      audioUrl: culAudioUrl.trim() || undefined,
    };
    if (editingCultureId) {
      onUpdateCultureStory({ ...payload, id: editingCultureId });
    } else {
      onAddCultureStory(payload);
    }
    resetCultureForm();
  };

  const resetLugatForm = () => {
    setEditingLugatKey(null);
    setLugWord('');
    setLugMeaning('');
    setLugExample('');
    setLugContributor('Dernek Kültür Kurulu');
  };

  const handleStartEditLugat = (entry: LugatEntry) => {
    setEditingLugatKey(entry.id || entry.word);
    setLugWord(entry.word);
    setLugMeaning(entry.meaning);
    setLugExample(entry.example);
    setLugContributor(entry.contributor || 'Dernek Kültür Kurulu');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLugatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!lugWord.trim() || !lugMeaning.trim()) return;
    const existing = editingLugatKey
      ? lugatEntries.find((l) => (l.id || l.word) === editingLugatKey)
      : undefined;
    const payload: LugatEntry = {
      id: existing?.id || `lug-${Date.now()}`,
      word: lugWord.trim(),
      meaning: lugMeaning.trim(),
      example: lugExample.trim() || `"${lugWord.trim()}" kelimesi köyümüzde sıkça kullanılır.`,
      contributor: lugContributor.trim() || 'Dernek Kültür Kurulu',
      approvalStatus: existing?.approvalStatus || 'approved',
    };
    if (editingLugatKey) {
      onUpdateLugatEntry(editingLugatKey, payload);
    } else {
      onAddLugatEntry(payload);
    }
    resetLugatForm();
  };

  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setGalTitle('');
    setGalAlbum('Yayla & Doğa');
    setGalPhotographer('Dernek Arşivi');
    setGalDateLabel('30 Kasım 2026');
    setGalCaption('');
    setGalImage(HERO_MOUNTAIN_IMAGE);
  };

  const handleStartEditGallery = (photo: GalleryPhoto) => {
    setEditingGalleryId(photo.id);
    setGalTitle(photo.title);
    setGalAlbum(photo.album);
    setGalPhotographer(photo.photographer);
    setGalDateLabel(photo.dateLabel);
    setGalCaption(photo.caption);
    setGalImage(photo.image || HERO_MOUNTAIN_IMAGE);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGallerySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim()) return;
    if (editingGalleryId) {
      onUpdateGalleryPhoto({
        id: editingGalleryId,
        title: galTitle.trim(),
        album: galAlbum,
        photographer: galPhotographer.trim() || 'Dernek Arşivi',
        dateLabel: galDateLabel.trim() || '30 Kasım 2026',
        caption: galCaption.trim() || `${galTitle.trim()} — Şıhlı Köyü albümünden.`,
        image: galImage || HERO_MOUNTAIN_IMAGE,
      });
    } else {
      onAddGalleryPhoto({
        title: galTitle.trim(),
        album: galAlbum,
        photographer: galPhotographer.trim() || 'Dernek Arşivi',
        caption: galCaption.trim() || `${galTitle.trim()} — Şıhlı Köyü albümünden.`,
        image: galImage || HERO_MOUNTAIN_IMAGE,
      });
    }
    resetGalleryForm();
  };

  const handleAddAboutSection = () => {
    if (!newAboutSecTitle.trim() || !newAboutSecDesc.trim()) return;
    const newBlock: AboutSectionBlock = {
      id: `about-sec-${Date.now()}`,
      title: newAboutSecTitle.trim(),
      description: newAboutSecDesc.trim(),
    };
    aboutDirtyRef.current = true;
    setAboutDraft((prev) => ({
      ...prev,
      sections: [...prev.sections, newBlock],
    }));
    setNewAboutSecTitle('');
    setNewAboutSecDesc('');
  };

  const handleSaveAboutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextAbout: AboutConfig = {
      ...aboutDraft,
      title: aboutDraft.title.trim() || 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
      description: aboutDraft.description.trim(),
      foundedLabel: aboutDraft.foundedLabel.trim() || 'Kuruluş: 2012',
      address: aboutDraft.address.trim(),
      phone: aboutDraft.phone.trim(),
      sections: aboutDraft.sections
        .map((s) => ({ ...s, title: s.title.trim(), description: s.description.trim() }))
        .filter((s) => s.title || s.description),
    };
    const ok = await onUpdateAboutConfig(nextAbout);
    if (ok !== false) {
      aboutDirtyRef.current = false;
      lastAboutPropJsonRef.current = JSON.stringify(nextAbout);
      setAboutDraft(nextAbout);
      setAboutSavedFlash(true);
      window.setTimeout(() => setAboutSavedFlash(false), 2000);
    }
  };

  const resetPhoneForm = () => {
    setEditingPhoneKey(null);
    setPhoneUnit('');
    setPhoneContact('');
    setPhoneNumber('');
  };

  const handleStartEditPhone = (row: ImportantPhone) => {
    setEditingPhoneKey(row.id || row.unit);
    setPhoneUnit(row.unit);
    setPhoneContact(row.contact);
    setPhoneNumber(row.phone);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!phoneUnit.trim() || !phoneNumber.trim()) return;
    if (editingPhoneKey) {
      onUpdateImportantPhone({
        id: editingPhoneKey,
        unit: phoneUnit.trim(),
        contact: phoneContact.trim() || 'Dernek / Köy Birimi',
        phone: phoneNumber.trim(),
      });
    } else {
      onAddImportantPhone({
        unit: phoneUnit.trim(),
        contact: phoneContact.trim() || 'Dernek / Köy Birimi',
        phone: phoneNumber.trim(),
      });
    }
    resetPhoneForm();
  };

  const resetBoardForm = () => {
    setEditingBoardKey(null);
    setBmName('');
    setBmTitle('');
    setBmTerm('2024 – 2027');
  };

  const handleStartEditBoardMember = (bm: BoardMember) => {
    setEditingBoardKey(bm.id || bm.name);
    setBmName(bm.name);
    setBmTitle(bm.title);
    setBmTerm(bm.term);
  };

  const handleBoardMemberSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!bmName.trim() || !bmTitle.trim()) return;
    if (editingBoardKey) {
      onUpdateBoardMember({
        id: editingBoardKey,
        name: bmName.trim(),
        title: bmTitle.trim(),
        term: bmTerm.trim() || '2024 – 2027',
      });
    } else {
      onAddBoardMember({
        name: bmName.trim(),
        title: bmTitle.trim(),
        term: bmTerm.trim() || '2024 – 2027',
      });
    }
    resetBoardForm();
  };

  const handleSaveBankSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bankDraft.bankName.trim() || !bankDraft.accountHolder.trim() || !bankDraft.iban.trim()) {
      return;
    }
    const nextBank: BankTransferConfig = {
      bankName: bankDraft.bankName.trim(),
      branch: bankDraft.branch?.trim() || undefined,
      accountHolder: bankDraft.accountHolder.trim(),
      iban: bankDraft.iban.trim(),
      note: bankDraft.note?.trim() || undefined,
    };
    const ok = await onUpdateBankTransferInfo(nextBank);
    if (ok !== false) {
      bankDirtyRef.current = false;
      lastBankPropJsonRef.current = JSON.stringify(nextBank);
      setBankDraft(nextBank);
      setBankSavedFlash(true);
      window.setTimeout(() => setBankSavedFlash(false), 2000);
    }
  };

  // Excel Sheet Builders
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'İptal Edildi')
        .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );
  const deliveredOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'Teslim Edildi').length,
    [orders]
  );

  const reportSheets = useMemo<Record<ReportTab, ExcelSheetData>>(() => {
    return {
      summary: {
        name: 'Genel Özet',
        columns: [
          { header: 'Gösterge', key: 'metric', width: 220 },
          { header: 'Değer', key: 'value', width: 120 },
          { header: 'Açıklama', key: 'detail', width: 280 },
        ],
        rows: [
          { metric: 'Toplam Üye Sayısı', value: members.length, detail: `${activeMembersCount} aktif, ${pendingMembers.length} onay bekliyor` },
          { metric: 'Toplam Sipariş Adedi', value: orders.length, detail: `${deliveredOrdersCount} teslim edildi, ${pendingOrders.length} işlemde` },
          { metric: 'Toplam Store Geliri (TL)', value: totalRevenue, detail: 'İptal edilmeyen siparişler toplamı' },
          { metric: 'Store Ürün Çeşidi', value: products.length, detail: `${products.filter((p) => p.inStock).length} stokta` },
          { metric: 'Duyuru & İlan Sayısı', value: announcements.length, detail: `${announcements.filter((a) => a.published).length} yayında` },
          { metric: 'Etkinlik Başvuruları', value: eventApplications.length, detail: `${eventApplications.filter((e) => e.status === 'approved').length} onaylı, ${pendingEventApps.length} bekliyor` },
          { metric: 'Gönüllü Başvuruları', value: volunteers.length, detail: `${volunteers.filter((v) => v.status === 'Onaylandı').length} onaylı` },
          { metric: 'Yardım Talepleri', value: aidRequests.length, detail: `${pendingAidRequests.length} incelemede` },
          { metric: 'Sponsor Sayısı', value: adBanners.length, detail: 'Aktif sponsor reklam alanları' },
        ],
      },
      orders: {
        name: 'Siparişler',
        columns: [
          { header: 'Sipariş No', key: 'id', width: 100 },
          { header: 'Üye Ad Soyad', key: 'customerName', width: 160 },
          { header: 'Telefon', key: 'customerPhone', width: 120 },
          { header: 'Ürünler & Beden', key: 'itemsSummary', width: 240 },
          { header: 'Tutar (TL)', key: 'totalAmount', width: 95 },
          { header: 'Ödeme Yöntemi', key: 'paymentMethod', width: 130 },
          { header: 'Ödeme Onayı', key: 'paymentVerifiedLabel', width: 110 },
          { header: 'Teslimat Yeri', key: 'deliveryLocation', width: 210 },
          { header: 'Durum', key: 'status', width: 170 },
          { header: 'Tarih', key: 'date', width: 110 },
        ],
        rows: orders.map((o) => ({
          id: o.id,
          customerName: o.customerName,
          customerPhone: o.customerPhone || '-',
          itemsSummary: o.itemsSummary,
          totalAmount: o.totalAmount,
          paymentMethod: o.paymentMethod,
          paymentVerifiedLabel: o.paymentVerified ? 'Onaylı' : 'Bekliyor',
          deliveryLocation: o.deliveryLocation,
          status: o.status,
          date: o.date,
        })),
      },
      members: {
        name: 'Üyeler',
        columns: [
          { header: 'Üye ID', key: 'id', width: 90 },
          { header: 'Ad Soyad', key: 'fullName', width: 160 },
          { header: 'Telefon', key: 'phone', width: 120 },
          { header: 'Köy İkametgahı', key: 'villageAddress', width: 180 },
          { header: 'Adana İkametgahı', key: 'adanaAddress', width: 180 },
          { header: 'Rol', key: 'role', width: 90 },
          { header: 'Durum', key: 'status', width: 110 },
          { header: 'Kayıt Tarihi', key: 'joinedDate', width: 110 },
        ],
        rows: members.map((m) => ({
          id: m.id,
          fullName: m.fullName,
          phone: m.phone,
          villageAddress: m.villageAddress || m.neighborhood,
          adanaAddress: m.adanaAddress || '-',
          role: m.role,
          status: m.status,
          joinedDate: m.joinedDate,
        })),
      },
      events: {
        name: 'Etkinlik Başvuruları',
        columns: [
          { header: 'Başvuru ID', key: 'id', width: 100 },
          { header: 'Etkinlik', key: 'eventTitle', width: 210 },
          { header: 'Başvuran', key: 'applicantName', width: 150 },
          { header: 'Telefon', key: 'applicantPhone', width: 120 },
          { header: 'Yanıtlanan Soru', key: 'answerCount', width: 110 },
          { header: 'Durum', key: 'statusLabel', width: 130 },
          { header: 'Tarih', key: 'submittedAt', width: 110 },
        ],
        rows: eventApplications.map((e) => ({
          id: e.id,
          eventTitle: e.eventTitle,
          applicantName: e.applicantName,
          applicantPhone: e.applicantPhone,
          answerCount: e.answers.length,
          statusLabel:
            e.status === 'approved'
              ? 'Onaylandı'
              : e.status === 'rejected'
              ? 'Reddedildi'
              : 'İnceleme Bekliyor',
          submittedAt: e.submittedAt,
        })),
      },
      announcements: {
        name: 'Duyuru & İlanlar',
        columns: [
          { header: 'ID', key: 'id', width: 100 },
          { header: 'Kategori', key: 'category', width: 90 },
          { header: 'Başlık', key: 'title', width: 220 },
          { header: 'Tarih', key: 'dateLabel', width: 120 },
          { header: 'Konum', key: 'location', width: 170 },
          { header: 'Onay Durumu', key: 'approvalStatus', width: 110 },
          { header: 'Yayında mı', key: 'publishedLabel', width: 90 },
        ],
        rows: announcements.map((a) => ({
          id: a.id,
          category: a.category.toUpperCase(),
          title: a.title,
          dateLabel: a.dateLabel,
          location: a.location,
          approvalStatus:
            a.approvalStatus === 'approved'
              ? 'Onaylı'
              : a.approvalStatus === 'rejected'
              ? 'Reddedildi'
              : 'Bekliyor',
          publishedLabel: a.published ? 'Yayında' : 'Pasif',
        })),
      },
      support: {
        name: 'Gönüllü & Yardım',
        columns: [
          { header: 'Tür', key: 'kind', width: 120 },
          { header: 'Kişi Ad Soyad', key: 'name', width: 160 },
          { header: 'Telefon', key: 'phone', width: 120 },
          { header: 'Konu / Alan', key: 'topic', width: 180 },
          { header: 'Detay', key: 'detail', width: 240 },
          { header: 'Durum', key: 'status', width: 120 },
          { header: 'Tarih', key: 'dateLabel', width: 110 },
        ],
        rows: [
          ...volunteers.map((v) => ({
            kind: 'Gönüllülük',
            name: v.fullName,
            phone: v.phone,
            topic: v.skillArea,
            detail: v.note,
            status: v.status,
            dateLabel: v.dateLabel,
          })),
          ...aidRequests.map((r) => ({
            kind: 'Yardım Talebi',
            name: r.applicantName,
            phone: r.applicantPhone,
            topic: `${r.category} · ${r.title}`,
            detail: r.detail,
            status: r.status,
            dateLabel: r.dateLabel,
          })),
          ...jobApplications.map((j) => ({
            kind: 'İş Başvurusu',
            name: j.applicantName,
            phone: j.applicantPhone,
            topic: `${j.jobTitle} (${j.companyName})`,
            detail: j.note,
            status: j.status,
            dateLabel: j.dateLabel,
          })),
        ],
      },
      products: {
        name: 'Store Ürünleri',
        columns: [
          { header: 'Ürün ID', key: 'id', width: 90 },
          { header: 'Ürün Adı', key: 'name', width: 200 },
          { header: 'Kategori', key: 'category', width: 120 },
          { header: 'Fiyat (TL)', key: 'price', width: 90 },
          { header: 'Bedenler', key: 'sizesLabel', width: 150 },
          { header: 'Stok Durumu', key: 'stockLabel', width: 110 },
        ],
        rows: products.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          price: p.price,
          sizesLabel: p.sizes?.length ? p.sizes.join(', ') : 'Standart',
          stockLabel: p.inStock ? 'Stokta Var' : 'Tükendi',
        })),
      },
    };
  }, [
    members,
    activeMembersCount,
    pendingMembers.length,
    orders,
    deliveredOrdersCount,
    pendingOrders.length,
    totalRevenue,
    products,
    announcements,
    eventApplications,
    pendingEventApps.length,
    volunteers,
    aidRequests,
    pendingAidRequests.length,
    jobApplications,
    adBanners.length,
  ]);

  const applicationCsvSheets = useMemo(
    () => ({
      jobApps: {
        name: 'İş Başvuruları',
        columns: [
          { header: 'Başvuru ID', key: 'id', width: 110 },
          { header: 'Aday Ad Soyad', key: 'applicantName', width: 160 },
          { header: 'Telefon', key: 'applicantPhone', width: 130 },
          { header: 'İlan Başlığı', key: 'jobTitle', width: 200 },
          { header: 'Firma', key: 'companyName', width: 180 },
          { header: 'Başvuru Notu', key: 'note', width: 260 },
          { header: 'Durum', key: 'status', width: 130 },
          { header: 'Tarih', key: 'dateLabel', width: 110 },
        ],
        rows: jobApplications.map((j) => ({
          id: j.id,
          applicantName: j.applicantName,
          applicantPhone: j.applicantPhone,
          jobTitle: j.jobTitle,
          companyName: j.companyName,
          note: j.note,
          status: j.status,
          dateLabel: j.dateLabel,
        })),
      } satisfies ExcelSheetData,
      volunteers: {
        name: 'Gönüllülük Başvuruları',
        columns: [
          { header: 'Başvuru ID', key: 'id', width: 110 },
          { header: 'Ad Soyad', key: 'fullName', width: 160 },
          { header: 'Telefon', key: 'phone', width: 130 },
          { header: 'Mahalle', key: 'neighborhood', width: 150 },
          { header: 'Destek Alanı', key: 'skillArea', width: 180 },
          { header: 'Not', key: 'note', width: 260 },
          { header: 'Durum', key: 'status', width: 120 },
          { header: 'Tarih', key: 'dateLabel', width: 110 },
        ],
        rows: volunteers.map((v) => ({
          id: v.id,
          fullName: v.fullName,
          phone: v.phone,
          neighborhood: v.neighborhood,
          skillArea: v.skillArea,
          note: v.note,
          status: v.status,
          dateLabel: v.dateLabel,
        })),
      } satisfies ExcelSheetData,
      weddings: {
        name: 'Düğün Duyuru Başvuruları',
        columns: [
          { header: 'ID', key: 'id', width: 110 },
          { header: 'Başlık', key: 'title', width: 220 },
          { header: 'Gönderen', key: 'submittedBy', width: 150 },
          { header: 'Tarih', key: 'dateLabel', width: 120 },
          { header: 'Saat', key: 'timeLabel', width: 110 },
          { header: 'Konum', key: 'location', width: 180 },
          { header: 'İletişim', key: 'contact', width: 180 },
          { header: 'Onay Durumu', key: 'approvalStatus', width: 120 },
          { header: 'Yayın Durumu', key: 'publishedLabel', width: 110 },
        ],
        rows: announcements
          .filter((a) => a.category === 'dugun')
          .map((w) => ({
            id: w.id,
            title: w.title,
            submittedBy: w.submittedBy || 'Yönetici',
            dateLabel: w.dateLabel,
            timeLabel: w.timeLabel,
            location: w.location,
            contact: [w.contactName, w.contactPhone].filter(Boolean).join(' · ') || '-',
            approvalStatus:
              w.approvalStatus === 'approved'
                ? 'Onaylı'
                : w.approvalStatus === 'rejected'
                ? 'Reddedildi'
                : 'Bekliyor',
            publishedLabel: w.published ? 'Yayında' : 'Pasif',
          })),
      } satisfies ExcelSheetData,
      jobs: {
        name: 'İş İlanı Başvuruları',
        columns: [
          { header: 'ID', key: 'id', width: 110 },
          { header: 'İlan Başlığı', key: 'title', width: 220 },
          { header: 'Firma', key: 'companyName', width: 170 },
          { header: 'Çalışma Şekli', key: 'employmentType', width: 130 },
          { header: 'Konum', key: 'location', width: 160 },
          { header: 'Gönderen', key: 'submittedBy', width: 150 },
          { header: 'İletişim', key: 'contact', width: 180 },
          { header: 'Onay Durumu', key: 'approvalStatus', width: 120 },
          { header: 'Yayın Durumu', key: 'publishedLabel', width: 110 },
        ],
        rows: announcements
          .filter((a) => a.category === 'is')
          .map((j) => ({
            id: j.id,
            title: j.title,
            companyName: j.companyName || '-',
            employmentType: j.employmentType || '-',
            location: j.location,
            submittedBy: j.submittedBy || 'Yönetici',
            contact: [j.contactName, j.contactPhone].filter(Boolean).join(' · ') || '-',
            approvalStatus:
              j.approvalStatus === 'approved'
                ? 'Onaylı'
                : j.approvalStatus === 'rejected'
                ? 'Reddedildi'
                : 'Bekliyor',
            publishedLabel: j.published ? 'Yayında' : 'Pasif',
          })),
      } satisfies ExcelSheetData,
      aid: {
        name: 'Yardım Talepleri',
        columns: [
          { header: 'ID', key: 'id', width: 110 },
          { header: 'Kategori', key: 'category', width: 140 },
          { header: 'Başlık', key: 'title', width: 200 },
          { header: 'Başvuran', key: 'applicantName', width: 150 },
          { header: 'Telefon', key: 'applicantPhone', width: 130 },
          { header: 'Detay', key: 'detail', width: 260 },
          { header: 'Durum', key: 'status', width: 120 },
          { header: 'Tarih', key: 'dateLabel', width: 110 },
        ],
        rows: aidRequests.map((r) => ({
          id: r.id,
          category: r.category,
          title: r.title,
          applicantName: r.applicantName,
          applicantPhone: r.applicantPhone,
          detail: r.detail,
          status: r.status,
          dateLabel: r.dateLabel,
        })),
      } satisfies ExcelSheetData,
      contacts: {
        name: 'İletişim Formu Mesajları',
        columns: [
          { header: 'ID', key: 'id', width: 110 },
          { header: 'Konu', key: 'subject', width: 200 },
          { header: 'Gönderen', key: 'senderName', width: 150 },
          { header: 'Telefon', key: 'senderPhone', width: 130 },
          { header: 'Mesaj', key: 'message', width: 280 },
          { header: 'Durum', key: 'status', width: 120 },
          { header: 'Tarih', key: 'dateLabel', width: 110 },
        ],
        rows: contactMessages.map((m) => ({
          id: m.id,
          subject: m.subject,
          senderName: m.senderName,
          senderPhone: m.senderPhone,
          message: m.message,
          status: m.status,
          dateLabel: m.dateLabel,
        })),
      } satisfies ExcelSheetData,
    }),
    [announcements, aidRequests, contactMessages, jobApplications, volunteers]
  );

  const handleExportExcel = (filenameBase: string, sheet: ExcelSheetData) => {
    const res = downloadExcelWorkbook(filenameBase, [sheet]);
    onNotify?.(
      res.ok
        ? `"${res.filename}" Excel (.xlsx) dosyası indirildi.`
        : 'Excel dosyası indirilemedi. Lütfen cihaz izinlerini kontrol edin.'
    );
  };

  const handleExportCsv = (filenameBase: string, sheet: ExcelSheetData) => {
    const res = downloadCsvFile(filenameBase, sheet);
    onNotify?.(
      res.ok
        ? `"${res.filename}" dosyası indirildi.`
        : 'Dosya indirilemedi. Lütfen cihaz izinlerini kontrol edin.'
    );
  };

  const handleDownloadSingleReport = (tab: ReportTab) => {
    const sheet = reportSheets[tab];
    const res = downloadExcelWorkbook(`Sihli_${sheet.name}`, [sheet]);
    onNotify?.(
      res.ok
        ? `"${res.filename}" Excel dosyası indirildi.`
        : 'Excel dosyası indirilemedi. Lütfen cihaz izinlerini kontrol edin.'
    );
  };

  const handleDownloadFullWorkbook = () => {
    const allSheets: ExcelSheetData[] = [
      reportSheets.summary,
      reportSheets.orders,
      reportSheets.members,
      reportSheets.events,
      reportSheets.announcements,
      reportSheets.support,
      reportSheets.products,
    ];
    const res = downloadExcelWorkbook('Sihli_Dernegi_Tum_Raporlar', allSheets);
    onNotify?.(
      res.ok
        ? `"${res.filename}" Excel dosyası indirildi.`
        : 'Excel dosyası indirilemedi. Lütfen cihaz izinlerini kontrol edin.'
    );
  };

  const handleSponsorImageUpload = (
    e: ChangeEvent<HTMLInputElement>,
    setter: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetSponsorForm = () => {
    setEditingSponsorId(null);
    setSpName('');
    setSpSector('');
    setSpHeadline('');
    setSpDesc('');
    setSpContact('');
    setSpLocation('');
    setSpSlotLabel('Sponsor Reklamı');
    setSpLogo(SIHLI_LOGO_IMAGE);
    setSpBackground(CULTURE_BANNER_IMAGE);
    setSpIsMainSponsor(false);
  };

  const handleStartEditSponsor = (ad: AdBannerItem) => {
    setEditingSponsorId(ad.id);
    setSpName(ad.sponsorName);
    setSpSector(ad.sector);
    setSpHeadline(ad.headline);
    setSpDesc(ad.description);
    setSpContact(ad.contactInfo);
    setSpLocation(ad.location);
    setSpSlotLabel(ad.slotLabel || 'Sponsor Reklamı');
    setSpLogo(ad.logoImage || SIHLI_LOGO_IMAGE);
    setSpBackground(ad.backgroundImage || CULTURE_BANNER_IMAGE);
    setSpIsMainSponsor(Boolean(ad.isMainSponsor));
  };

  const handleAddSponsorSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!spName.trim() || !spSector.trim() || !spHeadline.trim()) return;
    const payload: Omit<AdBannerItem, 'id'> = {
      sponsorName: spName.trim(),
      sector: spSector.trim(),
      logoImage: spLogo || undefined,
      backgroundImage: spBackground || HERO_MOUNTAIN_IMAGE,
      headline: spHeadline.trim(),
      description:
        spDesc.trim() || `${spName.trim()} sponsorluğunda dernek üyelerimize özel fırsatlar.`,
      contactInfo: spContact.trim() || '0532 000 00 00',
      location: spLocation.trim() || 'Adana Merkez',
      mapQuery: spLocation.trim() || 'Adana',
      ctaLabel: 'Sponsor Sayfası',
      slotLabel: spIsMainSponsor ? 'Ana Sponsor' : spSlotLabel.trim() || 'Sponsor Reklamı',
      isMainSponsor: spIsMainSponsor,
      tone: 'dark',
    };
    if (editingSponsorId && onUpdateAdBanner) {
      onUpdateAdBanner({ ...payload, id: editingSponsorId });
    } else {
      onAddAdBanner(payload);
    }
    resetSponsorForm();
  };

  const resetOfficialForm = () => {
    setEditingOfficialId(null);
    setOfficialOrder(String((officialInstitutions.length || 0) + 1));
    setOfficialName('');
    setOfficialDesc('');
    setOfficialPersonName('');
    setOfficialPersonTitle('');
    setOfficialLocation('');
    setOfficialPhone('');
    setOfficialLogo(SIHLI_LOGO_IMAGE);
  };

  const handleStartEditOfficial = (inst: OfficialInstitutionRecord) => {
    setEditingOfficialId(inst.id);
    setOfficialOrder(String(inst.order || 1));
    setOfficialName(inst.name);
    setOfficialDesc(inst.description);
    setOfficialPersonName(inst.officialName);
    setOfficialPersonTitle(inst.officialTitle);
    setOfficialLocation(inst.location);
    setOfficialPhone(inst.phone);
    setOfficialLogo(inst.logoImage || SIHLI_LOGO_IMAGE);
  };

  const handleOfficialSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!officialName.trim() || !officialPhone.trim()) return;
    const parsedOrder = Math.max(1, Number.parseInt(officialOrder, 10) || officialInstitutions.length + 1);
    const payload: Omit<OfficialInstitutionRecord, 'id'> = {
      order: parsedOrder,
      name: officialName.trim(),
      logoImage: officialLogo || undefined,
      description: officialDesc.trim() || `${officialName.trim()} resmi kurum iletişim ve görev bilgileri.`,
      officialName: officialPersonName.trim() || 'Görevli Yetkili',
      officialTitle: officialPersonTitle.trim() || 'Kurum Yetkilisi',
      location: officialLocation.trim() || 'Pozantı / Adana',
      phone: officialPhone.trim(),
    };
    if (editingOfficialId && onUpdateOfficialInstitution) {
      await onUpdateOfficialInstitution({ ...payload, id: editingOfficialId });
    } else if (onAddOfficialInstitution) {
      await onAddOfficialInstitution(payload);
    }
    resetOfficialForm();
  };

  const handleCreateSurveySubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedOptions = surveyOptions.map((o) => o.trim()).filter(Boolean);
    if (!surveyTitle.trim() || cleanedOptions.length < 2) {
      onNotify?.('Anket başlığı ve en az 2 geçerli seçenek giriniz.');
      return;
    }
    const res = await onCreateSurvey?.({
      title: surveyTitle.trim(),
      description: surveyDesc.trim() || undefined,
      options: cleanedOptions,
      notifyMembers: surveyNotifyMembers,
    });
    if (res !== false) {
      setSurveyTitle('');
      setSurveyDesc('');
      setSurveyOptions(['Evet', 'Hayır']);
    }
  };

  const resetPromoForm = () => {
    setEditingPromoId(null);
    setPromoKicker('');
    setPromoTitle('');
    setPromoSubtitle('');
    setPromoCtaLabel('Detayları Gör');
    setPromoTargetTab('announcements');
    setPromoImage(CULTURE_BANNER_IMAGE);
    setPromoPublished(true);
  };

  const handleStartEditPromo = (slide: PromoSlide) => {
    setEditingPromoId(slide.id);
    setPromoKicker(slide.kicker);
    setPromoTitle(slide.title);
    setPromoSubtitle(slide.subtitle);
    setPromoCtaLabel(slide.ctaLabel);
    setPromoTargetTab(slide.targetTab);
    setPromoImage(slide.image || CULTURE_BANNER_IMAGE);
    setPromoPublished(slide.published !== false);
    window.setTimeout(() => {
      promoFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handlePromoSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!promoTitle.trim() || !promoSubtitle.trim()) return;
    const payload: Omit<PromoSlide, 'id'> = {
      kicker: promoKicker.trim() || 'Dernek Duyurusu & Reklam',
      title: promoTitle.trim(),
      subtitle: promoSubtitle.trim(),
      ctaLabel: promoCtaLabel.trim() || 'Detayları Gör',
      targetTab: promoTargetTab,
      image: promoImage || CULTURE_BANNER_IMAGE,
      published: promoPublished,
    };
    if (editingPromoId && onUpdatePromoSlide) {
      onUpdatePromoSlide({ ...payload, id: editingPromoId });
    } else {
      onAddPromoSlide?.(payload);
    }
    resetPromoForm();
  };

  const pendingScheduledCount = scheduledNotifications.filter((n) => n.status === 'Bekliyor').length;
  const activePromoCount = promoSlides.filter((s) => s.published !== false).length;

  const navItems: {
    id: DashboardSection;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Genel Bakış & Eksikler', shortLabel: 'Bakış', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'approvals', label: 'Onay Merkezi', shortLabel: 'Onaylar', icon: <ClipboardCheck className="w-4 h-4" />, badge: totalPendingApprovals },
    { id: 'events', label: 'Etkinlik & Başvurular', shortLabel: 'Etkinlik', icon: <Ticket className="w-4 h-4" />, badge: pendingEventApps.length },
    { id: 'announcements', label: 'Duyuru & İlanlar', shortLabel: 'İlanlar', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'notifications', label: 'Bildirim Zamanlayıcı', shortLabel: 'Bildirimler', icon: <BellRing className="w-4 h-4" />, badge: pendingScheduledCount },
    { id: 'notificationPool', label: 'Bildirim Havuzu', shortLabel: 'Havuz', icon: <Layers className="w-4 h-4" />, badge: notificationPool.length },
    { id: 'surveys', label: 'Anket Yönetimi', shortLabel: 'Anketler', icon: <BarChart3 className="w-4 h-4" />, badge: surveys.filter((s) => s.status === 'active').length },
    { id: 'officials', label: 'Resmi Kurumlar', shortLabel: 'Kurumlar', icon: <Landmark className="w-4 h-4" />, badge: officialInstitutions.length },
    { id: 'orders', label: 'Sipariş Yönetimi', shortLabel: 'Sipariş', icon: <Package className="w-4 h-4" />, badge: pendingOrders.length },
    { id: 'store', label: 'Store & Ürün Yönetimi', shortLabel: 'Store', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'content', label: 'Müzik, Sözlük, Galeri, Telefon & Hakkında', shortLabel: 'İçerik', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'reports', label: 'Raporlama & Excel', shortLabel: 'Rapor', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'transport', label: '405 & Dolmuşlar', shortLabel: 'Ulaşım', icon: <Bus className="w-4 h-4" /> },
    { id: 'promoBanner', label: 'Ana Sayfa Reklam Bannerı', shortLabel: 'Reklam Banner', icon: <ImagePlus className="w-4 h-4" />, badge: activePromoCount },
    { id: 'sponsors', label: 'Sponsor Reklamları', shortLabel: 'Sponsor', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'socialMedia', label: 'Sosyal Medya & YouTube', shortLabel: 'Sosyal Medya', icon: <InstagramIcon className="w-4 h-4" /> },
  ];

  const maxChartVal = Math.max(...DASHBOARD_WEEKLY_SERIES.map((d) => d.members));
  const totalMenuBadges = totalPendingApprovals + pendingEventApps.length + pendingOrders.length;
  const ytPreview = resolveYouTubePreview(ytDraft.channelUrl, ytDraft.videoUrl);

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] flex flex-col transition-colors">
      {/* Main Dashboard Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Dashboard Top Bar with Three-Dot Menu */}
        <header className="sticky top-0 z-50 bg-[#1A1B1F] dark:bg-[#16181D] text-white border-b border-white/10">
          <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={menuOpen ? 'Yönetici menüsünü kapat' : 'Yönetici menüsünü aç'}
                aria-expanded={menuOpen}
                className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white cursor-pointer shrink-0 transition-colors"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <MoreVertical className="w-5 h-5" />}
                {!menuOpen && totalMenuBadges > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C4A46B] text-[#1A1B1F] text-[10px] font-bold tabular-nums flex items-center justify-center">
                    {totalMenuBadges}
                  </span>
                )}
              </button>
              <SihliCrestLogo surface="dark" className="w-7 h-7 shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-white/55 leading-none hidden sm:block">
                  Şıhlı Yönetici Paneli
                </p>
                <h1 className="font-display text-sm sm:text-base font-bold text-white leading-snug">
                  {navItems.find((i) => i.id === section)?.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSection('events');
                  setShowNewEventForm(true);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Etkinlik Ekle</span>
                <span className="sm:hidden">Etkinlik</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSection('announcements');
                  setShowNewAnnForm(true);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Duyuru / Cenaze</span>
                <span className="sm:hidden">Duyuru</span>
              </button>
            </div>
          </div>
        </header>

        {/* Top-to-Bottom Vertical Hamburger Menu (Triggered by Three-Dot Button) */}
        {menuOpen && (
          <>
            <div
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 top-14 z-40 bg-black/45 backdrop-blur-[1px]"
            />
            <nav
              aria-label="Yönetici menüsü"
              className="fixed top-14 left-0 right-0 sm:left-4 sm:right-auto sm:w-80 z-50 max-h-[calc(100vh-4.5rem)] overflow-y-auto bg-[#1A1B1F] dark:bg-[#16181D] text-white border-b sm:border border-white/10 sm:rounded-b-2xl shadow-2xl p-3 flex flex-col gap-1"
            >
              <p className="px-3 pt-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/50">
                Yönetici Sekmeleri
              </p>

              <div className="flex flex-col space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMenuOpen(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      section === item.id
                        ? 'bg-[#981F35] text-white font-semibold'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0 text-left">
                      {item.icon}
                      <span className="leading-snug">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#C4A46B] text-[#1A1B1F] text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="my-2 border-t border-white/10" />

              <div className="flex flex-col space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onToggleDark();
                    setMenuOpen(false);
                  }}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3 rounded-xl bg-white/8 hover:bg-white/14 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isDark ? <Sun className="w-4 h-4 text-[#FBBF24]" /> : <Moon className="w-4 h-4" />}
                  <span>{isDark ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onBackToApp();
                  }}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3 rounded-xl bg-white/8 hover:bg-white/14 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Mobil Uygulamaya Dön</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3 rounded-xl text-[#F87171] hover:bg-white/10 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Çıkış Yap</span>
                </button>
              </div>
            </nav>
          </>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 pb-10 space-y-6">

          {/* 1. OVERVIEW & EKSİKLERİ GÖR */}
          {section === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                <KpiCard label="Aktif / Toplam Üye" value={activeMembersCount} sub={`${members.length} kayıtlı`} />
                <KpiCard
                  label="Onay Bekleyenler"
                  value={totalPendingApprovals}
                  sub="Üye, düğün, iş, gönüllü"
                  highlight={totalPendingApprovals > 0}
                />
                <KpiCard
                  label="Etkinlik Başvurusu"
                  value={pendingEventApps.length}
                  sub={`${eventApplications.length} toplam başvuru`}
                  highlight={pendingEventApps.length > 0}
                />
                <KpiCard
                  label="Yayındaki Duyuru"
                  value={announcements.filter((a) => a.published).length}
                  sub={`${postsCount} topluluk paylaşımı`}
                />
                <KpiCard
                  label="Bekleyen Sipariş"
                  value={pendingOrders.length}
                  sub={`${orders.length} toplam sipariş`}
                />
              </div>

              {/* EKSİKLERİ GÖR PANELİ */}
              <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-[#981F35] dark:text-[#E56B7F]" />
                    <div>
                      <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Eksikleri Gör & Bekleyen İşlemler
                      </h2>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Onay bekleyen talepler, değerlendirilmemiş başvurular ve eksik içerik kayıtları
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('promoBanner')}
                    className="min-h-[36px] px-3 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#981F35]/15 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Ana Sayfa Reklam Bannerı ({activePromoCount})</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <MissingItemTile
                    title="Düğün Tarihi Onayları"
                    count={pendingWeddings.length}
                    detail={pendingWeddings.length > 0 ? 'Üyelerin eklediği düğün tarihleri onay bekliyor.' : 'Bekleyen düğün tarihi yok.'}
                    actionLabel="Onay Merkezine Git"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('weddings');
                    }}
                  />
                  <MissingItemTile
                    title="İş İlanı Onayları"
                    count={pendingJobs.length}
                    detail={pendingJobs.length > 0 ? 'Üyelerin gönderdiği iş ilanları yayın onayı bekliyor.' : 'Bekleyen iş ilanı yok.'}
                    actionLabel="İlanları İncele"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('jobs');
                    }}
                  />
                  <MissingItemTile
                    title="Etkinlik Başvuruları"
                    count={pendingEventApps.length}
                    detail={pendingEventApps.length > 0 ? 'Kontenjanlı etkinlik yanıtları değerlendirme bekliyor.' : 'Bekleyen etkinlik başvurusu yok.'}
                    actionLabel="Adayları Değerlendir"
                    onAction={() => setSection('events')}
                  />
                  <MissingItemTile
                    title="Gönüllülük Başvuruları"
                    count={pendingVolunteers.length}
                    detail={pendingVolunteers.length > 0 ? 'Dernek gönüllüsü olmak isteyen üyeler var.' : 'Tüm gönüllü başvuruları incelendi.'}
                    actionLabel="Gönüllülere Git"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('volunteers');
                    }}
                  />
                  <MissingItemTile
                    title="Üyelik Onayları"
                    count={pendingMembers.length}
                    detail={pendingMembers.length > 0 ? 'Yeni kayıt olan üyeler aktivasyon bekliyor.' : 'Tüm üyeler aktif durumda.'}
                    actionLabel="Üyeleri Yönet"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('members');
                    }}
                  />
                  <MissingItemTile
                    title="Eksik / Yayından Kaldırılan"
                    count={unpublishedAnnouncements.length + missingInfoItems.length}
                    detail="Yayından kaldırılmış ilanlar veya eksik konum/iletişim alanları."
                    actionLabel="İlanları Kontrol Et"
                    onAction={() => setSection('announcements')}
                  />
                  <MissingItemTile
                    title="Üye Sözlük Önerileri"
                    count={pendingLugat.length}
                    detail={
                      pendingLugat.length > 0
                        ? 'Üyelerin önerdiği kelimeler yönetici onayı bekliyor.'
                        : 'Onay bekleyen yeni sözlük kelimesi yok.'
                    }
                    actionLabel="Sözlüğü Denetle"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('dictionary');
                    }}
                  />
                  <MissingItemTile
                    title="Topluluk Paylaşım & Yorumları"
                    count={pendingPosts.length}
                    detail={
                      pendingPosts.length > 0
                        ? `Onay bekleyen paylaşım var · Toplam ${totalCommentsCount} yorum denetlenebilir.`
                        : `Tüm paylaşımlar yayında · ${totalCommentsCount} yorum yönetilebilir.`
                    }
                    actionLabel="Paylaşım & Yorumlara Git"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('community');
                    }}
                  />
                  <MissingItemTile
                    title="Galeri Fotoğraf Onayları"
                    count={pendingGallery.length}
                    detail={
                      pendingGallery.length > 0
                        ? 'Üyelerin yüklediği köy fotoğrafları onay bekliyor.'
                        : 'Bekleyen galeri fotoğrafı yok.'
                    }
                    actionLabel="Galeriyi Denetle"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('gallery');
                    }}
                  />
                  <MissingItemTile
                    title="Şikayet & Rapor Kayıtları"
                    count={openReports.length}
                    detail={
                      openReports.length > 0
                        ? 'Üyelerin bildirdiği içerikler inceleme bekliyor.'
                        : 'İnceleme bekleyen şikayet kaydı yok.'
                    }
                    actionLabel="Raporları İncele"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('contentReports');
                    }}
                  />
                  <MissingItemTile
                    title="Köyün Sorunları Bildirimleri"
                    count={openVillageIssues.length}
                    detail={
                      openVillageIssues.length > 0
                        ? 'Üyelerden gelen köy sorunları resmi birime yönlendirilmeyi bekliyor.'
                        : 'Bekleyen yeni köy sorunu bildirimi yok.'
                    }
                    actionLabel="Sorunları İncele"
                    onAction={() => {
                      setSection('approvals');
                      setApprovalSubTab('villageIssues');
                    }}
                  />
                </div>
              </section>

              {/* Weekly Activity SVG Chart */}
              <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Haftalık Topluluk Etkileşimi
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">Günlük aktif ziyaret ve paylaşım hacmi</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#25865B] dark:text-[#4ADE80] tabular-nums">
                    Son 7 Gün
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
                  {DASHBOARD_WEEKLY_SERIES.map((bar) => {
                    const heightPct = Math.round((bar.members / maxChartVal) * 100);
                    return (
                      <div key={bar.label} className="flex flex-col items-center gap-2 h-full justify-end">
                        <span className="font-mono text-[11px] font-semibold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                          {bar.members}
                        </span>
                        <div className="w-full max-w-[34px] bg-[#F7F7F5] dark:bg-[#111215] rounded-t-lg h-24 flex items-end overflow-hidden">
                          <div
                            className="w-full bg-[#981F35] rounded-t-lg transition-all duration-300"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] font-medium">{bar.label}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* 2. APPROVALS CENTER */}
          {section === 'approvals' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <SubTabButton
                  active={approvalSubTab === 'jobApps'}
                  onClick={() => setApprovalSubTab('jobApps')}
                  label={`İlan Başvuruları (${pendingJobApps.length})`}
                  icon={<JobListingIcon className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'contacts'}
                  onClick={() => setApprovalSubTab('contacts')}
                  label={`İletişim Formu (${pendingContacts.length})`}
                  icon={<Mail className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'volunteers'}
                  onClick={() => setApprovalSubTab('volunteers')}
                  label={`Gönüllülük (${pendingVolunteers.length})`}
                  icon={<HandHeart className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'aid'}
                  onClick={() => setApprovalSubTab('aid')}
                  label={`Yardım Talepleri (${pendingAidRequests.length})`}
                  icon={<LifeBuoy className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'weddings'}
                  onClick={() => setApprovalSubTab('weddings')}
                  label={`Düğün Onayları (${pendingWeddings.length})`}
                  icon={<CalendarHeart className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'jobs'}
                  onClick={() => setApprovalSubTab('jobs')}
                  label={`İş İlanı Onayları (${pendingJobs.length})`}
                  icon={<Megaphone className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'members'}
                  onClick={() => setApprovalSubTab('members')}
                  label={`Üye Yönetimi (${pendingMembers.length})`}
                  icon={<Users className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'community'}
                  onClick={() => setApprovalSubTab('community')}
                  label={`Paylaşım & Yorum (${pendingPosts.length})`}
                  icon={<MessageCircle className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'dictionary'}
                  onClick={() => setApprovalSubTab('dictionary')}
                  label={`Sözlük Onay (${pendingLugat.length})`}
                  icon={<BookOpen className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'gallery'}
                  onClick={() => setApprovalSubTab('gallery')}
                  label={`Galeri Onay (${pendingGallery.length})`}
                  icon={<Camera className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'contentReports'}
                  onClick={() => setApprovalSubTab('contentReports')}
                  label={`Şikayet & Rapor (${openReports.length})`}
                  icon={<Flag className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={approvalSubTab === 'villageIssues'}
                  onClick={() => setApprovalSubTab('villageIssues')}
                  label={`Köyün Sorunları (${openVillageIssues.length})`}
                  icon={<AlertTriangle className="w-3.5 h-3.5" />}
                />
              </div>

              {/* Düğün Onayları + Admin doğrudan Düğün Ekleme */}
              {approvalSubTab === 'weddings' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Üyelerden Gelen Düğün & Nişan Tarihleri
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleExportExcel('Sihli_Dugun_Duyuru_Basvurulari', applicationCsvSheets.weddings)
                        }
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Excel&apos;e Aktar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewCat('dugun');
                          setSection('announcements');
                          setShowNewAnnForm(true);
                        }}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#981F35] text-white text-xs font-semibold cursor-pointer"
                      >
                        + Yönetici Düğün Tarihi Ekle
                      </button>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Onaylı Düğün Doluluk Takvimi (Kırmızı günler onaylanmıştır)
                      </p>
                    </div>
                    <WeddingCalendar mode="browse" compact announcements={announcements} />
                  </div>

                  {pendingWeddings.length === 0 ? (
                    <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-sm text-[#85858B] dark:text-[#A1A5B0]">
                      Onay bekleyen düğün tarihi bulunmuyor.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingWeddings.map((w) => {
                        const dateConflict = findApprovedWeddingConflict(announcements, w.dateLabel, w.id);
                        return (
                          <div
                            key={w.id}
                            className={`bg-white dark:bg-[#191B20] rounded-2xl border p-4 space-y-2 ${
                              dateConflict
                                ? 'border-[#DC2626]/40'
                                : 'border-[#ECECEF] dark:border-[#2A2D36]'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="space-y-1">
                                <p className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
                                  Gönderen: {w.submittedBy || 'Üye'} · {w.dateLabel} · {w.timeLabel}
                                </p>
                                <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                                  {w.title}
                                </h3>
                                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                                  {w.location} · İletişim: {w.contactName} {w.contactPhone}
                                </p>
                                <p className="text-xs text-[#202124]/80 dark:text-[#E5E7EB]">{w.description}</p>
                                {dateConflict && (
                                  <p className="text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                                    Çakışma: {w.dateLabel} tarihinde zaten onaylı düğün ({dateConflict.title}) var. Aynı güne ikinci düğün onaylanamaz.
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={Boolean(dateConflict)}
                                  onClick={() => onApproveAnnouncement(w.id)}
                                  className="min-h-[40px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{dateConflict ? 'Tarih Dolu' : 'Onayla & Yayınla'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRejectAnnouncement(w.id)}
                                  className="min-h-[40px] px-3.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/8 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reddet</span>
                                </button>
                              </div>
                            </div>
                            <AdminReplyThread
                              replies={w.replies}
                              onSendReply={(text) => onReplyAnnouncement(w.id, text)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {rejectedWeddings.length > 0 && (
                    <div className="space-y-2.5 pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36]">
                      <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#C9364B]">
                        Reddedilen Düğün Talepleri ({rejectedWeddings.length}) · Geri Alınabilir
                      </h3>
                      {rejectedWeddings.map((w) => {
                        const dateConflict = findApprovedWeddingConflict(announcements, w.dateLabel, w.id);
                        return (
                          <div
                            key={w.id}
                            className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#C9364B]/25 p-4 space-y-2"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-0.5">
                                <p className="text-xs font-semibold text-[#C9364B]">
                                  Reddedildi · {w.submittedBy || 'Üye'} · {w.dateLabel}
                                </p>
                                <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                  {w.title}
                                </p>
                                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">{w.location}</p>
                                {dateConflict && (
                                  <p className="text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                                    Çakışma: {w.dateLabel} tarihi ({dateConflict.title}) tarafından dolu.
                                  </p>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onRevertAnnouncement(w.id)}
                                  className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Geri Al (Beklemeye Al)</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={Boolean(dateConflict)}
                                  onClick={() => onApproveAnnouncement(w.id)}
                                  className="min-h-[38px] px-3 rounded-xl bg-[#25865B] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{dateConflict ? 'Tarih Dolu' : 'Onayla'}</span>
                                </button>
                              </div>
                            </div>
                            <AdminReplyThread
                              replies={w.replies}
                              onSendReply={(text) => onReplyAnnouncement(w.id, text)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* İş İlanı Onayları */}
              {approvalSubTab === 'jobs' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Üyelerden Gelen İş İlanı Onayları
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        handleExportExcel('Sihli_Is_Ilani_Duyurulari', applicationCsvSheets.jobs)
                      }
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel&apos;e Aktar</span>
                    </button>
                  </div>
                  {pendingJobs.length === 0 ? (
                    <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-sm text-[#85858B] dark:text-[#A1A5B0]">
                      Onay bekleyen iş ilanı bulunmuyor.
                    </div>
                  ) : (
                    pendingJobs.map((job) => (
                      <div
                        key={job.id}
                        className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
                              Gönderen Üye: {job.submittedBy || 'Üye'} · {job.createdAt}
                            </p>
                            <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                              {job.title} — {job.companyName}
                            </h3>
                            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                              Yönetici: {job.contactName} ({job.contactPhone}) · Konum: {job.location}
                            </p>
                            <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB] leading-relaxed pt-1">
                              {job.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onApproveAnnouncement(job.id)}
                              className="min-h-[40px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Onayla & Yayınla</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectAnnouncement(job.id)}
                              className="min-h-[40px] px-3.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/8 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reddet</span>
                            </button>
                          </div>
                        </div>
                        <AdminReplyThread
                          replies={job.replies}
                          onSendReply={(text) => onReplyAnnouncement(job.id, text)}
                        />
                      </div>
                    ))
                  )}

                  {rejectedJobs.length > 0 && (
                    <div className="space-y-2.5 pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36]">
                      <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#C9364B]">
                        Reddedilen İş İlanları ({rejectedJobs.length}) · Geri Alınabilir
                      </h3>
                      {rejectedJobs.map((job) => (
                        <div
                          key={job.id}
                          className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#C9364B]/25 p-4 space-y-2"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <p className="text-xs font-semibold text-[#C9364B]">
                                Reddedildi · {job.submittedBy || 'Üye'}
                              </p>
                              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {job.title} — {job.companyName}
                              </p>
                              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">{job.location}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onRevertAnnouncement(job.id)}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Geri Al (Beklemeye Al)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onApproveAnnouncement(job.id)}
                                className="min-h-[38px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Onayla</span>
                              </button>
                            </div>
                          </div>
                          <AdminReplyThread
                            replies={job.replies}
                            onSendReply={(text) => onReplyAnnouncement(job.id, text)}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* İlan Başvuruları */}
              {approvalSubTab === 'jobApps' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Üyelerden Gelen İş İlanı Başvuruları
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        handleExportExcel('Sihli_Is_Basvurulari', applicationCsvSheets.jobApps)
                      }
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel&apos;e Aktar</span>
                    </button>
                  </div>
                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {jobApplications.map((app) => (
                      <div key={app.id} className="p-4 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {app.applicantName} · {app.jobTitle}
                              </p>
                              <span
                                className={`text-[11px] font-semibold ${
                                  app.status === 'Onaylandı'
                                    ? 'text-[#25865B] dark:text-[#4ADE80]'
                                    : app.status === 'Reddedildi'
                                    ? 'text-[#C9364B]'
                                    : 'text-[#981F35] dark:text-[#E56B7F]'
                                }`}
                              >
                                · {app.status}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                              {app.companyName} · {app.applicantPhone} · {app.dateLabel}
                            </p>
                            <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{app.note}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {app.status !== 'Onaylandı' && (
                              <button
                                type="button"
                                onClick={() => onDecideJobApplication(app.id, 'Onaylandı')}
                                className="min-h-[38px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold cursor-pointer"
                              >
                                Onayla
                              </button>
                            )}
                            {app.status !== 'Reddedildi' && (
                              <button
                                type="button"
                                onClick={() => onDecideJobApplication(app.id, 'Reddedildi')}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] text-xs font-semibold cursor-pointer"
                              >
                                Reddet
                              </button>
                            )}
                            {app.status !== 'Değerlendiriliyor' && (
                              <button
                                type="button"
                                onClick={() => onDecideJobApplication(app.id, 'Değerlendiriliyor')}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Geri Al</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <AdminReplyThread
                          replies={app.replies}
                          onSendReply={(text) => onReplyJobApplication(app.id, text)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* İletişim Formu Mesajları */}
              {approvalSubTab === 'contacts' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      İletişim Formu Mesajları
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        handleExportExcel('Sihli_Iletisim_Mesajlari', applicationCsvSheets.contacts)
                      }
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel&apos;e Aktar</span>
                    </button>
                  </div>
                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {contactMessages.map((msg) => (
                      <div key={msg.id} className="p-4 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {msg.subject}
                              </p>
                              <span
                                className={`text-[11px] font-semibold ${
                                  msg.status === 'Yanıtlandı' ? 'text-[#25865B] dark:text-[#4ADE80]' : 'text-[#981F35] dark:text-[#E56B7F]'
                                }`}
                              >
                                · {msg.status}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                              {msg.senderName} · {msg.senderPhone} · {msg.dateLabel}
                            </p>
                            <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{msg.message}</p>
                          </div>

                          {msg.status !== 'Yanıtlandı' ? (
                            <button
                              type="button"
                              onClick={() => onMarkContactReplied(msg.id)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] text-white text-xs font-semibold cursor-pointer shrink-0"
                            >
                              Yanıtlandı İşaretle
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onRevertContactReplied(msg.id)}
                              className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Geri Al</span>
                            </button>
                          )}
                        </div>
                        <AdminReplyThread
                          replies={msg.replies}
                          onSendReply={(text) => onReplyContactMessage(msg.id, text)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Gönüllülük Başvuruları Kontrolü + Gönüllülük Alanları Yönetimi */}
              {approvalSubTab === 'volunteers' && (
                <div className="space-y-4">
                  {/* Gönüllülük Alanları Düzenleme */}
                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                          Gönüllülük Alanları Yönetimi
                        </h3>
                        <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                          Üyelerin başvuru formunda seçebileceği gönüllülük alanlarını ekleyin, düzenleyin veya kaldırın.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newVolAreaInput}
                        onChange={(e) => setNewVolAreaInput(e.target.value)}
                        placeholder="Yeni gönüllülük alanı adı yazın..."
                        className="flex-1 min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newVolAreaInput.trim()) return;
                          onAddVolunteerArea?.(newVolAreaInput);
                          setNewVolAreaInput('');
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Alan Ekle</span>
                      </button>
                    </div>

                    <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36] border-t border-[#ECECEF] dark:border-[#2A2D36]">
                      {volunteerAreas.map((area) => {
                        const isEditing = editingVolAreaOld === area;
                        return (
                          <div
                            key={area}
                            className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            {isEditing ? (
                              <div className="flex-1 flex items-center gap-2 min-w-0">
                                <input
                                  type="text"
                                  value={editingVolAreaDraft}
                                  onChange={(e) => setEditingVolAreaDraft(e.target.value)}
                                  className="flex-1 min-h-[36px] rounded-lg border border-[#981F35] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (editingVolAreaDraft.trim()) {
                                      onUpdateVolunteerArea?.(area, editingVolAreaDraft);
                                    }
                                    setEditingVolAreaOld(null);
                                  }}
                                  className="min-h-[36px] px-3 rounded-lg bg-[#25865B] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Kaydet
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingVolAreaOld(null)}
                                  className="min-h-[36px] px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#85858B] cursor-pointer"
                                >
                                  İptal
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                                  {area}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingVolAreaOld(area);
                                      setEditingVolAreaDraft(area);
                                    }}
                                    className="min-h-[32px] px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-[11px] font-semibold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1 hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Düzenle</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteVolunteerArea?.(area)}
                                    aria-label={`${area} alanını sil`}
                                    className="min-h-[32px] px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-[11px] font-semibold text-[#C9364B] hover:bg-[#C9364B]/8 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Kaldır</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Dernek Gönüllülük Başvuruları ({volunteers.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        handleExportExcel('Sihli_Gonulluluk_Basvurulari', applicationCsvSheets.volunteers)
                      }
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel&apos;e Aktar</span>
                    </button>
                  </div>
                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {volunteers.map((v) => (
                      <div key={v.id} className="p-4 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {v.fullName}
                              </p>
                              <span
                                className={`text-[11px] font-semibold ${
                                  v.status === 'Onaylandı'
                                    ? 'text-[#25865B] dark:text-[#4ADE80]'
                                    : v.status === 'Reddedildi'
                                    ? 'text-[#C9364B]'
                                    : 'text-[#981F35] dark:text-[#E56B7F]'
                                }`}
                              >
                                · {v.status}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                              {v.skillArea} · {v.neighborhood} · {v.phone}
                            </p>
                            <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{v.note}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {v.status !== 'Onaylandı' && (
                              <button
                                type="button"
                                onClick={() => onDecideVolunteer(v.id, 'Onaylandı')}
                                className="min-h-[38px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold cursor-pointer"
                              >
                                Onayla
                              </button>
                            )}
                            {v.status !== 'Reddedildi' && (
                              <button
                                type="button"
                                onClick={() => onDecideVolunteer(v.id, 'Reddedildi')}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] text-xs font-semibold cursor-pointer"
                              >
                                Reddet
                              </button>
                            )}
                            {v.status !== 'Bekliyor' && (
                              <button
                                type="button"
                                onClick={() => onDecideVolunteer(v.id, 'Bekliyor')}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Geri Al</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <AdminReplyThread
                          replies={v.replies}
                          onSendReply={(text) => onReplyVolunteer(v.id, text)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Yardım Talepleri Yönetimi */}
              {approvalSubTab === 'aid' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Yardım & Destek Talepleri
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        handleExportExcel('Sihli_Yardim_Talepleri', applicationCsvSheets.aid)
                      }
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel&apos;e Aktar</span>
                    </button>
                  </div>
                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {aidRequests.map((req) => (
                      <div key={req.id} className="p-4 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {req.title}
                              </p>
                              <span
                                className={`text-[11px] font-semibold ${
                                  req.status === 'Onaylandı' || req.status === 'Tamamlandı'
                                    ? 'text-[#25865B] dark:text-[#4ADE80]'
                                    : req.status === 'Reddedildi'
                                    ? 'text-[#C9364B]'
                                    : 'text-[#981F35] dark:text-[#E56B7F]'
                                }`}
                              >
                                · {req.status}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                              {req.category} · {req.applicantName} ({req.applicantPhone}) · {req.dateLabel}
                            </p>
                            <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{req.detail}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {req.status !== 'Onaylandı' && req.status !== 'Tamamlandı' && (
                              <button
                                type="button"
                                onClick={() => onDecideAidRequest(req.id, 'Onaylandı')}
                                className="min-h-[38px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold cursor-pointer"
                              >
                                Onayla
                              </button>
                            )}
                            {req.status !== 'Tamamlandı' && (
                              <button
                                type="button"
                                onClick={() => onDecideAidRequest(req.id, 'Tamamlandı')}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold cursor-pointer"
                              >
                                Tamamlandı
                              </button>
                            )}
                            {req.status !== 'Reddedildi' && (
                              <button
                                type="button"
                                onClick={() => onDecideAidRequest(req.id, 'Reddedildi')}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] text-xs font-semibold cursor-pointer"
                              >
                                Reddet
                              </button>
                            )}
                            {req.status !== 'İnceleniyor' && (
                              <button
                                type="button"
                                onClick={() => onDecideAidRequest(req.id, 'İnceleniyor')}
                                className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Geri Al</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <AdminReplyThread
                          replies={req.replies}
                          onSendReply={(text) => onReplyAidRequest(req.id, text)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Üyeler Tablosu */}
              {approvalSubTab === 'members' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Üye adı veya mahalle ara..."
                        className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleExportExcel('Sihli_Uyeler', reportSheets.members)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel&apos;e Aktar</span>
                    </button>
                  </div>

                  {recentlyApprovedMember && (
                    <div className="rounded-2xl bg-[#128C7E]/10 dark:bg-[#128C7E]/20 border border-[#128C7E]/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-[#128C7E] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-[#202124] dark:text-[#F3F4F6]">
                            {recentlyApprovedMember.fullName} üyeliği onaylandı!
                          </p>
                          <p className="text-[#5E5E64] dark:text-[#A1A5B0] mt-0.5">
                            Üyenin kayıtlı numarasına ({recentlyApprovedMember.phone}) WhatsApp üzerinden &ldquo;Üyeliğiniz onaylandı&rdquo; mesajı gönderebilirsiniz.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {buildWhatsAppUrl(
                          recentlyApprovedMember.phone,
                          buildMemberApprovedWhatsAppMessage(recentlyApprovedMember.fullName)
                        ) && (
                          <a
                            href={buildWhatsAppUrl(
                              recentlyApprovedMember.phone,
                              buildMemberApprovedWhatsAppMessage(recentlyApprovedMember.fullName)
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#128C7E] hover:bg-[#0E7065] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>WhatsApp&apos;tan Mesaj Gönder</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setRecentlyApprovedMember(null)}
                          aria-label="Kapat"
                          className="min-h-[38px] px-2.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  <section className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                            <th className="py-3 px-4">Ad Soyad</th>
                            <th className="py-3 px-4">Telefon</th>
                            <th className="py-3 px-4">Köy / Adana İkametgahı</th>
                            <th className="py-3 px-4">Durum</th>
                            <th className="py-3 px-4 text-right">İşlem</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36] text-sm">
                          {filteredMembers.map((m) => {
                            const memberWaUrl = buildWhatsAppUrl(
                              m.phone,
                              buildMemberApprovedWhatsAppMessage(m.fullName)
                            );
                            return (
                            <tr key={m.id} className="hover:bg-[#F7F7F5]/60 dark:hover:bg-[#23262E]/60">
                              <td className="py-3 px-4 font-semibold text-[#202124] dark:text-[#F3F4F6] whitespace-nowrap">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
                                    <SafeImage
                                      src={m.avatar || MEMBER_AVATAR_IMAGE}
                                      alt={m.fullName}
                                      className="w-full h-full object-cover"
                                      fallbackTitle={m.fullName[0]}
                                      fallbackSrc={MEMBER_AVATAR_IMAGE}
                                    />
                                  </div>
                                  <span>{m.fullName}</span>
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#85858B] dark:text-[#A1A5B0] whitespace-nowrap">
                                {m.phone}
                              </td>
                              <td className="py-3 px-4 text-xs text-[#202124] dark:text-[#E5E7EB] min-w-[200px]">
                                <p className="font-medium leading-snug">
                                  Köy: {m.villageAddress || m.neighborhood}
                                </p>
                                {m.adanaAddress && (
                                  <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] leading-snug mt-0.5">
                                    Adana: {m.adanaAddress}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 px-4 text-xs whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    m.status === 'Aktif' || m.status === 'Onaylandı'
                                      ? 'text-[#25865B] dark:text-[#4ADE80]'
                                      : 'text-[#981F35] dark:text-[#E56B7F]'
                                  }`}
                                >
                                  {m.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <select
                                    aria-label={`${m.fullName} üyelik durumu`}
                                    value={m.status === 'Onay Bekliyor' ? 'Onay Bekliyor' : 'Onaylandı'}
                                    onChange={(e) => {
                                      const val = e.target.value as 'Onaylandı' | 'Onay Bekliyor';
                                      onUpdateMemberStatus(m.id, val);
                                      if (val === 'Onaylandı') setRecentlyApprovedMember(m);
                                    }}
                                    className="min-h-[36px] px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] cursor-pointer"
                                  >
                                    <option value="Onay Bekliyor">Onay Bekliyor</option>
                                    <option value="Onaylandı">Onaylandı</option>
                                  </select>
                                  {m.status === 'Onay Bekliyor' ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onUpdateMemberStatus(m.id, 'Onaylandı');
                                          setRecentlyApprovedMember(m);
                                        }}
                                        className="min-h-[36px] px-3 rounded-lg bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold cursor-pointer"
                                      >
                                        Onayla
                                      </button>
                                      {memberWaUrl && (
                                        <a
                                          href={memberWaUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={() => {
                                            onUpdateMemberStatus(m.id, 'Onaylandı');
                                            setRecentlyApprovedMember(m);
                                          }}
                                          title="Üyeliği onayla ve WhatsApp'tan 'Üyeliğiniz onaylandı' mesajı gönder"
                                          className="min-h-[36px] px-3 rounded-lg bg-[#128C7E] hover:bg-[#0E7065] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                                        >
                                          <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                                          <span>Onayla &amp; WhatsApp</span>
                                        </a>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      {memberWaUrl && (
                                        <a
                                          href={memberWaUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="Üyeye WhatsApp üzerinden 'Üyeliğiniz onaylandı' mesajı gönder"
                                          className="min-h-[36px] px-3 rounded-lg bg-[#128C7E]/12 hover:bg-[#128C7E] text-[#128C7E] dark:text-[#4ADE80] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                                        >
                                          <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                                          <span>WhatsApp</span>
                                        </a>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => onToggleMemberStatus(m.id)}
                                        className="min-h-[36px] px-3 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                                      >
                                        Beklemeye Al
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* Üye Paylaşımları & Yorum Moderasyonu (Onay Merkezi) */}
              {approvalSubTab === 'community' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Üye Paylaşımları & Yorum Denetimi
                      </h2>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Üyelerin eklediği tüm gönderileri onaylayıp reddedebilir, uygunsuz paylaşım veya yorumları tek tıkla kaldırabilirsiniz.
                      </p>
                    </div>
                  </div>

                  {posts.length === 0 ? (
                    <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-sm text-[#85858B] dark:text-[#A1A5B0]">
                      Henüz topluluk paylaşımı bulunmuyor.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {[...posts]
                        .sort((a, b) => {
                          const rank = (s?: string) => (s === 'pending' ? 0 : s === 'rejected' ? 2 : 1);
                          return rank(a.approvalStatus) - rank(b.approvalStatus);
                        })
                        .map((post) => {
                          const st = post.approvalStatus || 'approved';
                          return (
                            <div
                              key={post.id}
                              className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                      {post.authorName}
                                    </span>
                                    <span className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                                      · {post.authorLocation} · {post.createdAt}
                                    </span>
                                    <span
                                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                        st === 'pending'
                                          ? 'bg-[#B45309]/12 text-[#B45309] dark:text-[#FBBF24]'
                                          : st === 'rejected'
                                          ? 'bg-[#C9364B]/12 text-[#C9364B]'
                                          : 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                      }`}
                                    >
                                      {st === 'pending'
                                        ? 'Onay Bekliyor'
                                        : st === 'rejected'
                                        ? 'Reddedildi'
                                        : 'Yayında'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">
                                    {post.content}
                                  </p>
                                  {post.image && (
                                    <div className="mt-2 w-40 aspect-video rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36]">
                                      <SafeImage src={post.image} alt={post.authorName} className="w-full h-full object-cover" />
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  {st !== 'approved' && (
                                    <button
                                      type="button"
                                      onClick={() => onApprovePost(post.id)}
                                      className="min-h-[36px] px-3 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Onayla</span>
                                    </button>
                                  )}
                                  {st !== 'rejected' && (
                                    <button
                                      type="button"
                                      onClick={() => onRejectPost(post.id)}
                                      className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#B45309] dark:text-[#FBBF24] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      <span>Gizle / Reddet</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onDeletePost(post.id)}
                                    className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Sil</span>
                                  </button>
                                </div>
                              </div>

                              {post.comments.length > 0 && (
                                <div className="rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3 space-y-2">
                                  <p className="text-[11px] font-bold text-[#85858B] dark:text-[#A1A5B0]">
                                    Yorumlar ({post.comments.length})
                                  </p>
                                  {post.comments.map((c) => (
                                    <div
                                      key={c.id}
                                      className="flex items-start justify-between gap-2 text-xs border-b last:border-b-0 border-[#ECECEF] dark:border-[#2A2D36] pb-2 last:pb-0"
                                    >
                                      <div className="min-w-0">
                                        <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                                          {c.authorName}:{' '}
                                        </span>
                                        <span className="text-[#202124]/85 dark:text-[#E5E7EB]">
                                          {c.text}
                                        </span>
                                        <span className="text-[10px] text-[#85858B] ml-1.5">
                                          ({c.timeAgo}{c.edited ? ' · düzenlendi' : ''})
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => onDeleteComment(post.id, c.id)}
                                        className="shrink-0 min-h-[28px] px-2.5 rounded-lg bg-[#C9364B]/10 text-[#C9364B] hover:bg-[#C9364B] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Kaldır</span>
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* Şikayet & Rapor Kayıtları */}
              {approvalSubTab === 'contentReports' && (
                <div className="space-y-3">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Üyelerden Gelen İçerik Şikayet ve Raporları
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Topluluk akışında veya yorumlarda şikayet edilen içerikleri inceleyip kaldırabilir veya raporu kapatabilirsiniz.
                    </p>
                  </div>

                  {reports.length === 0 ? (
                    <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-sm text-[#85858B] dark:text-[#A1A5B0]">
                      Henüz şikayet / rapor kaydı bulunmuyor.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {reports.map((rep) => (
                        <div
                          key={rep.id}
                          className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#C9364B]/12 text-[#C9364B]">
                                {rep.targetType === 'post' ? 'Topluluk Paylaşımı' : 'Yorum'} · {rep.reason}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                  rep.status === 'Çözüldü'
                                    ? 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                    : 'bg-[#B45309]/12 text-[#B45309] dark:text-[#FBBF24]'
                                }`}
                              >
                                {rep.status}
                              </span>
                              <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                                {rep.createdAt}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                              Hedef Üye: {rep.targetAuthor} · Bildiren: {rep.reportedBy}
                            </p>
                            <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB] rounded-xl bg-[#F7F7F5] dark:bg-[#111215] p-2.5 border border-[#ECECEF] dark:border-[#2A2D36]">
                              &ldquo;{rep.targetContent}&rdquo;
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {rep.targetType === 'post' && (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeletePost(rep.targetId);
                                  onResolveReport(rep.id);
                                }}
                                className="min-h-[36px] px-3 rounded-xl bg-[#C9364B] hover:bg-[#A6283B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Paylaşımı Kaldır</span>
                              </button>
                            )}
                            {rep.targetType === 'comment' && rep.postId && (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteComment(rep.postId!, rep.targetId);
                                  onResolveReport(rep.id);
                                }}
                                className="min-h-[36px] px-3 rounded-xl bg-[#C9364B] hover:bg-[#A6283B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Yorumu Kaldır</span>
                              </button>
                            )}
                            {rep.status !== 'Çözüldü' && (
                              <button
                                type="button"
                                onClick={() => onResolveReport(rep.id)}
                                className="min-h-[36px] px-3 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Çözüldü İşaretle</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteReport(rep.id)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] hover:text-[#C9364B] text-xs font-semibold cursor-pointer"
                            >
                              Kaydı Sil
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Üyelerin Önerdiği Sözcük Onayları */}
              {approvalSubTab === 'dictionary' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Üyelerden Gelen Sözlük Kelime Önerileri
                      </h2>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Uygunsuz veya hatalı kelimeleri onaylamadan reddedip silebilirsiniz.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSection('content');
                        setContentSubTab('dictionary');
                      }}
                      className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] cursor-pointer"
                    >
                      Sözlük Düzenlemeye Git
                    </button>
                  </div>

                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {[...lugatEntries]
                      .sort((a, b) => {
                        const rank = (s?: string) => (s === 'pending' ? 0 : s === 'rejected' ? 2 : 1);
                        return rank(a.approvalStatus) - rank(b.approvalStatus);
                      })
                      .map((entry) => {
                        const entryKey = entry.id || entry.word;
                        const st = entry.approvalStatus || 'approved';
                        return (
                          <div
                            key={entryKey}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-display text-sm font-bold text-[#981F35] dark:text-[#E56B7F]">
                                  {entry.word}
                                </p>
                                <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                                  · {entry.contributor || 'Üye'}
                                </span>
                                <span
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                    st === 'pending'
                                      ? 'bg-[#B45309]/12 text-[#B45309] dark:text-[#FBBF24]'
                                      : st === 'rejected'
                                      ? 'bg-[#C9364B]/12 text-[#C9364B]'
                                      : 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                  }`}
                                >
                                  {st === 'pending'
                                    ? 'Onay Bekliyor'
                                    : st === 'rejected'
                                    ? 'Reddedildi'
                                    : 'Yayında'}
                                </span>
                              </div>
                              <p className="text-xs font-medium text-[#202124] dark:text-[#F3F4F6]">
                                {entry.meaning}
                              </p>
                              <p className="text-xs italic text-[#5E5E64] dark:text-[#A1A5B0]">
                                “{entry.example}”
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {st !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => onApproveLugatEntry(entryKey)}
                                  className="min-h-[36px] px-3 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Onayla</span>
                                </button>
                              )}
                              {st !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => onRejectLugatEntry(entryKey)}
                                  className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#B45309] dark:text-[#FBBF24] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Reddet</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteLugatEntry(entryKey)}
                                className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Sil</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Galeri Fotoğraf Onayları */}
              {approvalSubTab === 'gallery' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Köy Galerisi Fotoğraf Onayları
                      </h2>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Üyelerin paylaştığı galeri fotoğraflarını yayın öncesi onaylayın veya kaldırın.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...galleryPhotos]
                      .sort((a, b) => {
                        const rank = (s?: string) => (s === 'pending' ? 0 : s === 'rejected' ? 2 : 1);
                        return rank(a.approvalStatus) - rank(b.approvalStatus);
                      })
                      .map((photo) => {
                        const st = photo.approvalStatus || 'approved';
                        return (
                          <div
                            key={photo.id}
                            className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden flex flex-col justify-between"
                          >
                            <div>
                              <div className="aspect-video bg-[#F7F7F5] dark:bg-[#23262E] relative">
                                <SafeImage src={photo.image} alt={photo.title} className="w-full h-full object-cover" />
                                <span
                                  className={`absolute top-2 right-2 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs ${
                                    st === 'pending'
                                      ? 'bg-[#B45309] text-white'
                                      : st === 'rejected'
                                      ? 'bg-[#C9364B] text-white'
                                      : 'bg-[#25865B] text-white'
                                  }`}
                                >
                                  {st === 'pending'
                                    ? 'Onay Bekliyor'
                                    : st === 'rejected'
                                    ? 'Reddedildi'
                                    : 'Yayında'}
                                </span>
                              </div>
                              <div className="p-4 space-y-1">
                                <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                                  {photo.album} · {photo.dateLabel}
                                </p>
                                <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                  {photo.title}
                                </p>
                                <p className="text-xs text-[#5E5E64] dark:text-[#A1A5B0] line-clamp-2">
                                  {photo.caption}
                                </p>
                                <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                                  Paylaşan: {photo.photographer}
                                </p>
                              </div>
                            </div>
                            <div className="px-4 pb-4 flex flex-wrap items-center gap-2">
                              {st !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => onApproveGalleryPhoto(photo.id)}
                                  className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Onayla</span>
                                </button>
                              )}
                              {st !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => onRejectGalleryPhoto(photo.id)}
                                  className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#B45309] dark:text-[#FBBF24] text-xs font-semibold cursor-pointer"
                                >
                                  Reddet
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteGalleryPhoto(photo.id)}
                                className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Sil</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Köyün Sorunları: Resmi Birime İletme & Takip */}
              {approvalSubTab === 'villageIssues' && (
                <div className="space-y-3">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Üyelerden Gelen Köy Sorunları
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Üyelerin dernek ekibine ilettiği sorunları inceleyin, ilgili resmi birime iletin ve durumu güncelleyin.
                    </p>
                  </div>

                  {villageIssues.length === 0 ? (
                    <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Henüz üyelerden iletilmiş bir köy sorunu kaydı bulunmuyor.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {villageIssues.map((issue) => {
                        const unitPresets = [
                          ...sortOfficialInstitutions(officialInstitutions).map((o) => o.name),
                          'Pozantı Orman İşletme Şefliği',
                          'Toroslar EDAŞ Arıza Birimi',
                          'ASKİ Su ve Kanalizasyon İdaresi',
                        ];
                        const selectedPreset =
                          issueForwardUnitMap[issue.id] ?? issue.forwardedUnit ?? unitPresets[0] ?? 'Diğer';
                        const isCustomUnit = selectedPreset === '__custom__';
                        const customUnitVal = issueForwardCustomMap[issue.id] || '';
                        const resolvedForwardUnit = isCustomUnit
                          ? customUnitVal.trim()
                          : selectedPreset.trim();
                        const forwardNoteVal =
                          issueForwardNoteMap[issue.id] ?? issue.forwardedNote ?? '';

                        return (
                          <div
                            key={issue.id}
                            className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-md bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-[10px] font-bold text-[#981F35] dark:text-[#E56B7F]">
                                    {issue.category}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                      issue.status === 'Çözüldü'
                                        ? 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                        : issue.status === 'Resmi Birime İletildi'
                                        ? 'bg-[#0284C7]/12 text-[#0284C7] dark:text-[#38BDF8]'
                                        : 'bg-[#B45309]/12 text-[#B45309] dark:text-[#FBBF24]'
                                    }`}
                                  >
                                    {issue.status}
                                  </span>
                                  <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                                    {issue.dateLabel}
                                  </span>
                                </div>
                                <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                  {issue.title}
                                </h3>
                                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                                  Bildiren: <strong className="text-[#202124] dark:text-[#F3F4F6]">{issue.reporterName}</strong> · {issue.reporterPhone} · Konum: {issue.location}
                                </p>
                              </div>
                            </div>

                            <p className="text-xs text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed bg-[#F7F7F5] dark:bg-[#111215] rounded-xl p-3 border border-[#ECECEF] dark:border-[#2A2D36]">
                              {issue.description}
                            </p>

                            {issue.image && (
                              <div className="rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] max-w-xs">
                                <SafeImage
                                  src={issue.image}
                                  alt={issue.title}
                                  className="w-full h-36 object-cover"
                                />
                              </div>
                            )}

                            {issue.forwardedUnit && (
                              <div className="rounded-xl bg-[#0284C7]/8 border border-[#0284C7]/25 px-3 py-2 text-xs">
                                <p className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                                  İletilen Resmi Birim: {issue.forwardedUnit}
                                  {issue.forwardedAt ? ` (${issue.forwardedAt})` : ''}
                                </p>
                                {issue.forwardedNote && (
                                  <p className="text-[#202124]/85 dark:text-[#E5E7EB] mt-0.5">
                                    {issue.forwardedNote}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Resmi Birime İletme Paneli */}
                            <div className="rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3 space-y-2.5">
                              <p className="text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6]">
                                Resmi Birime İlet / Durumu Güncelle
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <select
                                  value={
                                    unitPresets.includes(selectedPreset) || isCustomUnit
                                      ? selectedPreset
                                      : '__custom__'
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setIssueForwardUnitMap((prev) => ({ ...prev, [issue.id]: val }));
                                  }}
                                  className="min-h-[38px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                                >
                                  {unitPresets.map((unit) => (
                                    <option key={unit} value={unit}>
                                      {unit}
                                    </option>
                                  ))}
                                  <option value="__custom__">Diğer / Özel Resmi Birim Yaz...</option>
                                </select>

                                <input
                                  type="text"
                                  value={forwardNoteVal}
                                  onChange={(e) =>
                                    setIssueForwardNoteMap((prev) => ({
                                      ...prev,
                                      [issue.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="İletim veya çözüm notu (isteğe bağlı)"
                                  className="min-h-[38px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                                />
                              </div>

                              {(isCustomUnit || (!unitPresets.includes(selectedPreset) && selectedPreset)) && (
                                <input
                                  type="text"
                                  value={
                                    isCustomUnit
                                      ? customUnitVal
                                      : issueForwardCustomMap[issue.id] ?? selectedPreset
                                  }
                                  onChange={(e) => {
                                    setIssueForwardUnitMap((prev) => ({
                                      ...prev,
                                      [issue.id]: '__custom__',
                                    }));
                                    setIssueForwardCustomMap((prev) => ({
                                      ...prev,
                                      [issue.id]: e.target.value,
                                    }));
                                  }}
                                  placeholder="Özel resmi birim adı (Örn: Karayolları Bölge Müdürlüğü)"
                                  className="w-full min-h-[38px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                                />
                              )}

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={!resolvedForwardUnit}
                                  onClick={() =>
                                    void onForwardVillageIssue?.(
                                      issue.id,
                                      resolvedForwardUnit,
                                      forwardNoteVal.trim() || undefined
                                    )
                                  }
                                  className="min-h-[36px] px-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Resmi Birime İlet</span>
                                </button>
                                {issue.status !== 'Çözüldü' && (
                                  <button
                                    type="button"
                                    onClick={() => void onUpdateVillageIssueStatus?.(issue.id, 'Çözüldü')}
                                    className="min-h-[36px] px-3 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Çözüldü İşaretle</span>
                                  </button>
                                )}
                                {issue.status !== 'İnceleniyor' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onUpdateVillageIssueStatus?.(issue.id, 'İnceleniyor')
                                    }
                                    className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                                  >
                                    İncelemeye Al
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void onDeleteVillageIssue?.(issue.id)}
                                  className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ml-auto"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Sil</span>
                                </button>
                              </div>
                            </div>

                            <AdminReplyThread
                              replies={issue.replies}
                              onSendReply={(text) => onReplyVillageIssue?.(issue.id, text)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. ETKİNLİK OLUŞTURMA (SINIRLI/SINIRSIZ + 10 SORU) & BAŞVURU DEĞERLENDİRME */}
          {section === 'events' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Etkinlik Yönetimi & Kontenjan Başvuruları
                  </h2>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Etkinlikler yalnızca yöneticiler tarafından eklenir. Sınırlı etkinliklerde adayların soru yanıtlarını onaylayıp reddedebilirsiniz.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleExportExcel('Sihli_Etkinlik_Basvurulari', reportSheets.events)
                    }
                    className="min-h-[42px] px-3.5 rounded-xl border border-[#25865B] text-[#25865B] dark:text-[#4ADE80] hover:bg-[#25865B]/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Excel&apos;e Aktar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewEventForm((prev) => !prev)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Yeni Etkinlik Ekle</span>
                  </button>
                </div>
              </div>

              {showNewEventForm && (
                <form
                  onSubmit={handleCreateEventSubmit}
                  className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Yönetici Etkinlik Oluşturma
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowNewEventForm(false)}
                      className="text-[#85858B] dark:text-[#A1A5B0] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Etkinlik Başlığı</label>
                      <input
                        type="text"
                        required
                        value={evTitle}
                        onChange={(e) => setEvTitle(e.target.value)}
                        placeholder="Örn: Şıhlı Yayla Kültür Gezisi"
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Katılım Tipi</label>
                      <select
                        value={evCapType}
                        onChange={(e) => setEvCapType(e.target.value as 'unlimited' | 'limited')}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      >
                        <option value="limited">Sınırlı Kontenjanlı (Başvuru & Sorulu)</option>
                        <option value="unlimited">Sınırsız · Herkese Açık</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Tarih</label>
                      <input
                        type="text"
                        value={evDate}
                        onChange={(e) => setEvDate(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Saat</label>
                      <input
                        type="text"
                        value={evTime}
                        onChange={(e) => setEvTime(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Konum</label>
                      <input
                        type="text"
                        value={evLocation}
                        onChange={(e) => setEvLocation(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                  </div>

                  {evCapType === 'limited' && (
                    <div className="space-y-3 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <label className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                          Kontenjan Limiti (Kişi Sayısı)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={evCapLimit}
                          onChange={(e) => setEvCapLimit(Number(e.target.value))}
                          className="w-32 min-h-[38px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] font-mono font-bold tabular-nums focus:outline-none focus:border-[#981F35]"
                        />
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                            Etkinlik Başvuru Soruları ({evQuestions.length} Soru)
                          </p>
                          <button
                            type="button"
                            onClick={() => setEvQuestions((prev) => [...prev, ''])}
                            className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Soru Ekle</span>
                          </button>
                        </div>
                        {evQuestions.length === 0 ? (
                          <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] py-1">
                            Henüz soru eklenmedi. İsterseniz yukarıdan dilediğiniz kadar soru ekleyebilir veya sorusuz kontenjanlı etkinlik yayınlayabilirsiniz.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {evQuestions.map((qText, idx) => (
                              <div key={idx} className="flex items-center gap-1.5">
                                <span className="font-mono text-[11px] text-[#85858B] dark:text-[#A1A5B0] w-5 shrink-0">
                                  {idx + 1}.
                                </span>
                                <input
                                  type="text"
                                  value={qText}
                                  placeholder="Soru metnini yazın..."
                                  onChange={(e) =>
                                    setEvQuestions((prev) =>
                                      prev.map((q, i) => (i === idx ? e.target.value : q))
                                    )
                                  }
                                  className="flex-1 min-h-[36px] rounded-lg bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-2.5 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEvQuestions((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  aria-label={`${idx + 1}. soruyu kaldır`}
                                  title="Soruyu kaldır"
                                  className="w-8 h-9 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] hover:border-[#C9364B] text-[#85858B] hover:text-[#C9364B] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Etkinlik Açıklaması</label>
                    <textarea
                      rows={2}
                      required
                      value={evSummary}
                      onChange={(e) => setEvSummary(e.target.value)}
                      placeholder="Etkinlik detayları..."
                      className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold cursor-pointer"
                  >
                    Etkinliği Yayınla
                  </button>
                </form>
              )}

              {/* Sınırlı Etkinlik Kontenjan Özeti */}
              {limitedEvents.map((ev) => {
                const apps = eventApplications.filter((a) => a.eventId === ev.id);
                const approvedCount = apps.filter((a) => a.status === 'approved').length;
                const limit = ev.capacityLimit || 70;
                const pct = Math.min(100, Math.round((approvedCount / limit) * 100));

                return (
                  <section
                    key={ev.id}
                    className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#25865B] dark:text-[#4ADE80]">
                          Sınırlı Kontenjan · {ev.dateLabel}
                        </p>
                        <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                          {ev.title}
                        </h3>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-sm font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                          {approvedCount} / {limit} Onaylı
                        </p>
                        <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                          Toplam {apps.length} başvuru · {apps.filter((a) => a.status === 'pending').length} bekliyor
                        </p>
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full bg-[#F7F7F5] dark:bg-[#111215] overflow-hidden">
                      <div
                        className="h-full bg-[#25865B] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {apps.length === 0 ? (
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] py-2">Henüz başvuru gelmedi.</p>
                    ) : (
                      <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                        {apps.map((app) => {
                          const isExpanded = expandedAppId === app.id;
                          return (
                            <div key={app.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                      {app.applicantName}
                                    </p>
                                    <span
                                      className={`text-[11px] font-semibold ${
                                        app.status === 'approved'
                                          ? 'text-[#25865B] dark:text-[#4ADE80]'
                                          : app.status === 'rejected'
                                          ? 'text-[#C9364B]'
                                          : 'text-[#981F35] dark:text-[#E56B7F]'
                                      }`}
                                    >
                                      ·{' '}
                                      {app.status === 'approved'
                                        ? 'Onaylandı'
                                        : app.status === 'rejected'
                                        ? 'Reddedildi'
                                        : 'İnceleme Bekliyor'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                                    <span className="font-mono tabular-nums">{app.applicantPhone}</span> · {app.answers.length} soru yanıtlandı · {app.submittedAt}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedAppId(isExpanded ? null : app.id)}
                                    className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                                  >
                                    {isExpanded ? 'Yanıtları Gizle' : `Yanıtları Gör (${app.answers.length})`}
                                  </button>
                                  {app.status !== 'approved' && (
                                    <button
                                      type="button"
                                      onClick={() => onDecideEventApplication(app.id, 'approved')}
                                      className="min-h-[36px] px-3 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Onayla</span>
                                    </button>
                                  )}
                                  {app.status !== 'rejected' && (
                                    <button
                                      type="button"
                                      onClick={() => onDecideEventApplication(app.id, 'rejected')}
                                      className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/8 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      <span>Reddet</span>
                                    </button>
                                  )}
                                  {app.status !== 'pending' && (
                                    <button
                                      type="button"
                                      onClick={() => onDecideEventApplication(app.id, 'pending')}
                                      className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span>Geri Al</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  {app.answers.map((qa, idx) => (
                                    <div key={idx} className="text-xs space-y-0.5">
                                      <p className="font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                                        {idx + 1}. {qa.question}
                                      </p>
                                      <p className="font-medium text-[#202124] dark:text-[#F3F4F6]">{qa.answer}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* 4. DUYURU, CENAZE (5 ALAN), DÜĞÜN & İŞ İLANLARI (YAYINDA / YAYINDAN KALDIRILDI) */}
          {section === 'announcements' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Duyuru veya iş ilanı ara..."
                    className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleExportExcel('Sihli_Duyuru_Ve_Ilanlar', reportSheets.announcements)
                    }
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Excel&apos;e Aktar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewAnnForm((prev) => !prev)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#981F35] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Yeni Duyuru / Cenaze / Düğün / İlan</span>
                  </button>
                </div>
              </div>

              {showNewAnnForm && (
                <form
                  onSubmit={handleCreateAnnouncementSubmit}
                  className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Yeni Duyuru Oluştur
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowNewAnnForm(false)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#85858B] dark:text-[#A1A5B0] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Kategori</label>
                      <select
                        value={newCat}
                        onChange={(e) => setNewCat(e.target.value as AnnouncementCategory)}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      >
                        <option value="cenaze">Cenaze & Taziye (5 Özel Alan)</option>
                        <option value="dugun">Düğün & Nişan Tarihi</option>
                        <option value="is">İş İlanı</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Başlık / Unvan</label>
                      <input
                        type="text"
                        required
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder={
                          newCat === 'cenaze'
                            ? 'Örn: Merhum Ahmet Kaya Vefat İlanı'
                            : newCat === 'is'
                            ? 'Aranan unvan'
                            : 'Düğün / Nişan başlığı'
                        }
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                  </div>

                  {newCat === 'cenaze' && (
                    <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3">
                      <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Cenaze & Taziye Zorunlu Bilgileri
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#202124] dark:text-[#E5E7EB] mb-1">Defin Tarihi</label>
                          <input
                            type="text"
                            required
                            value={burialDate}
                            onChange={(e) => setBurialDate(e.target.value)}
                            placeholder="Örn: 30 Kasım 2026"
                            className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#202124] dark:text-[#E5E7EB] mb-1">Defin Saati</label>
                          <input
                            type="text"
                            required
                            value={burialTime}
                            onChange={(e) => setBurialTime(e.target.value)}
                            placeholder="Örn: 13:30 (Öğle Namazı)"
                            className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#202124] dark:text-[#E5E7EB] mb-1">Defin Yeri</label>
                          <input
                            type="text"
                            required
                            value={burialPlace}
                            onChange={(e) => setBurialPlace(e.target.value)}
                            placeholder="Örn: Şıhlı Yukarı Mahalle Kabristanı"
                            className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#202124] dark:text-[#E5E7EB] mb-1">Taziyeevi</label>
                          <input
                            type="text"
                            required
                            value={condolenceHouse}
                            onChange={(e) => setCondolenceHouse(e.target.value)}
                            placeholder="Örn: Şıhlı Kültür Evi Taziye Salonu"
                            className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#202124] dark:text-[#E5E7EB] mb-1">
                          Taziye Yerinin Konumu (Üyeler haritada görebilir)
                        </label>
                        <input
                          type="text"
                          required
                          value={condolenceLocation}
                          onChange={(e) => setCondolenceLocation(e.target.value)}
                          placeholder="Örn: Şıhlı Merkez Mahallesi Camii Yanı No: 2, Develi / Kayseri"
                          className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                        />
                      </div>
                    </div>
                  )}

                  {newCat === 'is' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Firma Adı</label>
                        <input
                          type="text"
                          required
                          value={newCompany}
                          onChange={(e) => setNewCompany(e.target.value)}
                          placeholder="Firma adı"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Çalışma Şekli</label>
                        <input
                          type="text"
                          value={newEmploymentType}
                          onChange={(e) => setNewEmploymentType(e.target.value)}
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">İş Yerinin Konumu</label>
                        <input
                          type="text"
                          value={newLocation}
                          onChange={(e) => setNewLocation(e.target.value)}
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                        />
                      </div>
                    </div>
                  )}

                  {newCat === 'dugun' && (
                    <div className="space-y-3">
                      <WeddingCalendar
                        mode="select"
                        compact
                        announcements={announcements}
                        selectedDateKey={parseWeddingDateKey(newDate)}
                        onSelectEmptyDate={(_key, formatted) => setNewDate(formatted)}
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Seçilen Tarih</label>
                          <input
                            type="text"
                            value={newDate}
                            onChange={(e) => setNewDate(e.target.value)}
                            placeholder="Örn: 12 Aralık 2026"
                            className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Saat</label>
                          <input
                            type="text"
                            value={newTime}
                            onChange={(e) => setNewTime(e.target.value)}
                            placeholder="18:30 – 23:00"
                            className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Konum / Salon</label>
                          <input
                            type="text"
                            value={newLocation}
                            onChange={(e) => setNewLocation(e.target.value)}
                            className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        {newCat === 'is' ? 'Yöneticinin Adı' : 'İletişim Kişisi'}
                      </label>
                      <input
                        type="text"
                        value={newContactName}
                        onChange={(e) => setNewContactName(e.target.value)}
                        placeholder="Ad Soyad"
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        {newCat === 'is' ? 'Yöneticinin Telefonu' : 'İletişim Telefonu'}
                      </label>
                      <input
                        type="tel"
                        value={newContactPhone}
                        onChange={(e) => setNewContactPhone(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      {newCat === 'is' ? 'İşin Tanımı ve Özellikleri' : 'Açıklama'}
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={newSummary}
                      onChange={(e) => setNewSummary(e.target.value)}
                      placeholder="Detayları girin..."
                      className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    Yayınla
                  </button>
                </form>
              )}

              <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                {filteredAnnouncements.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        {item.category.toUpperCase()} · {item.dateLabel} ·{' '}
                        <span
                          className={
                            item.published
                              ? 'text-[#25865B] dark:text-[#4ADE80] font-semibold'
                              : 'text-[#C9364B] font-semibold'
                          }
                        >
                          {item.published ? 'Yayında' : 'Yayından Kaldırıldı'}
                        </span>
                      </p>
                      <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5 truncate">
                        {item.title}
                        {item.companyName ? ` · ${item.companyName}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleAnnouncementPublish(item.id)}
                        className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                      >
                        {item.published ? 'Yayından Kaldır' : 'Yeniden Yayınla'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAnnouncement(item.id)}
                        aria-label="Duyuruyu sil"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0] hover:text-[#C9364B] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. ORDERS MANAGEMENT (İLERİ / GERİ DURUM GÜNCELLEME, HAVALE/EFT ONAYI & İPTAL) */}
          {section === 'orders' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Sipariş, Havale/EFT Onayı ve Teslimat Yönetimi
                  </h2>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Sipariş statüsünü ileri alabilir, hata durumunda önceki aşamaya geri çekebilir veya iptalleri geri alabilirsiniz.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExportExcel('Sihli_Siparisler', reportSheets.orders)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel&apos;e Aktar (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportCsv('Sihli_Siparisler', reportSheets.orders)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#25865B]/40 text-[#25865B] dark:text-[#4ADE80] hover:bg-[#25865B]/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV İndir</span>
                  </button>
                  <span className="font-mono text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                    {orders.length} Sipariş
                  </span>
                </div>
              </div>

              {/* Havale / EFT Banka Hesabı Bilgileri Düzenleyici */}
              <form
                onSubmit={handleSaveBankSubmit}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Dernek Havale / EFT Banka Hesap Bilgileri
                      </h3>
                      <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                        Üyelerin sepet ödeme ekranında gördüğü banka, alıcı ve IBAN bilgisini buradan güncelleyebilirsiniz.
                      </p>
                    </div>
                  </div>
                  {bankSavedFlash && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#25865B] dark:text-[#4ADE80]">
                      <CheckCircle2 className="w-4 h-4" />
                      Güncellendi
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0] mb-1">
                      Banka Adı & Şube
                    </label>
                    <input
                      type="text"
                      required
                      value={bankDraft.bankName}
                      onChange={(e) => {
                        bankDirtyRef.current = true;
                        setBankDraft((prev) => ({ ...prev, bankName: e.target.value }));
                      }}
                      placeholder="Örn: Ziraat Bankası · Adana Şubesi"
                      className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0] mb-1">
                      Şube Kodu / Ek Bilgi (Opsiyonel)
                    </label>
                    <input
                      type="text"
                      value={bankDraft.branch || ''}
                      onChange={(e) => {
                        bankDirtyRef.current = true;
                        setBankDraft((prev) => ({ ...prev, branch: e.target.value }));
                      }}
                      placeholder="Örn: Seyhan Şubesi (124)"
                      className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0] mb-1">
                      Hesap Sahibi / Alıcı Adı
                    </label>
                    <input
                      type="text"
                      required
                      value={bankDraft.accountHolder}
                      onChange={(e) => {
                        bankDirtyRef.current = true;
                        setBankDraft((prev) => ({ ...prev, accountHolder: e.target.value }));
                      }}
                      className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0] mb-1">
                      IBAN Numarası
                    </label>
                    <input
                      type="text"
                      required
                      value={bankDraft.iban}
                      onChange={(e) => {
                        bankDirtyRef.current = true;
                        setBankDraft((prev) => ({ ...prev, iban: e.target.value }));
                      }}
                      placeholder="TR00 0000 ..."
                      className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 font-mono text-xs text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="text"
                    value={bankDraft.note || ''}
                    onChange={(e) => {
                      bankDirtyRef.current = true;
                      setBankDraft((prev) => ({ ...prev, note: e.target.value }));
                    }}
                    placeholder="Ödeme açıklaması notu (Opsiyonel — Örn: Açıklamaya Ad Soyad ve Telefon yazınız)"
                    className="flex-1 min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Havale Bilgilerini Kaydet
                  </button>
                </div>
              </form>

              <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                {orders.map((ord) => {
                  const canRevert =
                    ord.status === 'Teslim Edildi' ||
                    ord.status === 'Teslimata İletildi' ||
                    ord.status === 'İptal Edildi' ||
                    (ord.status === 'Onaylandı & Hazırlanıyor' && ord.paymentMethod === 'Havale / EFT');

                  const revertLabel =
                    ord.status === 'İptal Edildi'
                      ? 'İptali Geri Al'
                      : ord.status === 'Teslim Edildi'
                      ? '← Teslimata Al'
                      : ord.status === 'Teslimata İletildi'
                      ? '← Hazırlanıyora Al'
                      : '← Onay Bekleyene Al';

                  return (
                    <div
                      key={ord.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                            {ord.id} · {ord.date}
                          </span>
                          <span className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                            · {ord.customerName}
                          </span>
                          {ord.customerPhone && (
                            <span className="font-mono text-xs text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                              ({ord.customerPhone})
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6]">
                          {ord.itemsSummary}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#202124] dark:text-[#E5E7EB]">
                            <CreditCard className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                            <span>{ord.paymentMethod}</span>
                            {ord.paymentMethod === 'Havale / EFT' && (
                              <span
                                className={
                                  ord.paymentVerified
                                    ? 'text-[#25865B] dark:text-[#4ADE80]'
                                    : 'text-[#D97706] dark:text-[#FBBF24]'
                                }
                              >
                                ({ord.paymentVerified ? 'Ödeme Onaylı' : 'Dekont / Hesap Kontrolü Bekliyor'})
                              </span>
                            )}
                          </span>

                          <span className="inline-flex items-center gap-1 text-[#85858B] dark:text-[#A1A5B0]">
                            <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0" />
                            <span>{ord.deliveryLocation}</span>
                          </span>
                        </div>

                        {ord.transferReference && (
                          <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                            Havale/EFT Açıklaması:{' '}
                            <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                              {ord.transferReference}
                            </span>
                          </p>
                        )}

                        <p
                          className={`font-mono text-xs font-bold tabular-nums pt-0.5 ${
                            ord.status === 'İptal Edildi'
                              ? 'text-[#C9364B]'
                              : ord.status === 'Teslim Edildi'
                              ? 'text-[#25865B] dark:text-[#4ADE80]'
                              : ord.status === 'Havale/EFT Onayı Bekliyor'
                              ? 'text-[#D97706] dark:text-[#FBBF24]'
                              : 'text-[#981F35] dark:text-[#E56B7F]'
                          }`}
                        >
                          {ord.totalAmount} TL · {ord.status}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ord.status === 'Havale/EFT Onayı Bekliyor' && (
                          <button
                            type="button"
                            onClick={() => onApproveOrderPayment(ord.id)}
                            className="min-h-[40px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Havale/EFT Onayla & Hazırla</span>
                          </button>
                        )}
                        {ord.status !== 'Havale/EFT Onayı Bekliyor' &&
                          ord.status !== 'İptal Edildi' &&
                          ord.status !== 'Teslim Edildi' && (
                            <button
                              type="button"
                              onClick={() => onAdvanceOrderStatus(ord.id)}
                              className="min-h-[40px] px-3.5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              {ord.status === 'Onaylandı & Hazırlanıyor'
                                ? 'Teslimata İlet →'
                                : 'Teslim Edildi İşaretle →'}
                            </button>
                          )}
                        {canRevert && (
                          <button
                            type="button"
                            onClick={() => onRevertOrderStatus(ord.id)}
                            className="min-h-[40px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{revertLabel}</span>
                          </button>
                        )}
                        {ord.status !== 'İptal Edildi' && ord.status !== 'Teslim Edildi' && (
                          <button
                            type="button"
                            onClick={() => onCancelOrder(ord.id)}
                            className="min-h-[40px] px-3.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Siparişi İptal Et
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            </div>
          )}

          {/* 5B. STORE ÜRÜN & BEDEN YÖNETİMİ */}
          {section === 'store' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddProductSubmit}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      {editingProdId ? 'Mevcut Ürünü Düzenle' : 'Store’a Yeni Ürün Ekle & Beden Tanımla'}
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      {editingProdId
                        ? 'Seçtiğiniz ürünün adını, kategorisini, fiyatını, görselini ve beden seçeneklerini güncelleyin.'
                        : 'Store sayfasında listelenecek ürünleri ekleyin, mevcut ürünleri düzenleyin ve stok durumunu yönetin.'}
                    </p>
                  </div>
                  {editingProdId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                    >
                      Düzenlemeyi İptal Et
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Ürün Adı
                    </label>
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="Örn: Şıhlı Koleksiyon Tişört"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Kategori
                    </label>
                    <select
                      value={prodCat}
                      onChange={(e) => {
                        const val = e.target.value;
                        setProdCat(val);
                        if (val === 'Tişört') {
                          setProdEnableSizes(true);
                          if (prodSizes.length === 0) setProdSizes(DEFAULT_TSHIRT_SIZES);
                          setProdImg(PRODUCT_TSHIRT_IMAGE);
                        } else if (val === 'Kupa Bardak') {
                          setProdEnableSizes(false);
                          setProdImg(PRODUCT_MUG_IMAGE);
                        } else if (val === 'Atkı') {
                          setProdEnableSizes(false);
                          setProdImg(CULTURE_BANNER_IMAGE);
                        } else if (val === 'Anahtarlık') {
                          setProdEnableSizes(false);
                          setProdImg(HERO_MOUNTAIN_IMAGE);
                        }
                      }}
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6]"
                    >
                      <option value="Tişört">Tişört</option>
                      <option value="Kupa Bardak">Kupa Bardak</option>
                      <option value="Atkı">Atkı</option>
                      <option value="Anahtarlık">Anahtarlık</option>
                      <option value="Diğer">Diğer (Özel Kategori)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Fiyat (TL)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm font-mono tabular-nums text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                </div>

                {prodCat === 'Diğer' && (
                  <input
                    type="text"
                    required
                    value={prodCustomCat}
                    onChange={(e) => setProdCustomCat(e.target.value)}
                    placeholder="Özel kategori adı..."
                    className="w-full sm:max-w-xs min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6]"
                  />
                )}

                <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#202124] dark:text-[#F3F4F6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodEnableSizes}
                      onChange={(e) => setProdEnableSizes(e.target.checked)}
                      className="w-4 h-4 accent-[#981F35]"
                    />
                    <Tag className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                    <span>Beden Seçenekleri Aktif (S, M, L, XL, XXL vb.)</span>
                  </label>

                  {prodEnableSizes && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {prodSizes.map((sz) => (
                          <span
                            key={sz}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-mono font-bold text-[#202124] dark:text-[#F3F4F6]"
                          >
                            <span>{sz}</span>
                            <button
                              type="button"
                              onClick={() => setProdSizes((prev) => prev.filter((x) => x !== sz))}
                              className="text-[#85858B] hover:text-[#C9364B] cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 max-w-xs">
                        <input
                          type="text"
                          value={prodCustomSize}
                          onChange={(e) => setProdCustomSize(e.target.value)}
                          placeholder="Ek beden (XS, 3XL...)"
                          className="flex-1 min-h-[36px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-2.5 text-xs text-[#202124] dark:text-[#F3F4F6]"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomProdSize}
                          className="min-h-[36px] px-3 rounded-lg bg-[#202124] dark:bg-[#23262E] text-white text-xs font-semibold cursor-pointer"
                        >
                          + Ekle
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Açıklama
                    </label>
                    <textarea
                      rows={2}
                      value={prodDesc}
                      onChange={(e) => setProdDesc(e.target.value)}
                      placeholder="Ürün açıklaması..."
                      className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                      Ürün Görseli
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {STORE_IMAGE_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setProdImg(preset.url)}
                          className={`w-10 h-10 rounded-xl overflow-hidden border-2 cursor-pointer ${
                            prodImg === preset.url
                              ? 'border-[#981F35]'
                              : 'border-[#ECECEF] dark:border-[#2A2D36] opacity-75'
                          }`}
                          title={preset.label}
                        >
                          <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                      <label className="min-h-[40px] px-3 rounded-xl border border-dashed border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1.5 cursor-pointer">
                        <ImagePlus className="w-4 h-4" />
                        <span>Görsel Yükle</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSponsorImageUpload(e, setProdImg)}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    {editingProdId ? 'Değişiklikleri Kaydet' : 'Ürünü Store’a Ekle'}
                  </button>
                  {editingProdId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="min-h-[42px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  )}
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Store Ürün Listesi ({products.length})
                  </h3>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Tüm aktif ve tükenen ürünleri Türkçe karakter uyumlu Excel (.xlsx) formatında dışa aktarabilirsiniz.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleExportExcel('Sihli_Store_Urunleri', reportSheets.products)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel&apos;e Aktar</span>
                </button>
              </div>

              <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#F7F7F5] dark:bg-[#23262E] shrink-0">
                        {product.image && (
                          <SafeImage src={product.image} alt={product.name} className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                          {product.category} · {product.inStock ? 'Stokta Var' : 'Tükendi'}
                        </p>
                        <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] truncate">
                          {product.name}
                        </p>
                        <p className="font-mono text-xs font-bold text-[#981F35] dark:text-[#E56B7F]">
                          {product.price} TL
                          {product.sizes && product.sizes.length > 0 && (
                            <span className="text-[#85858B] dark:text-[#A1A5B0] font-normal">
                              {' '}
                              · Bedenler: {product.sizes.join(', ')}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEditProduct(product)}
                        className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Düzenle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleProductStock(product.id)}
                        className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                      >
                        {product.inStock ? 'Tükendi Yap' : 'Stokta Yap'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(product.id)}
                        aria-label="Ürünü sil"
                        className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Çıkar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* 5C. RAPORLAMA & EXCEL İNDİRME */}
          {section === 'reports' && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#25865B]/10 dark:bg-[#25865B]/20 text-[#25865B] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Dernek Raporlama & Excel (.xlsx) Dışa Aktarım
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Üyeler, siparişler, gelir özeti, etkinlikler, yardımlar ve Store ürünlerini Türkçe karakterleri bozulmadan tek tıkla Excel’e indirin.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadFullWorkbook}
                  className="min-h-[42px] px-4 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Tüm Raporları Excel İndir (.xlsx)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                <KpiCard label="Toplam Store Geliri" value={totalRevenue} sub="TL (İptal hariç)" highlight />
                <KpiCard label="Teslim Edilen Sipariş" value={deliveredOrdersCount} sub={`${orders.length} toplam sipariş`} />
                <KpiCard label="Aktif Üye Sayısı" value={activeMembersCount} sub={`${members.length} toplam kayıt`} />
                <KpiCard
                  label="Etkinlik Başvuruları"
                  value={eventApplications.length}
                  sub={`${eventApplications.filter((e) => e.status === 'approved').length} onaylı`}
                />
                <KpiCard label="Store Ürünü" value={products.length} sub={`${announcements.length} duyuru & ilan`} />
              </div>

              {/* Report Tab Selector + Export Single Sheet Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'summary', label: 'Genel Özet' },
                      { id: 'orders', label: 'Siparişler' },
                      { id: 'members', label: 'Üyeler' },
                      { id: 'events', label: 'Etkinlik Başvuruları' },
                      { id: 'announcements', label: 'Duyuru & İlanlar' },
                      { id: 'support', label: 'Gönüllü & Yardım' },
                      { id: 'products', label: 'Store Ürünleri' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReportTab(tab.id)}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        reportTab === tab.id
                          ? 'bg-[#981F35] text-white'
                          : 'bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownloadSingleReport(reportTab)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Bu Tabloyu Excel İndir (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleExportCsv(`Sihli_${reportSheets[reportTab].name}`, reportSheets[reportTab])
                    }
                    className="min-h-[38px] px-3.5 rounded-xl border border-[#25865B] text-[#25865B] dark:text-[#4ADE80] hover:bg-[#25865B]/10 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV İndir (.csv)</span>
                  </button>
                </div>
              </div>

              {/* Report Preview Table */}
              <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                    {reportSheets[reportTab].name} Önizlemesi
                  </h3>
                  <span className="font-mono text-xs text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                    {reportSheets[reportTab].rows.length} satır
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                        {reportSheets[reportTab].columns.map((col) => (
                          <th key={col.key} className="py-3 px-4 whitespace-nowrap">
                            {col.header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36] text-xs">
                      {reportSheets[reportTab].rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-[#F7F7F5]/60 dark:hover:bg-[#23262E]/60">
                          {reportSheets[reportTab].columns.map((col) => (
                            <td
                              key={col.key}
                              className="py-2.5 px-4 text-[#202124] dark:text-[#E5E7EB] whitespace-nowrap max-w-[260px] truncate"
                            >
                              {String(row[col.key] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 6. ULAŞIM (405 BASİT KALKIŞ/VARIŞ + ABB LİNKİ & DOLMUŞLAR) */}
          {section === 'transport' && (
            <div className="space-y-6">
              {/* ABB 405 Otobüs Hattı Yönetimi */}
              <div className="space-y-4">
                <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#25865B] dark:text-[#4ADE80]">
                      Adana Büyükşehir Belediyesi
                    </p>
                    <a
                      href={ABB_405_OFFICIAL_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6] hover:text-[#25865B] inline-flex items-center gap-1.5"
                    >
                      <span>405 Akçatur – Tekel – Pozantı Hattı</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Yalnızca Adana kalkış/Pozantı varış ve Pozantı kalkış/Adana varış saatlerini düzenleyin.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={ABB_405_OFFICIAL_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[42px] px-3.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1.5"
                    >
                      <span>ABB Sayfasına Git</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={onSync405Schedule}
                      className="min-h-[42px] px-4 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>ABB 405 Tarifesini Eşitle</span>
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleAddBusSubmit}
                  className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3"
                >
                  <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Yeni 405 Sefer Saati Ekle
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                    <input
                      type="text"
                      value={newBusLineCode}
                      onChange={(e) => setNewBusLineCode(e.target.value)}
                      placeholder="Hat (405)"
                      className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm font-mono dark:text-[#F3F4F6]"
                    />
                    <select
                      value={newBusDirection}
                      onChange={(e) =>
                        setNewBusDirection(e.target.value as 'Adana → Pozantı' | 'Pozantı → Adana')
                      }
                      className="sm:col-span-2 min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm dark:text-[#F3F4F6]"
                    >
                      <option value="Adana → Pozantı">Adana Kalkış → Pozantı Varış</option>
                      <option value="Pozantı → Adana">Pozantı Kalkış → Adana Varış</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={newBusDepTime}
                      onChange={(e) => setNewBusDepTime(e.target.value)}
                      placeholder="Kalkış (Örn: 06:30)"
                      className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm font-mono tabular-nums dark:text-[#F3F4F6]"
                    />
                    <input
                      type="text"
                      required
                      value={newBusArrTime}
                      onChange={(e) => setNewBusArrTime(e.target.value)}
                      placeholder="Varış (Örn: 08:15)"
                      className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm font-mono tabular-nums dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                    >
                      Sefer Ekle
                    </button>
                  </div>
                </form>

                <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                  {busSchedules.map((bus) => {
                    const isEditing = editingBusId === bus.id && editBusDraft;
                    return (
                      <div key={bus.id} className="p-4">
                        {isEditing ? (
                          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                            <input
                              type="text"
                              value={editBusDraft.lineCode}
                              onChange={(e) =>
                                setEditBusDraft({ ...editBusDraft, lineCode: e.target.value })
                              }
                              className="min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs font-mono dark:text-[#F3F4F6]"
                            />
                            <select
                              value={editBusDraft.direction}
                              onChange={(e) => {
                                const dir = e.target.value as 'Adana → Pozantı' | 'Pozantı → Adana';
                                const isAdana = dir === 'Adana → Pozantı';
                                setEditBusDraft({
                                  ...editBusDraft,
                                  direction: dir,
                                  departureLocation: isAdana ? 'Adana Kalkış' : 'Pozantı Kalkış',
                                  arrivalLocation: isAdana ? 'Pozantı Varış' : 'Adana Varış',
                                });
                              }}
                              className="sm:col-span-2 min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs dark:text-[#F3F4F6]"
                            >
                              <option value="Adana → Pozantı">Adana → Pozantı</option>
                              <option value="Pozantı → Adana">Pozantı → Adana</option>
                            </select>
                            <input
                              type="text"
                              value={editBusDraft.departureTime}
                              onChange={(e) =>
                                setEditBusDraft({ ...editBusDraft, departureTime: e.target.value })
                              }
                              placeholder="Kalkış"
                              className="min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs font-mono tabular-nums dark:text-[#F3F4F6]"
                            />
                            <input
                              type="text"
                              value={editBusDraft.arrivalTime}
                              onChange={(e) =>
                                setEditBusDraft({ ...editBusDraft, arrivalTime: e.target.value })
                              }
                              placeholder="Varış"
                              className="min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs font-mono tabular-nums dark:text-[#F3F4F6]"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateBusSchedule(editBusDraft);
                                  setEditingBusId(null);
                                  setEditBusDraft(null);
                                }}
                                className="min-h-[36px] px-3 rounded-lg bg-[#25865B] text-white text-xs font-semibold cursor-pointer"
                              >
                                Kaydet
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBusId(null);
                                  setEditBusDraft(null);
                                }}
                                className="min-h-[36px] px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-xs cursor-pointer"
                              >
                                İptal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#25865B]/15 text-[#25865B] dark:text-[#4ADE80]">
                                  {bus.lineCode}
                                </span>
                                <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6]">
                                  {bus.direction}
                                </p>
                              </div>
                              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                                {bus.departureLocation}:{' '}
                                <span className="font-mono font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                                  {bus.departureTime}
                                </span>{' '}
                                → {bus.arrivalLocation}:{' '}
                                <span className="font-mono font-bold text-[#25865B] dark:text-[#4ADE80] tabular-nums">
                                  {bus.arrivalTime}
                                </span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBusId(bus.id);
                                  setEditBusDraft(bus);
                                }}
                                className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Düzenle</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteBusSchedule(bus.id)}
                                aria-label="Seferi sil"
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] hover:text-[#C9364B] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              </div>

              {/* Akçatur Dolmuş Durakları Yönetimi */}
              <div className="space-y-4 pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36]">
                <form
                  onSubmit={handleAddDolmusSubmit}
                  className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3"
                >
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Akçatur Dolmuş Durağı & Sorumlusu Ekle
                    </h3>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Kanal Durağı, Tekir Durağı veya yeni durak ekleyip sefer notlarını güncelleyin.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      required
                      value={newDolmusStopName}
                      onChange={(e) => setNewDolmusStopName(e.target.value)}
                      placeholder="Durak Adı (Örn: Kanal Durağı)"
                      className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                    <input
                      type="text"
                      required
                      value={newDolmusDriver}
                      onChange={(e) => setNewDolmusDriver(e.target.value)}
                      placeholder="İsim Soyisim"
                      className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                    <input
                      type="tel"
                      required
                      value={newDolmusPhone}
                      onChange={(e) => setNewDolmusPhone(e.target.value)}
                      placeholder="Telefon Numarası"
                      className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] font-mono tabular-nums"
                    />
                    <input
                      type="text"
                      value={newDolmusNote}
                      onChange={(e) => setNewDolmusNote(e.target.value)}
                      placeholder="Sefer notu"
                      className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    Yeni Dolmuş Durağı Ekle
                  </button>
                </form>

                <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                  {dolmusStops.map((stop) => {
                    const isEditing = editingDolmusId === stop.id && editDolmusDraft;
                    return (
                      <div key={stop.id} className="p-4">
                        {isEditing ? (
                          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                            <input
                              type="text"
                              value={editDolmusDraft.stopName}
                              onChange={(e) =>
                                setEditDolmusDraft({ ...editDolmusDraft, stopName: e.target.value })
                              }
                              className="min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs text-[#202124] dark:text-[#F3F4F6]"
                            />
                            <input
                              type="text"
                              value={editDolmusDraft.driverName}
                              onChange={(e) =>
                                setEditDolmusDraft({ ...editDolmusDraft, driverName: e.target.value })
                              }
                              className="min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs text-[#202124] dark:text-[#F3F4F6]"
                            />
                            <input
                              type="tel"
                              value={editDolmusDraft.phone}
                              onChange={(e) =>
                                setEditDolmusDraft({ ...editDolmusDraft, phone: e.target.value })
                              }
                              className="min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs font-mono text-[#202124] dark:text-[#F3F4F6]"
                            />
                            <input
                              type="text"
                              value={editDolmusDraft.routeNote}
                              onChange={(e) =>
                                setEditDolmusDraft({ ...editDolmusDraft, routeNote: e.target.value })
                              }
                              className="min-h-[38px] rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs text-[#202124] dark:text-[#F3F4F6]"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  const trimmed: DolmusStopRecord = {
                                    ...editDolmusDraft,
                                    stopName: editDolmusDraft.stopName.trim(),
                                    driverName: editDolmusDraft.driverName.trim(),
                                    phone: editDolmusDraft.phone.trim(),
                                    routeNote: editDolmusDraft.routeNote.trim(),
                                  };
                                  if (!trimmed.stopName || !trimmed.phone) return;
                                  const ok = await onUpdateDolmusStop(trimmed);
                                  if (ok !== false) {
                                    setEditingDolmusId(null);
                                    setEditDolmusDraft(null);
                                  }
                                }}
                                className="min-h-[36px] px-3 rounded-lg bg-[#25865B] text-white text-xs font-semibold cursor-pointer"
                              >
                                Kaydet
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDolmusId(null);
                                  setEditDolmusDraft(null);
                                }}
                                className="min-h-[36px] px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-xs text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                              >
                                İptal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {stop.stopName}
                              </p>
                              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                                {stop.driverName} · <span className="font-mono text-[#981F35] dark:text-[#E56B7F]">{stop.phone}</span> · {stop.routeNote}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDolmusId(stop.id);
                                  setEditDolmusDraft(stop);
                                }}
                                className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1 hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Düzenle</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteDolmusStop(stop.id)}
                                aria-label="Durağı sil"
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0] hover:text-[#C9364B] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              </div>
            </div>
          )}

          {/* 7A. ANA SAYFA REKLAM BANNERI YÖNETİMİ (YouTube Altı) */}
          {section === 'promoBanner' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Ana Sayfa Reklam Bannerı Yönetimi
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                      Ana sayfada YouTube bölümünün altında yer alan reklam bannerlarını yayından kaldırabilir, içeriğini düzenleyebilir veya yeni reklam yayınlayabilirsiniz.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#25865B]/10 text-[#25865B] dark:text-[#4ADE80]">
                        <Eye className="w-3 h-3" />
                        {activePromoCount} Yayında
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#ECECEF] dark:bg-[#23262E] text-[#85858B] dark:text-[#A1A5B0]">
                        <EyeOff className="w-3 h-3" />
                        {promoSlides.length - activePromoCount} Yayından Kaldırıldı
                      </span>
                    </div>
                  </div>
                  {editingPromoId ? (
                    <button
                      type="button"
                      onClick={resetPromoForm}
                      className="min-h-[36px] px-3.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#85858B] hover:text-[#202124] dark:hover:text-[#F3F4F6] cursor-pointer"
                    >
                      Düzenlemeyi İptal Et
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        resetPromoForm();
                        promoFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="min-h-[36px] px-3.5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Yeni Reklam Yayınla</span>
                    </button>
                  )}
                </div>

                <form
                  ref={promoFormRef}
                  onSubmit={handlePromoSubmit}
                  className="space-y-3.5 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#981F35] dark:text-[#E56B7F]">
                      {editingPromoId ? 'Reklam İçeriğini Düzenle' : 'Yeni Reklam Yayınla'}
                    </p>
                    {editingPromoId && (
                      <span className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0]">
                        Seçili reklam düzenleniyor
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Üst Etiket / Kategori
                      </label>
                      <input
                        type="text"
                        value={promoKicker}
                        onChange={(e) => setPromoKicker(e.target.value)}
                        placeholder="Örn: Köy Albümü & Kültür"
                        className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Reklam Başlığı
                      </label>
                      <input
                        type="text"
                        required
                        value={promoTitle}
                        onChange={(e) => setPromoTitle(e.target.value)}
                        placeholder="Reklam ana başlığını yazın"
                        className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Reklam İçeriği / Açıklama
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={promoSubtitle}
                      onChange={(e) => setPromoSubtitle(e.target.value)}
                      placeholder="Banner üzerinde görünecek tanıtım veya reklam metnini yazın"
                      className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Buton Yazısı
                      </label>
                      <input
                        type="text"
                        value={promoCtaLabel}
                        onChange={(e) => setPromoCtaLabel(e.target.value)}
                        placeholder="Detayları Gör"
                        className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Tıklayınca Açılacak Sayfa
                      </label>
                      <select
                        value={promoTargetTab}
                        onChange={(e) => setPromoTargetTab(e.target.value as NavTab)}
                        className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      >
                        <option value="announcements">Duyurular</option>
                        <option value="store">Store (Mağaza)</option>
                        <option value="services">Hizmetler</option>
                        <option value="home">Ana Sayfa</option>
                        <option value="profile">Profil</option>
                      </select>
                    </div>
                  </div>

                  {/* Quick Asset Selector + Upload */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0] mr-1">
                        Hazır Görseller:
                      </span>
                      {STORE_IMAGE_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setPromoImage(preset.url)}
                          className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                            promoImage === preset.url
                              ? 'border-[#981F35] bg-[#981F35]/10 text-[#981F35] dark:text-[#E56B7F]'
                              : 'border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-[#85858B] dark:text-[#A1A5B0]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                      {promoImage && (
                        <div className="w-28 h-16 rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] bg-white shrink-0">
                          <SafeImage src={promoImage} alt="Banner önizleme" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <label className="flex-1 min-h-[42px] rounded-xl bg-white dark:bg-[#191B20] border border-dashed border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center gap-2 cursor-pointer px-3">
                        <ImagePlus className="w-4 h-4" />
                        <span>Özel Görsel Yükle / Değiştir</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSponsorImageUpload(e, setPromoImage)}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={promoPublished}
                        onChange={(e) => setPromoPublished(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#981F35]"
                      />
                      <span className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                        Yayında olsun (Ana sayfada hemen göster)
                      </span>
                    </label>

                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      {editingPromoId ? 'İçeriği Kaydet' : 'Yeni Reklam Yayınla'}
                    </button>
                  </div>
                </form>

                {promoSlides.length === 0 ? (
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Henüz eklenmiş reklam bannerı yok. Yukarıdaki formdan yeni reklam yayınlayabilirsiniz.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {promoSlides.map((slide) => {
                      const isPublished = slide.published !== false;
                      return (
                        <div
                          key={slide.id}
                          className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-opacity ${
                            isPublished
                              ? 'border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215]'
                              : 'border-dashed border-[#85858B]/40 bg-[#F7F7F5]/60 dark:bg-[#111215]/60 opacity-85'
                          }`}
                        >
                          <div className="relative h-32 w-full bg-[#1A1B1F]">
                            <SafeImage
                              src={slide.image}
                              alt={slide.title}
                              className={`w-full h-full object-cover ${isPublished ? 'opacity-85' : 'opacity-45 grayscale'}`}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                            <span
                              className={`absolute top-2.5 right-2.5 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                                isPublished
                                  ? 'bg-[#25865B] text-white'
                                  : 'bg-[#1A1B1F]/90 text-white/85 border border-white/20'
                              }`}
                            >
                              {isPublished ? 'Yayında' : 'Yayından Kaldırıldı'}
                            </span>
                            <div className="absolute bottom-2.5 left-3 right-3 text-white">
                              <p className="text-[10px] font-semibold text-[#C4A46B]">{slide.kicker}</p>
                              <p className="font-display text-sm font-bold leading-snug line-clamp-1">{slide.title}</p>
                            </div>
                          </div>

                          <div className="p-3.5 space-y-3">
                            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] line-clamp-2">{slide.subtitle}</p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEditPromo(slide)}
                                className="flex-1 min-h-[38px] px-2.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>İçeriği Düzenle</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onTogglePromoSlidePublish?.(slide.id)}
                                className={`flex-1 min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                                  isPublished
                                    ? 'border-[#C4A46B]/40 bg-[#C4A46B]/10 text-[#8A6D3B] dark:text-[#E8CF9D]'
                                    : 'border-[#25865B]/40 bg-[#25865B]/10 text-[#25865B] dark:text-[#4ADE80]'
                                }`}
                              >
                                {isPublished ? (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    <span>Yayından Kaldır</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Yayına Al</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingPromoId === slide.id) resetPromoForm();
                                  onDeletePromoSlide?.(slide.id);
                                }}
                                aria-label="Reklamı kalıcı olarak sil"
                                className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-[#C9364B] text-xs font-semibold inline-flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7B. SPONSOR REKLAMLARI YÖNETİMİ */}
          {section === 'sponsors' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#981F35]/20 bg-[#981F35]/5 dark:bg-[#981F35]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#202124] dark:text-[#F3F4F6]">
                  Ana sayfadaki YouTube altı reklam bannerlarını düzenlemek veya yayından kaldırmak için{' '}
                  <strong>Ana Sayfa Reklam Bannerı</strong> bölümünü kullanabilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={() => setSection('promoBanner')}
                  className="min-h-[34px] px-3 rounded-xl bg-[#981F35] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Reklam Bannerına Git
                </button>
              </div>

              <form
                onSubmit={handleAddSponsorSubmit}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      {editingSponsorId ? 'Sponsor Reklamını Düzenle' : 'Yeni Sponsor Reklamı Ekle'}
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Sponsor logosu ve arka plan görselini yükleyerek ana sayfada yayınlayın. Üyeler reklama tıkladığında sponsor detay sayfasına yönlenir.
                    </p>
                  </div>
                  {editingSponsorId && (
                    <button
                      type="button"
                      onClick={resetSponsorForm}
                      className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#85858B] cursor-pointer"
                    >
                      İptal Et
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Sponsorun Adı</label>
                    <input
                      type="text"
                      required
                      value={spName}
                      onChange={(e) => setSpName(e.target.value)}
                      placeholder="Örn: Çukurova Tarım Market"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Hizmet Ettiği Sektör</label>
                    <input
                      type="text"
                      required
                      value={spSector}
                      onChange={(e) => setSpSector(e.target.value)}
                      placeholder="Örn: Tarım & Sulama Sistemleri"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Reklam Başlığı</label>
                    <input
                      type="text"
                      required
                      value={spHeadline}
                      onChange={(e) => setSpHeadline(e.target.value)}
                      placeholder="Örn: Dernek Üyelerine Özel %20 İndirim"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Reklam Alanı Etiketi</label>
                    <input
                      type="text"
                      value={spSlotLabel}
                      onChange={(e) => setSpSlotLabel(e.target.value)}
                      placeholder="Ana Sponsor Reklamı"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">İletişim Bilgisi</label>
                    <input
                      type="text"
                      required
                      value={spContact}
                      onChange={(e) => setSpContact(e.target.value)}
                      placeholder="0532 XXX XX XX"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Konumu / Adresi</label>
                    <input
                      type="text"
                      required
                      value={spLocation}
                      onChange={(e) => setSpLocation(e.target.value)}
                      placeholder="Akçatur Mah. / Adana"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>
                </div>

                {/* Logo & Arka Plan Görseli Yükleme */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">Sponsor Logosu</span>
                      {spLogo && (
                        <div className="w-10 h-10 rounded-lg bg-white border border-[#ECECEF] dark:border-[#2A2D36] p-1 overflow-hidden">
                          <SafeImage src={spLogo} alt="Logo önizleme" className="w-full h-full object-contain" />
                        </div>
                      )}
                    </div>
                    <label className="min-h-[40px] w-full rounded-xl bg-white dark:bg-[#191B20] border border-dashed border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center gap-2 cursor-pointer">
                      <ImagePlus className="w-4 h-4" />
                      <span>Logo Görseli Yükle</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSponsorImageUpload(e, setSpLogo)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">Arka Plan Görseli</span>
                      {spBackground && (
                        <div className="w-16 h-10 rounded-lg bg-white border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden">
                          <SafeImage src={spBackground} alt="Arka plan önizleme" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                    <label className="min-h-[40px] w-full rounded-xl bg-white dark:bg-[#191B20] border border-dashed border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center gap-2 cursor-pointer">
                      <ImagePlus className="w-4 h-4" />
                      <span>Arka Plan Görseli Yükle</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSponsorImageUpload(e, setSpBackground)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Sponsor Hakkında Açıklama</label>
                  <textarea
                    rows={3}
                    required
                    value={spDesc}
                    onChange={(e) => setSpDesc(e.target.value)}
                    placeholder="Sponsorun faaliyetleri, hizmet kapsamı ve üyelere özel avantajları..."
                    className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-2xl border border-[#C4A46B]/50 bg-[#C4A46B]/10 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={spIsMainSponsor}
                    onChange={(e) => setSpIsMainSponsor(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#981F35]"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-[#C4A46B] fill-[#C4A46B]" />
                      <span>Ana Sponsor Olarak İşaretle</span>
                    </p>
                    <p className="text-[11px] text-[#5E5E64] dark:text-[#A1A5B0]">
                      İşaretlendiğinde bu sponsor hem üye hem yönetici ekranlarında her zaman en üstte altın rozetle vurgulanır.
                    </p>
                  </div>
                </label>

                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                >
                  {editingSponsorId ? 'Sponsor Reklamını Güncelle' : 'Sponsor Reklamını Yayınla'}
                </button>
              </form>

              {/* Yayındaki Sponsorlar (Ana Sponsor her zaman en üstte) */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortSponsorsMainFirst(adBanners).map((ad) => (
                  <div
                    key={ad.id}
                    className={`bg-white dark:bg-[#191B20] rounded-3xl overflow-hidden flex flex-col justify-between ${
                      ad.isMainSponsor
                        ? 'border-2 border-[#C4A46B]'
                        : 'border border-[#ECECEF] dark:border-[#2A2D36]'
                    }`}
                  >
                    <div className="relative h-32 w-full bg-[#1A1B1F]">
                      <SafeImage
                        src={ad.backgroundImage || HERO_MOUNTAIN_IMAGE}
                        alt={ad.sponsorName}
                        className="w-full h-full object-cover opacity-75"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      {ad.isMainSponsor && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#C4A46B] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#1A1B1F]">
                          <Star className="w-3 h-3 fill-[#1A1B1F]" />
                          <span>ANA SPONSOR</span>
                        </span>
                      )}
                      <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3">
                        {ad.logoImage && (
                          <div className="w-11 h-11 rounded-xl bg-white p-1 shrink-0 overflow-hidden">
                            <SafeImage src={ad.logoImage} alt={ad.sponsorName} className="w-full h-full object-contain" />
                          </div>
                        )}
                        <div className="min-w-0 text-white">
                          <p className="text-[11px] font-semibold text-[#C4A46B] leading-snug">
                            {ad.sector}
                          </p>
                          <p className="font-display text-sm font-bold leading-snug">{ad.sponsorName}</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">{ad.headline}</p>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] line-clamp-2">{ad.description}</p>
                      <div className="pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-between gap-2 text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        <span className="inline-flex items-center gap-1 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0" />
                          <span className="leading-snug">{ad.location}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono shrink-0">
                          <Phone className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                          <span>{ad.contactInfo}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {onUpdateAdBanner && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAdBanner({
                                ...ad,
                                isMainSponsor: !ad.isMainSponsor,
                                slotLabel: !ad.isMainSponsor ? 'Ana Sponsor' : 'Sponsor Reklamı',
                              })
                            }
                            className={`w-full min-h-[36px] rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                              ad.isMainSponsor
                                ? 'border-[#C4A46B] bg-[#C4A46B]/12 text-[#8E6F36] dark:text-[#F3D799]'
                                : 'border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:border-[#C4A46B]'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                ad.isMainSponsor ? 'fill-current text-[#C4A46B]' : 'text-[#C4A46B]'
                              }`}
                            />
                            <span>
                              {ad.isMainSponsor ? 'Ana Sponsor Etiketini Kaldır' : 'Ana Sponsor Yap'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStartEditSponsor(ad)}
                          className="flex-1 min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Düzenle</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingSponsorId === ad.id) resetSponsorForm();
                            onDeleteAdBanner(ad.id);
                          }}
                          className="flex-1 min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/8 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Reklamı Kaldır</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* 8. MÜZİK, SÖZLÜK, GALERİ & HAKKINDA YÖNETİMİ */}
          {section === 'content' && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <SubTabButton
                  active={contentSubTab === 'culture'}
                  onClick={() => setContentSubTab('culture')}
                  label={`Müzik & Kültür (${cultureStories.length})`}
                  icon={<Music className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={contentSubTab === 'dictionary'}
                  onClick={() => setContentSubTab('dictionary')}
                  label={`Sözlük (${lugatEntries.length})`}
                  icon={<BookOpen className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={contentSubTab === 'gallery'}
                  onClick={() => setContentSubTab('gallery')}
                  label={`Köy Galerisi (${galleryPhotos.length})`}
                  icon={<Camera className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={contentSubTab === 'community'}
                  onClick={() => setContentSubTab('community')}
                  label={`Paylaşım & Yorum (${posts.length})`}
                  icon={<MessageCircle className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={contentSubTab === 'phones'}
                  onClick={() => setContentSubTab('phones')}
                  label={`Telefon Rehberi (${importantPhones.length})`}
                  icon={<Phone className="w-3.5 h-3.5" />}
                />
                <SubTabButton
                  active={contentSubTab === 'about'}
                  onClick={() => setContentSubTab('about')}
                  label={`Hakkında (${aboutDraft.sections.length + 1} Bölüm)`}
                  icon={<FileText className="w-3.5 h-3.5" />}
                />
              </div>

              {/* A. MÜZİK & KÜLTÜR */}
              {contentSubTab === 'culture' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleCultureSubmit}
                    className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                          {editingCultureId ? 'Müzik / Kültür Kaydını Düzenle' : 'Yeni Müzik veya Kültür Hikayesi Ekle'}
                        </h2>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                          Mevcut türkü ve hikayeleri güncelleyin veya yeni eser ve sözlü anlatımlar ekleyin.
                        </p>
                      </div>
                      {editingCultureId && (
                        <button
                          type="button"
                          onClick={resetCultureForm}
                          className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          İptal
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Başlık
                        </label>
                        <input
                          type="text"
                          required
                          value={culTitle}
                          onChange={(e) => setCulTitle(e.target.value)}
                          placeholder="Örn: Şıhlı Yaylası Uzun Havası"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                            Tür
                          </label>
                          <select
                            value={culType}
                            onChange={(e) => setCulType(e.target.value as CultureStory['type'])}
                            className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-2.5 text-xs text-[#202124] dark:text-[#F3F4F6]"
                          >
                            <option value="Türkü & Ses">Türkü & Ses</option>
                            <option value="Sözlü Tarih">Sözlü Tarih</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                            Süre
                          </label>
                          <input
                            type="text"
                            value={culDuration}
                            onChange={(e) => setCulDuration(e.target.value)}
                            placeholder="4 dk"
                            className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6]"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Kısa Özet
                      </label>
                      <input
                        type="text"
                        required
                        value={culExcerpt}
                        onChange={(e) => setCulExcerpt(e.target.value)}
                        placeholder="Kart üzerinde görünecek kısa özet..."
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Sözler / Detay Notları (Her satır ayrı paragraf olarak gösterilir)
                      </label>
                      <textarea
                        rows={4}
                        value={culNotesText}
                        onChange={(e) => setCulNotesText(e.target.value)}
                        placeholder="Her satıra bir dörtlük veya tarihçe paragrafı yazabilirsiniz..."
                        className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-y"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={culHasAudio}
                          onChange={(e) => setCulHasAudio(e.target.checked)}
                          className="w-4 h-4 accent-[#981F35]"
                        />
                        <span>Ses Dinleme / Melodi Çalar Aktif</span>
                      </label>
                      <input
                        type="url"
                        value={culAudioUrl}
                        onChange={(e) => setCulAudioUrl(e.target.value)}
                        placeholder="Opsiyonel MP3/Ses URL (boşsa yerleşik bağlama ezgisi çalar)"
                        className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingCultureId ? 'Müzik Kaydını Güncelle' : 'Müzik / Kültür Ekle'}</span>
                      </button>
                      {editingCultureId && (
                        <button
                          type="button"
                          onClick={resetCultureForm}
                          className="min-h-[42px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      )}
                    </div>
                  </form>

                  <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {cultureStories.map((story) => (
                      <div
                        key={story.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                            {story.type} · {story.duration}
                            {(story.hasAudio || story.audioUrl || story.id === 'cul-1') && ' · Sesli'}
                          </p>
                          <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                            {story.title}
                          </p>
                          <p className="text-xs text-[#5E5E64] dark:text-[#A1A5B0] line-clamp-2 mt-0.5">
                            {story.excerpt}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditCulture(story)}
                            className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Düzenle</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCultureStory(story.id)}
                            className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Sil</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {/* B. SÖZLÜK YÖNETİMİ */}
              {contentSubTab === 'dictionary' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleLugatSubmit}
                    className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                          {editingLugatKey ? 'Sözlük Kelimesini Düzenle' : 'Şıhlı Sözlüğüne Yeni Kelime Ekle'}
                        </h2>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                          Yöresel kelime hazinemizdeki mevcut kayıtları güncelleyin veya yeni kelimeler ekleyin.
                        </p>
                      </div>
                      {editingLugatKey && (
                        <button
                          type="button"
                          onClick={resetLugatForm}
                          className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          İptal
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Kelime / Deyim
                        </label>
                        <input
                          type="text"
                          required
                          value={lugWord}
                          onChange={(e) => setLugWord(e.target.value)}
                          placeholder="Örn: Böğelek"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Ekleyen / Kaynak
                        </label>
                        <input
                          type="text"
                          value={lugContributor}
                          onChange={(e) => setLugContributor(e.target.value)}
                          placeholder="Örn: Dernek Kültür Kurulu"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Anlamı
                      </label>
                      <input
                        type="text"
                        required
                        value={lugMeaning}
                        onChange={(e) => setLugMeaning(e.target.value)}
                        placeholder="Kelimenin açıklaması..."
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Örnek Cümle
                      </label>
                      <textarea
                        rows={2}
                        value={lugExample}
                        onChange={(e) => setLugExample(e.target.value)}
                        placeholder="Köy ağzında örnek kullanım..."
                        className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingLugatKey ? 'Kelimeyi Güncelle' : 'Sözlüğe Ekle'}</span>
                      </button>
                      {editingLugatKey && (
                        <button
                          type="button"
                          onClick={resetLugatForm}
                          className="min-h-[42px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      )}
                    </div>
                  </form>

                  <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {lugatEntries.map((entry) => {
                      const entryKey = entry.id || entry.word;
                      const st = entry.approvalStatus || 'approved';
                      return (
                        <div
                          key={entryKey}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-display text-sm font-bold text-[#981F35] dark:text-[#E56B7F]">
                                {entry.word}
                              </p>
                              <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                                · {entry.contributor}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                  st === 'pending'
                                    ? 'bg-[#B45309]/12 text-[#B45309] dark:text-[#FBBF24]'
                                    : st === 'rejected'
                                    ? 'bg-[#C9364B]/12 text-[#C9364B]'
                                    : 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                }`}
                              >
                                {st === 'pending'
                                  ? 'Onay Bekliyor'
                                  : st === 'rejected'
                                  ? 'Reddedildi'
                                  : 'Yayında'}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-[#202124] dark:text-[#F3F4F6] mt-0.5">
                              {entry.meaning}
                            </p>
                            <p className="text-xs italic text-[#5E5E64] dark:text-[#A1A5B0] mt-0.5">
                              “{entry.example}”
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {st !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => onApproveLugatEntry(entryKey)}
                                className="min-h-[36px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Onayla</span>
                              </button>
                            )}
                            {st !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => onRejectLugatEntry(entryKey)}
                                className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#B45309] dark:text-[#FBBF24] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reddet</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStartEditLugat(entry)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Düzenle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLugatEntry(entryKey)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </section>
                </div>
              )}

              {/* C. KÖY GALERİSİ YÖNETİMİ */}
              {contentSubTab === 'gallery' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleGallerySubmit}
                    className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                          {editingGalleryId ? 'Galeri Fotoğrafını Düzenle' : 'Köy Galerisine Yeni Fotoğraf Ekle'}
                        </h2>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                          Mevcut galeri karelerini güncelleyin, albüm kategorisi belirleyin veya yeni fotoğraf yükleyin.
                        </p>
                      </div>
                      {editingGalleryId && (
                        <button
                          type="button"
                          onClick={resetGalleryForm}
                          className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          İptal
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Başlık
                        </label>
                        <input
                          type="text"
                          required
                          value={galTitle}
                          onChange={(e) => setGalTitle(e.target.value)}
                          placeholder="Örn: Şıhlı Yaylası Gün Batımı"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Albüm
                        </label>
                        <select
                          value={galAlbum}
                          onChange={(e) => setGalAlbum(e.target.value as GalleryPhoto['album'])}
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        >
                          <option value="Yayla & Doğa">Yayla & Doğa</option>
                          <option value="Köy Meydanı">Köy Meydanı</option>
                          <option value="Etkinlikler">Etkinlikler</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Fotoğrafçı
                        </label>
                        <input
                          type="text"
                          value={galPhotographer}
                          onChange={(e) => setGalPhotographer(e.target.value)}
                          placeholder="Ad Soyad"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Açıklama
                        </label>
                        <textarea
                          rows={2}
                          value={galCaption}
                          onChange={(e) => setGalCaption(e.target.value)}
                          placeholder="Fotoğraf hikayesi veya çekim notu..."
                          className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                          Fotoğraf Seç / Yükle
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          {[
                            { label: 'Yayla', url: HERO_MOUNTAIN_IMAGE },
                            { label: 'Kültür', url: CULTURE_BANNER_IMAGE },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => setGalImage(preset.url)}
                              className={`w-12 h-10 rounded-xl overflow-hidden border-2 cursor-pointer ${
                                galImage === preset.url
                                  ? 'border-[#981F35]'
                                  : 'border-[#ECECEF] dark:border-[#2A2D36] opacity-75'
                              }`}
                            >
                              <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                            </button>
                          ))}
                          <label className="min-h-[40px] px-3 rounded-xl border border-dashed border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1.5 cursor-pointer">
                            <ImagePlus className="w-4 h-4" />
                            <span>Görsel Yükle</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSponsorImageUpload(e, setGalImage)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingGalleryId ? 'Fotoğrafı Güncelle' : 'Galeriye Ekle'}</span>
                      </button>
                      {editingGalleryId && (
                        <button
                          type="button"
                          onClick={resetGalleryForm}
                          className="min-h-[42px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      )}
                    </div>
                  </form>

                  <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {galleryPhotos.map((photo) => {
                      const st = photo.approvalStatus || 'approved';
                      return (
                        <div
                          key={photo.id}
                          className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="aspect-video bg-[#F7F7F5] dark:bg-[#23262E] relative">
                              <SafeImage src={photo.image} alt={photo.title} className="w-full h-full object-cover" />
                              <span
                                className={`absolute top-2 right-2 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs ${
                                  st === 'pending'
                                    ? 'bg-[#B45309] text-white'
                                    : st === 'rejected'
                                    ? 'bg-[#C9364B] text-white'
                                    : 'bg-[#25865B] text-white'
                                }`}
                              >
                                {st === 'pending'
                                  ? 'Onay Bekliyor'
                                  : st === 'rejected'
                                  ? 'Reddedildi'
                                  : 'Yayında'}
                              </span>
                            </div>
                            <div className="p-4 space-y-1">
                              <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                                {photo.album} · {photo.dateLabel}
                              </p>
                              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {photo.title}
                              </p>
                              <p className="text-xs text-[#5E5E64] dark:text-[#A1A5B0] line-clamp-2">
                                {photo.caption}
                              </p>
                              <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                                Fotoğraf: {photo.photographer}
                              </p>
                            </div>
                          </div>
                          <div className="px-4 pb-4 flex flex-wrap items-center gap-2">
                            {st !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => onApproveGalleryPhoto(photo.id)}
                                className="min-h-[36px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Onayla</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStartEditGallery(photo)}
                              className="flex-1 min-h-[36px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Düzenle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteGalleryPhoto(photo.id)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </section>
                </div>
              )}

              {/* C2. PAYLAŞIM & YORUM MODERASYONU */}
              {contentSubTab === 'community' && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5">
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Üye Paylaşımları & Yorum Moderasyonu
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                      Üyeler tarafından eklenen gönderileri onaylayın, reddedin veya kaldırın; gönderilere yapılan yorumları da buradan silebilirsiniz.
                    </p>
                  </div>

                  {posts.map((post) => {
                    const st = post.approvalStatus || 'approved';
                    return (
                      <div
                        key={post.id}
                        className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                {post.authorName}
                              </span>
                              <span className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                                · {post.authorLocation} · {post.createdAt}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                  st === 'pending'
                                    ? 'bg-[#B45309]/12 text-[#B45309] dark:text-[#FBBF24]'
                                    : st === 'rejected'
                                    ? 'bg-[#C9364B]/12 text-[#C9364B]'
                                    : 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                }`}
                              >
                                {st === 'pending'
                                  ? 'Onay Bekliyor'
                                  : st === 'rejected'
                                  ? 'Reddedildi'
                                  : 'Yayında'}
                              </span>
                            </div>
                            <p className="text-xs text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">
                              {post.content}
                            </p>
                            {post.image && (
                              <div className="mt-2 w-44 aspect-video rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36]">
                                <SafeImage src={post.image} alt={post.authorName} className="w-full h-full object-cover" />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {st !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => onApprovePost(post.id)}
                                className="min-h-[36px] px-3 rounded-xl bg-[#25865B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Onayla</span>
                              </button>
                            )}
                            {st !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => onRejectPost(post.id)}
                                className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#B45309] dark:text-[#FBBF24] text-xs font-semibold cursor-pointer"
                              >
                                Reddet
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeletePost(post.id)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>

                        {post.comments.length > 0 && (
                          <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3 space-y-2">
                            <p className="text-[11px] font-bold text-[#85858B] dark:text-[#A1A5B0]">
                              Yorumlar ({post.comments.length})
                            </p>
                            {post.comments.map((c) => (
                              <div
                                key={c.id}
                                className="flex items-start justify-between gap-2 text-xs border-b last:border-b-0 border-[#ECECEF] dark:border-[#2A2D36] pb-2 last:pb-0"
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                                    {c.authorName}:{' '}
                                  </span>
                                  <span className="text-[#202124]/85 dark:text-[#E5E7EB]">
                                    {c.text}
                                  </span>
                                  <span className="text-[10px] text-[#85858B] ml-1.5">
                                    ({c.timeAgo}{c.edited ? ' · düzenlendi' : ''})
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onDeleteComment(post.id, c.id)}
                                  className="shrink-0 min-h-[28px] px-2.5 rounded-lg bg-[#C9364B]/10 text-[#C9364B] hover:bg-[#C9364B] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Yorumu Sil</span>
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* D. HAKKINDA BÖLÜMÜ (BAŞLIK + AÇIKLAMA) */}
              {contentSubTab === 'about' && (
                <>
                <form
                  onSubmit={handleSaveAboutSubmit}
                  className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Dernek Hakkında Sayfası Yönetimi
                      </h2>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Ana başlık, açıklama ve ek alt bölümleri (Başlık + Açıklama) düzenleyin veya yeni bölümler ekleyin.
                      </p>
                    </div>
                    {aboutSavedFlash && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#25865B] dark:text-[#4ADE80]">
                        <CheckCircle2 className="w-4 h-4" />
                        Kaydedildi
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Ana Başlık
                      </label>
                      <input
                        type="text"
                        required
                        value={aboutDraft.title}
                        onChange={(e) => {
                          aboutDirtyRef.current = true;
                          setAboutDraft((prev) => ({ ...prev, title: e.target.value }));
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Üst Etiket / Kuruluş
                      </label>
                      <input
                        type="text"
                        value={aboutDraft.foundedLabel}
                        onChange={(e) => {
                          aboutDirtyRef.current = true;
                          setAboutDraft((prev) => ({ ...prev, foundedLabel: e.target.value }));
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Ana Açıklama
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={aboutDraft.description}
                      onChange={(e) => {
                        aboutDirtyRef.current = true;
                        setAboutDraft((prev) => ({ ...prev, description: e.target.value }));
                      }}
                      className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-y"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Dernek Adresi
                      </label>
                      <input
                        type="text"
                        value={aboutDraft.address}
                        onChange={(e) => {
                          aboutDirtyRef.current = true;
                          setAboutDraft((prev) => ({ ...prev, address: e.target.value }));
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        İletişim Telefonu
                      </label>
                      <input
                        type="text"
                        value={aboutDraft.phone}
                        onChange={(e) => {
                          aboutDirtyRef.current = true;
                          setAboutDraft((prev) => ({ ...prev, phone: e.target.value }));
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>
                  </div>

                  {/* Alt Bölümler (Başlık + Açıklama) */}
                  <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Hakkında Alt Bölümleri (Başlık & Açıklama)
                    </h3>

                    {aboutDraft.sections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-bold text-[#981F35] dark:text-[#E56B7F]">
                            Bölüm #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              aboutDirtyRef.current = true;
                              setAboutDraft((prev) => ({
                                ...prev,
                                sections: prev.sections.filter((s) => s.id !== sec.id),
                              }));
                            }}
                            className="min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold text-[#C9364B] hover:bg-[#C9364B]/10 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Bölümü Kaldır</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={sec.title}
                          onChange={(e) => {
                            aboutDirtyRef.current = true;
                            setAboutDraft((prev) => ({
                              ...prev,
                              sections: prev.sections.map((s) =>
                                s.id === sec.id ? { ...s, title: e.target.value } : s
                              ),
                            }));
                          }}
                          placeholder="Bölüm başlığı..."
                          className="w-full min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-sm font-semibold text-[#202124] dark:text-[#F3F4F6]"
                        />
                        <textarea
                          rows={2}
                          value={sec.description}
                          onChange={(e) => {
                            aboutDirtyRef.current = true;
                            setAboutDraft((prev) => ({
                              ...prev,
                              sections: prev.sections.map((s) =>
                                s.id === sec.id ? { ...s, description: e.target.value } : s
                              ),
                            }));
                          }}
                          placeholder="Bölüm açıklaması..."
                          className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-y"
                        />
                      </div>
                    ))}

                    <div className="rounded-2xl border border-dashed border-[#981F35]/40 p-4 space-y-2.5">
                      <p className="text-xs font-bold text-[#981F35] dark:text-[#E56B7F]">
                        + Yeni Başlık & Açıklama Bölümü Ekle
                      </p>
                      <input
                        type="text"
                        value={newAboutSecTitle}
                        onChange={(e) => setNewAboutSecTitle(e.target.value)}
                        placeholder="Yeni bölüm başlığı (Örn: Vizyonumuz, Burs Programı...)"
                        className="w-full min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                      />
                      <textarea
                        rows={2}
                        value={newAboutSecDesc}
                        onChange={(e) => setNewAboutSecDesc(e.target.value)}
                        placeholder="Yeni bölüm açıklaması..."
                        className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddAboutSection}
                        className="min-h-[36px] px-3.5 rounded-xl bg-[#202124] dark:bg-[#23262E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Bölümü Listeye Ekle</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    Hakkında Sayfasını Kaydet
                  </button>
                </form>

                {/* Yönetim Kurulu / Dernek Yönetici Bilgileri Yönetimi */}
                <div className="mt-5 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Yönetim Kurulu & Dernek Yönetici Bilgileri
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Hakkında sayfasında görüntülenen dernek başkan ve yönetim kurulu üyelerini ekleyin, güncelleyin veya kaldırın.
                    </p>
                  </div>

                  <form
                    onSubmit={handleBoardMemberSubmit}
                    className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#981F35] dark:text-[#E56B7F]">
                        {editingBoardKey ? 'Yönetici Kaydını Düzenle' : '+ Yeni Dernek Yöneticisi Ekle'}
                      </p>
                      {editingBoardKey && (
                        <button
                          type="button"
                          onClick={resetBoardForm}
                          className="text-xs font-semibold text-[#85858B] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        required
                        value={bmName}
                        onChange={(e) => setBmName(e.target.value)}
                        placeholder="Adı Soyadı (Örn: Mehmet Yılmaz)"
                        className="min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                      />
                      <input
                        type="text"
                        required
                        value={bmTitle}
                        onChange={(e) => setBmTitle(e.target.value)}
                        placeholder="Görevi / Unvanı (Örn: Yönetim Kurulu Başkanı)"
                        className="min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                      />
                      <input
                        type="text"
                        value={bmTerm}
                        onChange={(e) => setBmTerm(e.target.value)}
                        placeholder="Dönem (Örn: 2024 – 2027)"
                        className="min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 rounded-xl bg-[#202124] dark:bg-[#981F35] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{editingBoardKey ? 'Yöneticiyi Güncelle' : 'Yönetim Kuruluna Ekle'}</span>
                    </button>
                  </form>

                  <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36]">
                    {boardMembers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Henüz yönetim kurulu üyesi eklenmedi.
                      </div>
                    ) : (
                      boardMembers.map((bm) => (
                        <div
                          key={bm.id || bm.name}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                              {bm.name}
                            </p>
                            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                              {bm.title} · <span className="font-mono">{bm.term}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditBoardMember(bm)}
                              className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Düzenle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBoardMember(bm.id || bm.name)}
                              className="min-h-[34px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                </>
              )}

              {/* E. TELEFON REHBERİ YÖNETİMİ */}
              {contentSubTab === 'phones' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handlePhoneSubmit}
                    className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                          {editingPhoneKey ? 'Telefon Kaydını Düzenle' : 'Önemli Telefon Rehberine Numara Ekle'}
                        </h2>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                          Üye panelindeki Önemli Köy Telefonları bölümünü buradan güncelleyebilir veya yeni numara ekleyebilirsiniz.
                        </p>
                      </div>
                      {editingPhoneKey && (
                        <button
                          type="button"
                          onClick={resetPhoneForm}
                          className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          İptal
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Birim / Kurum Adı
                        </label>
                        <input
                          type="text"
                          required
                          value={phoneUnit}
                          onChange={(e) => setPhoneUnit(e.target.value)}
                          placeholder="Örn: Dernek Merkezi, Muhtarlık"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          İlgili Kişi / Açıklama
                        </label>
                        <input
                          type="text"
                          value={phoneContact}
                          onChange={(e) => setPhoneContact(e.target.value)}
                          placeholder="Örn: Şıhlı Kültür Konağı"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Telefon Numarası
                        </label>
                        <input
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="0532 000 00 00"
                          className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm font-mono text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingPhoneKey ? 'Numarayı Güncelle' : 'Rehbere Ekle'}</span>
                      </button>
                      {editingPhoneKey && (
                        <button
                          type="button"
                          onClick={resetPhoneForm}
                          className="min-h-[42px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      )}
                    </div>
                  </form>

                  <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {importantPhones.map((row) => {
                      const rowKey = row.id || row.unit;
                      return (
                        <div
                          key={rowKey}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                              {row.unit}
                            </p>
                            <p className="text-xs text-[#5E5E64] dark:text-[#A1A5B0]">
                              {row.contact} ·{' '}
                              <span className="font-mono font-semibold text-[#981F35] dark:text-[#E56B7F]">
                                {row.phone}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditPhone(row)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Düzenle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteImportantPhone(rowKey)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </section>
                </div>
              )}
            </div>
          )}

          {/* 9. SOSYAL MEDYA KONTROLÜ */}
          {section === 'socialMedia' && (
            <div className="space-y-5 max-w-3xl">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const nextSocial: SocialMediaConfig = {
                    instagramUrl: socialDraft.instagramUrl.trim(),
                    twitterUrl: socialDraft.twitterUrl.trim(),
                    facebookUrl: socialDraft.facebookUrl.trim(),
                    whatsappPhone: (socialDraft.whatsappPhone || '').trim(),
                  };
                  const ok = await onUpdateSocialMedia(nextSocial);
                  if (ok !== false) {
                    socialDirtyRef.current = false;
                    lastSocialPropJsonRef.current = JSON.stringify(nextSocial);
                    setSocialDraft(nextSocial);
                    setSocialSavedFlash(true);
                    window.setTimeout(() => setSocialSavedFlash(false), 2500);
                  }
                }}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Sosyal Medya Kontrolü
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                      Ana sayfada ve dernek iletişim bölümlerinde yer alan Instagram, Twitter (X) ve Facebook hesap bağlantılarını buradan ekleyebilir veya kaldırabilirsiniz.
                    </p>
                  </div>
                  {socialSavedFlash && (
                    <span className="text-xs font-semibold text-[#25865B] dark:text-[#4ADE80]">
                      Kaydedildi
                    </span>
                  )}
                </div>

                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                        <InstagramIcon className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                        <span>Instagram Hesap Linki</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          socialDraft.instagramUrl.trim()
                            ? 'text-[#25865B] dark:text-[#4ADE80]'
                            : 'text-[#85858B] dark:text-[#A1A5B0]'
                        }`}
                      >
                        {socialDraft.instagramUrl.trim() ? 'Aktif' : 'Bağlantı Yok'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={socialDraft.instagramUrl}
                        onChange={(e) => {
                          socialDirtyRef.current = true;
                          setSocialDraft((prev) => ({ ...prev, instagramUrl: e.target.value }));
                        }}
                        placeholder="https://instagram.com/sihlidernegi"
                        className="flex-1 min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3.5 text-xs sm:text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                      {socialDraft.instagramUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            socialDirtyRef.current = true;
                            setSocialDraft((prev) => ({ ...prev, instagramUrl: '' }));
                          }}
                          aria-label="Instagram bağlantısını temizle"
                          className="min-h-[42px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                        <TwitterXIcon className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                        <span>Twitter (X) Hesap Linki</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          socialDraft.twitterUrl.trim()
                            ? 'text-[#25865B] dark:text-[#4ADE80]'
                            : 'text-[#85858B] dark:text-[#A1A5B0]'
                        }`}
                      >
                        {socialDraft.twitterUrl.trim() ? 'Aktif' : 'Bağlantı Yok'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={socialDraft.twitterUrl}
                        onChange={(e) => {
                          socialDirtyRef.current = true;
                          setSocialDraft((prev) => ({ ...prev, twitterUrl: e.target.value }));
                        }}
                        placeholder="https://x.com/sihlidernegi"
                        className="flex-1 min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3.5 text-xs sm:text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                      {socialDraft.twitterUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            socialDirtyRef.current = true;
                            setSocialDraft((prev) => ({ ...prev, twitterUrl: '' }));
                          }}
                          aria-label="Twitter bağlantısını temizle"
                          className="min-h-[42px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                        <FacebookIcon className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                        <span>Facebook Hesap Linki</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          socialDraft.facebookUrl.trim()
                            ? 'text-[#25865B] dark:text-[#4ADE80]'
                            : 'text-[#85858B] dark:text-[#A1A5B0]'
                        }`}
                      >
                        {socialDraft.facebookUrl.trim() ? 'Aktif' : 'Bağlantı Yok'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={socialDraft.facebookUrl}
                        onChange={(e) => {
                          socialDirtyRef.current = true;
                          setSocialDraft((prev) => ({ ...prev, facebookUrl: e.target.value }));
                        }}
                        placeholder="https://facebook.com/sihlidernegi"
                        className="flex-1 min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3.5 text-xs sm:text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                      {socialDraft.facebookUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            socialDirtyRef.current = true;
                            setSocialDraft((prev) => ({ ...prev, facebookUrl: '' }));
                          }}
                          aria-label="Facebook bağlantısını temizle"
                          className="min-h-[42px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                        <WhatsAppIcon className="w-4 h-4 text-[#128C7E] dark:text-[#4ADE80]" />
                        <span>Sorunu Bildir · Dernek WhatsApp Numarası</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          (socialDraft.whatsappPhone || '').trim()
                            ? 'text-[#25865B] dark:text-[#4ADE80]'
                            : 'text-[#85858B] dark:text-[#A1A5B0]'
                        }`}
                      >
                        {(socialDraft.whatsappPhone || '').trim() ? 'Aktif' : 'Numara Yok'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                      Üyelerin hem normal uygulama içindeki hem de onay bekleyen ekrandaki &ldquo;Sorunu Bildir&rdquo; butonundan mesaj göndereceği WhatsApp numarası.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="tel"
                        value={socialDraft.whatsappPhone || ''}
                        onChange={(e) => {
                          socialDirtyRef.current = true;
                          setSocialDraft((prev) => ({ ...prev, whatsappPhone: e.target.value }));
                        }}
                        placeholder="0532 555 12 34"
                        className="flex-1 min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3.5 text-xs sm:text-sm font-mono text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      />
                      {socialDraft.whatsappPhone && (
                        <button
                          type="button"
                          onClick={() => {
                            socialDirtyRef.current = true;
                            setSocialDraft((prev) => ({ ...prev, whatsappPhone: '' }));
                          }}
                          aria-label="WhatsApp numarasını temizle"
                          className="min-h-[42px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    Sosyal Medya Hesaplarını Kaydet
                  </button>
                </div>
              </form>

              {/* YouTube Kanal & Video Önizleme Ayarları (Sosyal Medya Kontrolü İçinde) */}
              <form
                onSubmit={handleSaveYouTubeSettings}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                      <Youtube className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                        YouTube Kanal & Video Önizleme Yönetimi
                      </h2>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Ana sayfada gösterilen YouTube kanal bağlantısını ve öne çıkan videoyu buradan düzenleyebilirsiniz.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                        ytPreview.embedUrl
                          ? 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                          : ytDraft.channelUrl.trim()
                          ? 'bg-[#C4A46B]/20 text-[#8F6F36] dark:text-[#FBBF24]'
                          : 'bg-[#F7F7F5] dark:bg-[#111215] text-[#85858B] dark:text-[#A1A5B0]'
                      }`}
                    >
                      {ytPreview.embedUrl
                        ? 'Video Önizleme Aktif'
                        : ytDraft.channelUrl.trim()
                        ? 'Kanal Linki Kayıtlı'
                        : 'Bağlantı Yok'}
                    </span>
                    {ytSavedFlash && (
                      <span className="text-xs font-semibold text-[#25865B] dark:text-[#4ADE80]">
                        Güncellendi
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      YouTube Kanal Linki
                    </label>
                    <input
                      type="text"
                      value={ytDraft.channelUrl}
                      onChange={(e) => {
                        ytDirtyRef.current = true;
                        setYtDraft({ ...ytDraft, channelUrl: e.target.value });
                      }}
                      placeholder="https://www.youtube.com/@kanaliniz"
                      className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Öne Çıkan Video Linki (Watch / Shorts / youtu.be)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={ytDraft.videoUrl}
                        onChange={(e) => {
                          ytDirtyRef.current = true;
                          setYtDraft({ ...ytDraft, videoUrl: e.target.value });
                        }}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="flex-1 min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                      />
                      {ytDraft.videoUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            const prevDraft = ytDraft;
                            const next = { ...ytDraft, videoUrl: '' };
                            setYtDraft(next);
                            const ok = await onUpdateYouTubeConfig(next);
                            if (ok === false) {
                              setYtDraft(prevDraft);
                              return;
                            }
                            ytDirtyRef.current = false;
                            lastYtPropJsonRef.current = JSON.stringify(next);
                            setYtSavedFlash(true);
                            window.setTimeout(() => setYtSavedFlash(false), 2000);
                          }}
                          title="Sadece video linkini kaldır"
                          className="min-h-[40px] px-2.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:bg-[#F7F7F5] dark:hover:bg-[#111215] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Bölüm Başlığı
                    </label>
                    <input
                      type="text"
                      value={ytDraft.title}
                      onChange={(e) => {
                        ytDirtyRef.current = true;
                        setYtDraft({ ...ytDraft, title: e.target.value });
                      }}
                      className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Kısa Açıklama
                    </label>
                    <input
                      type="text"
                      value={ytDraft.description}
                      onChange={(e) => {
                        ytDirtyRef.current = true;
                        setYtDraft({ ...ytDraft, description: e.target.value });
                      }}
                      className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                </div>

                {ytPreview.embedUrl && (
                  <div className="rounded-2xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] bg-[#111215] max-w-md aspect-16/9">
                    <iframe
                      src={ytPreview.embedUrl}
                      title={ytDraft.title || 'YouTube Video Önizleme'}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {(ytDraft.channelUrl || ytDraft.videoUrl) && (
                    <button
                      type="button"
                      onClick={handleClearYouTubeLinks}
                      className="min-h-[40px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-[#981F35] dark:text-[#E56B7F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>YouTube Linklerini Kaldır</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    YouTube Ayarlarını Kaydet
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 10. BİLDİRİM GÖNDER & ZAMANLAYICI */}
          {section === 'notifications' && (
            <div className="space-y-5 max-w-3xl">
              {/* Cihaz Kilit Ekranı & Bildirim İzni Kartı */}
              <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                        Telefon & Kilit Ekranı Bildirim Durumu
                      </h2>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        Bildirim izni açık olan cihazlara uygulama kapalı veya arka plandayken kilit ekranı bildirimi iletilir.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {onToggleNotificationsEnabled && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={notificationsEnabled}
                        onClick={onToggleNotificationsEnabled}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          notificationsEnabled
                            ? 'bg-[#25865B]/12 border-[#25865B]/30 text-[#25865B] dark:text-[#4ADE80]'
                            : 'bg-[#F7F7F5] dark:bg-[#111215] border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0]'
                        }`}
                      >
                        <span>{notificationsEnabled ? 'Bildirimler Açık' : 'Bildirimler Kapalı'}</span>
                        <span
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                            notificationsEnabled ? 'bg-[#25865B]' : 'bg-[#D1D5DB] dark:bg-[#2A2D36]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                              notificationsEnabled ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </span>
                      </button>
                    )}
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                        deviceNotifPerm === 'granted'
                          ? 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                          : deviceNotifPerm === 'denied'
                          ? 'bg-[#C9364B]/12 text-[#C9364B]'
                          : 'bg-[#F7F7F5] dark:bg-[#111215] text-[#85858B] dark:text-[#A1A5B0]'
                      }`}
                    >
                      {deviceNotifPerm === 'granted'
                        ? 'Cihaz İzni Aktif'
                        : deviceNotifPerm === 'denied'
                        ? 'İzin Engelli'
                        : deviceNotifPerm === 'unsupported'
                        ? 'Tarayıcı Kısıtlı'
                        : 'İzin Bekliyor'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!notificationsEnabled && onToggleNotificationsEnabled) {
                        onToggleNotificationsEnabled();
                      }
                      const perm = await requestPhoneNotificationPermission();
                      setDeviceNotifPerm(perm);
                      if (perm === 'granted') {
                        await dispatchPhoneNotification({
                          id: `admin-test-${Date.now()}`,
                          title: 'Şıhlı Yardımlaşma ve Dayanışma Derneği · Kilit Ekranı Testi',
                          body: 'Bildirim sistemi aktif! Anlık ve zamanlanmış bildirimler bu cihaza ulaşacaktır.',
                          targetTab: 'announcements',
                        });
                      }
                    }}
                    className="min-h-[38px] px-4 rounded-xl bg-[#202124] dark:bg-[#981F35] hover:bg-black dark:hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>
                      {deviceNotifPerm === 'granted'
                        ? 'Kilit Ekranına Test Bildirimi Gönder'
                        : 'Bu Cihazda Bildirimleri Aç'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Anlık veya Tarih-Saat Zamanlamalı Bildirim Formu */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!notifTitle.trim() || !notifDetail.trim()) return;
                  onSendOrScheduleNotification({
                    title: notifTitle.trim(),
                    detail: notifDetail.trim(),
                    targetTab: notifTargetTab,
                    mode: notifMode,
                    scheduledDate: notifMode === 'scheduled' ? notifDate : undefined,
                    scheduledTime: notifMode === 'scheduled' ? notifTime : undefined,
                  });
                  setNotifTitle('');
                  setNotifDetail('');
                }}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                    <BellRing className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Üyelere Bildirim Gönder & Zamanla
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Bildirimi hemen yayınlayabilir veya belirlediğiniz tarih ve saatte otomatik gönderilmek üzere zamanlayabilirsiniz.
                    </p>
                  </div>
                </div>

                {/* Gönderim Modu Seçimi: Anlık vs Tarih & Saat */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36]">
                  <button
                    type="button"
                    onClick={() => setNotifMode('immediate')}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      notifMode === 'immediate'
                        ? 'bg-[#981F35] text-white shadow-xs'
                        : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Anlık Gönder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifMode('scheduled')}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      notifMode === 'scheduled'
                        ? 'bg-[#981F35] text-white shadow-xs'
                        : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Tarih & Saat Seç</span>
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Bildirim Başlığı
                    </label>
                    <input
                      type="text"
                      required
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="Örn: Yarın Köy Konağı Mevlid Programı"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Bildirim Mesajı
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={notifDetail}
                      onChange={(e) => setNotifDetail(e.target.value)}
                      placeholder="Kilit ekranında ve bildirim listesinde görünecek mesajı yazın..."
                      className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                        Açılacak Bölüm
                      </label>
                      <select
                        value={notifTargetTab}
                        onChange={(e) => setNotifTargetTab(e.target.value as NavTab)}
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                      >
                        <option value="announcements">Duyurular</option>
                        <option value="home">Ana Sayfa</option>
                        <option value="services">Hizmetler</option>
                        <option value="store">Store</option>
                        <option value="profile">Profil</option>
                      </select>
                    </div>

                    {notifMode === 'scheduled' && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                            Tarih
                          </label>
                          <div className="relative">
                            <Calendar className="w-3.5 h-3.5 text-[#85858B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="date"
                              required
                              value={notifDate}
                              onChange={(e) => setNotifDate(e.target.value)}
                              className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-8 pr-2.5 text-xs font-mono text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                            Saat
                          </label>
                          <div className="relative">
                            <Clock className="w-3.5 h-3.5 text-[#85858B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="time"
                              required
                              value={notifTime}
                              onChange={(e) => setNotifTime(e.target.value)}
                              className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-8 pr-2.5 text-xs font-mono text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {notifMode === 'immediate' ? (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Anlık Bildirimi Gönder</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        <span>Bildirimi Zamanla</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Zamanlanmış & Gönderilen Bildirimler Listesi */}
              <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Bildirim Geçmişi & Zamanlanmış Kuyruk ({scheduledNotifications.length})
                  </h3>
                </div>

                {scheduledNotifications.length === 0 ? (
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] py-2">
                    Henüz anlık veya zamanlanmış yönetici bildirimi bulunmuyor.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {scheduledNotifications.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                              {item.title}
                            </p>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                item.status === 'Gönderildi'
                                  ? 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                  : 'bg-[#C4A46B]/20 text-[#8F6F36] dark:text-[#FBBF24]'
                              }`}
                            >
                              {item.status === 'Bekliyor' ? 'Zamanlandı · Bekliyor' : 'Gönderildi'}
                            </span>
                          </div>
                          <p className="text-xs text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed">
                            {item.detail}
                          </p>
                          <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] font-mono">
                            {item.mode === 'immediate'
                              ? `Anlık gönderim · ${item.createdAt}`
                              : `Planlanan: ${item.scheduledLabel}`}
                            {item.sentAt ? ` · İletildi: ${item.sentAt}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.status === 'Bekliyor' && (
                            <button
                              type="button"
                              onClick={() => onTriggerScheduledNow(item.id)}
                              className="min-h-[34px] px-3 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold cursor-pointer"
                            >
                              Şimdi Gönder
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteScheduledNotification(item.id)}
                            aria-label="Bildirim kaydını sil"
                            className="min-h-[34px] px-2.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#C9364B] hover:bg-[#C9364B]/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 11. BİLDİRİM HAVUZU & GÜNLÜK OTOMATİK BİLDİRİMLER (Üç Nokta Menüsünden Açılır) */}
          {section === 'notificationPool' && (() => {
            const approvedWords = lugatEntries.filter(
              (e) => !e.approvalStatus || e.approvalStatus === 'approved'
            );
            const activeDailyCount = dailyDraft.dailyCount ?? DEFAULT_DAILY_COUNT;
            const activeTimes =
              dailyDraft.slotTimes && dailyDraft.slotTimes.length > 0
                ? dailyDraft.slotTimes
                : DEFAULT_DAILY_SLOT_TIMES;
            const activeMixMode: DailyPoolMixMode = dailyDraft.poolMixMode || 'balanced';
            const todayPreview = buildDailyNotificationsForDay(
              approvedWords,
              getIstanbulDateParts().dayNumber,
              dailyDraft,
              notificationPool
            );
            const hasQuietHourSlot = todayPreview.some((item) =>
              isQuietHourTime(item.slotTime)
            );
            const activePoolItems = notificationPool.filter((i) => i.active !== false);
            const poolSlotsPerDay = todayPreview.filter((s) => s.source === 'pool').length;

            const updateSlotTimeAt = (idx: number, val: string) => {
              dailyDirtyRef.current = true;
              setDailyDraft((prev) => {
                const base = [...(prev.slotTimes || DEFAULT_DAILY_SLOT_TIMES)];
                while (base.length < 8) {
                  base.push(DEFAULT_DAILY_SLOT_TIMES[base.length] || '12:00');
                }
                base[idx] = val;
                return {
                  ...prev,
                  slotTimes: base,
                  slot1Time: base[0] || prev.slot1Time,
                  slot2Time: base[1] || prev.slot2Time,
                  slot3Time: base[2] || prev.slot3Time,
                };
              });
            };

            return (
              <div className="space-y-5 max-w-3xl">
                {/* Günlük Otomatik Bildirimler (5 Vakit) */}
                <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#C4A46B]/18 text-[#8F6F36] dark:text-[#E5C17B] flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                          Günlük Otomatik Bildirimler ({activeDailyCount} Vakit)
                        </h2>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                          Gün içine dengeli yayılmış saatlerde sözlük, mağaza ve bildirim havuzunuzdan otomatik bildirim gönderilir.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={dailyDraft.enabled}
                      onClick={async () => {
                        const prevDaily = dailyDraft;
                        const updated = normalizeDailyNotificationConfig({
                          ...dailyDraft,
                          enabled: !dailyDraft.enabled,
                        });
                        setDailyDraft(updated);
                        const ok = await onUpdateDailyNotificationConfig?.(updated);
                        if (ok === false) {
                          setDailyDraft(prevDaily);
                          return;
                        }
                        dailyDirtyRef.current = false;
                        lastDailyPropJsonRef.current = JSON.stringify(updated);
                      }}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        dailyDraft.enabled
                          ? 'bg-[#25865B]/12 border-[#25865B]/30 text-[#25865B] dark:text-[#4ADE80]'
                          : 'bg-[#F7F7F5] dark:bg-[#111215] border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0]'
                      }`}
                    >
                      <span>{dailyDraft.enabled ? 'Otomatik Gönderim Açık' : 'Duraklatıldı'}</span>
                      <span
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          dailyDraft.enabled ? 'bg-[#25865B]' : 'bg-[#D1D5DB] dark:bg-[#2A2D36]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                            dailyDraft.enabled ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </span>
                    </button>
                  </div>

                  {/* Günlük Sayı & Dağıtım Modu Seçimi */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6]">
                          Günlük Otomatik Bildirim Sayısı
                        </span>
                        <span className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                          {activeDailyCount} mesaj / gün
                        </span>
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {[3, 4, 5, 6, 7, 8].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              dailyDirtyRef.current = true;
                              setDailyDraft((prev) => ({
                                ...prev,
                                dailyCount: cnt,
                              }));
                            }}
                            className={`min-h-[34px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                              activeDailyCount === cnt
                                ? 'bg-[#981F35] text-white'
                                : 'bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#5E5E64] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
                            }`}
                          >
                            {cnt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2">
                      <label
                        htmlFor="pool-mix-mode-select"
                        className="block text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6]"
                      >
                        Havuz & Otomatik Mesaj Dağıtım Modu
                      </label>
                      <select
                        id="pool-mix-mode-select"
                        value={activeMixMode}
                        onChange={(e) => {
                          dailyDirtyRef.current = true;
                          setDailyDraft((prev) => ({
                            ...prev,
                            poolMixMode: e.target.value as DailyPoolMixMode,
                          }));
                        }}
                        className="w-full min-h-[36px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]"
                      >
                        <option value="balanced">
                          Karışık (1 Sözlük + Havuzdan Karışık + 1 Store)
                        </option>
                        <option value="pool_priority">
                          Havuz Ağırlıklı (1 Sözlük + Kalanı Havuzdan)
                        </option>
                        <option value="pool_only">
                          Tamamı Bildirim Havuzundan (Karışık)
                        </option>
                      </select>
                    </div>
                  </div>

                  {hasQuietHourSlot && (
                    <div className="rounded-2xl bg-[#C4A46B]/14 border border-[#C4A46B]/35 px-3.5 py-2.5 flex items-center gap-2 text-[11px] font-medium text-[#7B5A1F] dark:text-[#E5C17B]">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        Seçili saatlerden bazıları gece sessiz saatlerine (21:30 – 08:30) denk geliyor. Üyeleri rahatsız etmemek için gündüz saatlerini tercih etmeniz önerilir.
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {todayPreview.map((slotItem, idx) => {
                      const timeVal =
                        activeTimes[idx] || DEFAULT_DAILY_SLOT_TIMES[idx] || '12:00';
                      const sourceLabel =
                        slotItem.source === 'pool'
                          ? 'Havuz · Karışık'
                          : slotItem.source === 'dictionary'
                          ? 'Yöresel Sözlük'
                          : slotItem.source === 'store'
                          ? 'Dernek Store'
                          : 'Topluluk';
                      return (
                        <div
                          key={slotItem.id}
                          className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#981F35] dark:text-[#E56B7F]">
                                {slotItem.source === 'store' ? (
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                ) : slotItem.source === 'pool' ? (
                                  <Shuffle className="w-3.5 h-3.5" />
                                ) : (
                                  <BookOpen className="w-3.5 h-3.5" />
                                )}
                                <span>{idx + 1}. Bildirim</span>
                              </span>
                              <input
                                type="time"
                                aria-label={`${idx + 1}. bildirim saati`}
                                value={timeVal}
                                onChange={(e) => updateSlotTimeAt(idx, e.target.value)}
                                className="px-2 py-1 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] font-mono text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]"
                              />
                            </div>
                            <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6] pt-1 line-clamp-1">
                              {slotItem.title}
                            </p>
                            <p className="text-[11px] text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed line-clamp-3">
                              {slotItem.detail}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="text-[10px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                              {sourceLabel}
                            </span>
                            {slotItem.source === 'dictionary' && idx === 0 && (
                              <span className="text-[10px] text-[#85858B] dark:text-[#A1A5B0]">
                                {approvedWords.length} kelime
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                      Türkiye saati (TSİ) ile çalışır. Rahatsız etmemesi için varsayılan aralık 2,5 saattir (09:30–19:30).
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          dailyDirtyRef.current = true;
                          setDailyDraft((prev) => ({
                            ...prev,
                            dailyCount: DEFAULT_DAILY_COUNT,
                            slotTimes: [...DEFAULT_DAILY_SLOT_TIMES],
                            slot1Time: DEFAULT_DAILY_SLOT_TIMES[0],
                            slot2Time: DEFAULT_DAILY_SLOT_TIMES[1],
                            slot3Time: DEFAULT_DAILY_SLOT_TIMES[2],
                          }));
                        }}
                        className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6] cursor-pointer"
                      >
                        Dengeli 5 Vakit Önerisi
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const normalized = normalizeDailyNotificationConfig(dailyDraft);
                          const ok = await onUpdateDailyNotificationConfig?.(normalized);
                          if (ok !== false) {
                            setDailyDraft(normalized);
                            dailyDirtyRef.current = false;
                            lastDailyPropJsonRef.current = JSON.stringify(normalized);
                          }
                        }}
                        className="min-h-[38px] px-4 rounded-xl bg-[#202124] dark:bg-[#981F35] hover:bg-black dark:hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                      >
                        Saatleri ve Ayarları Kaydet
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bildirim Havuzu (50-60+ Toplu Yükleme & Karışık Gönderim) */}
                <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                          Bildirim Havuzu ({activePoolItems.length} Aktif / {notificationPool.length} Toplam)
                        </h2>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                          Buraya tek tek veya topluca 50–60+ bildirim yükleyebilirsiniz. Sistem havuzdan karışık seçim yapar ve havuzdaki tüm bildirimler gönderilmeden aynı mesajı tekrar etmez.
                        </p>
                      </div>
                    </div>

                    {activePoolItems.length > 0 && poolSlotsPerDay > 0 && (
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-xl bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80] shrink-0">
                        ~{Math.max(1, Math.ceil(activePoolItems.length / poolSlotsPerDay))} günde 1 tam tur ({poolSlotsPerDay}/gün)
                      </span>
                    )}
                  </div>

                  {/* Ekleme Sekmeleri: Toplu Yükle vs Tek Tek */}
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36]">
                    <button
                      type="button"
                      onClick={() => setPoolInputTab('bulk')}
                      className={`min-h-[38px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        poolInputTab === 'bulk'
                          ? 'bg-[#981F35] text-white shadow-xs'
                          : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Toplu Yükle (50–60+)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPoolInputTab('single')}
                      className={`min-h-[38px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        poolInputTab === 'single'
                          ? 'bg-[#981F35] text-white shadow-xs'
                          : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tek Bildirim Ekle</span>
                    </button>
                  </div>

                  {poolInputTab === 'bulk' ? (
                    <div className="space-y-3 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="pool-bulk-default-title"
                            className="block text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6] mb-1"
                          >
                            Varsayılan Başlık (Sadece metin yazılan satırlar için)
                          </label>
                          <input
                            id="pool-bulk-default-title"
                            type="text"
                            value={poolBulkDefaultTitle}
                            onChange={(e) => setPoolBulkDefaultTitle(e.target.value)}
                            placeholder="Şıhlı Yardımlaşma ve Dayanışma Derneği"
                            className="w-full min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="pool-bulk-target-tab"
                            className="block text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6] mb-1"
                          >
                            Tıklandığında Açılacak Sayfa
                          </label>
                          <select
                            id="pool-bulk-target-tab"
                            value={poolBulkTargetTab}
                            onChange={(e) => setPoolBulkTargetTab(e.target.value as NavTab)}
                            className="w-full min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]"
                          >
                            <option value="home">Ana Sayfa (Topluluk Akışı)</option>
                            <option value="announcements">Duyurular Sayfası</option>
                            <option value="store">Dernek Store (Satış)</option>
                            <option value="services">Hizmetler & Yöresel Sözlük</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="pool-bulk-textarea"
                            className="text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6]"
                          >
                            Toplu Bildirim Listesi (Her satıra 1 bildirim)
                          </label>
                          <label className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer inline-flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" />
                            <span>TXT / CSV Yükle</span>
                            <input
                              type="file"
                              accept=".txt,.csv,text/plain,text/csv"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setPoolBulkText((prev) =>
                                      prev.trim()
                                        ? `${prev.trim()}\n${reader.result}`
                                        : String(reader.result)
                                    );
                                  }
                                };
                                reader.readAsText(file, 'utf-8');
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        <textarea
                          id="pool-bulk-textarea"
                          rows={7}
                          value={poolBulkText}
                          onChange={(e) => setPoolBulkText(e.target.value)}
                          placeholder={`Örnek formatlar (50–60 satırı alt alta yapıştırabilirsiniz):\nBaşlık | Mesaj metni\nHayırlı Cumalar | Köyümüz ve tüm hemşehrilerimiz için hayırlı, bereketli cumalar dileriz.\nŞıhlı Yaylası | Hafta sonu yayla buluşması ve etkinlik takvimi için uygulamayı inceleyin.`}
                          className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] p-3 text-xs leading-relaxed text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                        />
                        <p className="text-[10px] text-[#85858B] dark:text-[#A1A5B0] mt-1">
                          İsterseniz "Başlık | Mesaj" şeklinde, isterseniz Excel&apos;den 2 sütun kopyalayarak veya doğrudan düz cümleler halinde yapıştırabilirsiniz.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-xs font-semibold text-[#5E5E64] dark:text-[#A1A5B0]">
                          Algılanan:{' '}
                          <strong className="text-[#202124] dark:text-[#F3F4F6]">
                            {parsedBulkPreview.length} bildirim
                          </strong>
                        </span>
                        <div className="flex items-center gap-2">
                          {poolBulkText.trim() && (
                            <button
                              type="button"
                              onClick={() => setPoolBulkText('')}
                              className="min-h-[36px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-xs font-semibold text-[#85858B] cursor-pointer"
                            >
                              Temizle
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={parsedBulkPreview.length === 0 || poolSaving}
                            onClick={async () => {
                              if (parsedBulkPreview.length === 0 || !onUpdateNotificationPool) {
                                return;
                              }
                              setPoolSaving(true);
                              const nextPool = [...parsedBulkPreview, ...notificationPool];
                              const ok = await onUpdateNotificationPool(nextPool);
                              setPoolSaving(false);
                              if (ok !== false) {
                                setPoolBulkText('');
                              }
                            }}
                            className="min-h-[38px] px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {poolSaving
                                ? 'Kaydediliyor...'
                                : `Toplu Havuza Ekle (${parsedBulkPreview.length})`}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6] mb-1">
                            Bildirim Başlığı
                          </label>
                          <input
                            type="text"
                            value={poolSingleTitle}
                            onChange={(e) => setPoolSingleTitle(e.target.value)}
                            placeholder="Örn: Köy Kültürümüzü Yaşatıyoruz"
                            className="w-full min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6] mb-1">
                            Tıklandığında Açılacak Sayfa
                          </label>
                          <select
                            value={poolSingleTargetTab}
                            onChange={(e) => setPoolSingleTargetTab(e.target.value as NavTab)}
                            className="w-full min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]"
                          >
                            <option value="home">Ana Sayfa (Topluluk Akışı)</option>
                            <option value="announcements">Duyurular Sayfası</option>
                            <option value="store">Dernek Store (Satış)</option>
                            <option value="services">Hizmetler & Yöresel Sözlük</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Bildirim Mesajı
                        </label>
                        <textarea
                          rows={2}
                          value={poolSingleDetail}
                          onChange={(e) => setPoolSingleDetail(e.target.value)}
                          placeholder="Üyelere gidecek kısa ve samimi bildirim metnini yazın..."
                          className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] p-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={
                            !poolSingleTitle.trim() || !poolSingleDetail.trim() || poolSaving
                          }
                          onClick={async () => {
                            if (
                              !poolSingleTitle.trim() ||
                              !poolSingleDetail.trim() ||
                              !onUpdateNotificationPool
                            ) {
                              return;
                            }
                            setPoolSaving(true);
                            const item: NotificationPoolItem = {
                              id: `pool-${Date.now()}`,
                              title: poolSingleTitle.trim(),
                              detail: poolSingleDetail.trim(),
                              targetTab: poolSingleTargetTab,
                              active: true,
                              createdAt: new Date().toISOString(),
                            };
                            const ok = await onUpdateNotificationPool([item, ...notificationPool]);
                            setPoolSaving(false);
                            if (ok !== false) {
                              setPoolSingleTitle('');
                              setPoolSingleDetail('');
                            }
                          }}
                          className="min-h-[38px] px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Havuza Ekle</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Havuz Listesi */}
                  {notificationPool.length > 0 && (() => {
                    const q = poolSearch.trim().toLowerCase();
                    const filteredPool = notificationPool.filter((item) => {
                      if (poolFilter === 'active' && item.active === false) return false;
                      if (poolFilter === 'paused' && item.active !== false) return false;
                      if (!q) return true;
                      return (
                        item.title.toLowerCase().includes(q) ||
                        item.detail.toLowerCase().includes(q)
                      );
                    });
                    return (
                      <div className="space-y-3 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
                            <div className="relative flex-1 min-w-[160px] max-w-xs">
                              <Search className="w-3.5 h-3.5 text-[#85858B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="search"
                                value={poolSearch}
                                onChange={(e) => setPoolSearch(e.target.value)}
                                placeholder="Havuzda ara..."
                                className="w-full min-h-[34px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-8 pr-3 text-xs text-[#202124] dark:text-[#F3F4F6]"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              {(['all', 'active', 'paused'] as const).map((f) => (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => setPoolFilter(f)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                    poolFilter === f
                                      ? 'bg-[#202124] dark:bg-[#981F35] text-white'
                                      : 'bg-[#F7F7F5] dark:bg-[#111215] text-[#5E5E64] dark:text-[#A1A5B0]'
                                  }`}
                                >
                                  {f === 'all' ? 'Tümü' : f === 'active' ? 'Aktif' : 'Pasif'}
                                </button>
                              ))}
                            </div>
                          </div>

                          {!poolClearConfirm ? (
                            <button
                              type="button"
                              onClick={() => setPoolClearConfirm(true)}
                              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#C9364B] hover:bg-[#C9364B]/10 cursor-pointer"
                            >
                              Havuzu Temizle
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  setPoolClearConfirm(false);
                                  await onUpdateNotificationPool?.([]);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#C9364B] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Evet, Hepsini Sil
                              </button>
                              <button
                                type="button"
                                onClick={() => setPoolClearConfirm(false)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#F7F7F5] dark:bg-[#111215] text-[11px] font-semibold text-[#5E5E64] cursor-pointer"
                              >
                                İptal
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="max-h-[360px] overflow-y-auto pr-1 space-y-2">
                          {filteredPool.map((item, idx) => (
                            <div
                              key={item.id}
                              className={`rounded-2xl border p-3 flex items-start justify-between gap-3 ${
                                item.active !== false
                                  ? 'bg-[#F7F7F5] dark:bg-[#111215] border-[#ECECEF] dark:border-[#2A2D36]'
                                  : 'bg-[#F7F7F5]/50 dark:bg-[#111215]/50 border-[#ECECEF] dark:border-[#2A2D36] opacity-65'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[10px] font-semibold text-[#85858B]">
                                    #{idx + 1}
                                  </span>
                                  <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6] truncate">
                                    {item.title}
                                  </p>
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#5E5E64] dark:text-[#A1A5B0]">
                                    {item.targetTab === 'announcements'
                                      ? 'Duyurular'
                                      : item.targetTab === 'store'
                                      ? 'Store'
                                      : item.targetTab === 'services'
                                      ? 'Hizmetler'
                                      : 'Ana Sayfa'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed">
                                  {item.detail}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = notificationPool.map((p) =>
                                      p.id === item.id ? { ...p, active: p.active === false } : p
                                    );
                                    void onUpdateNotificationPool?.(next);
                                  }}
                                  aria-label={
                                    item.active !== false
                                      ? 'Havuz bildirimini duraklat'
                                      : 'Havuz bildirimini aktifleştir'
                                  }
                                  title={item.active !== false ? 'Duraklat' : 'Aktifleştir'}
                                  className="p-1.5 rounded-lg text-[#5E5E64] hover:bg-white dark:hover:bg-[#191B20] cursor-pointer"
                                >
                                  {item.active !== false ? (
                                    <Eye className="w-3.5 h-3.5 text-[#25865B]" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5 text-[#85858B]" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = notificationPool.filter((p) => p.id !== item.id);
                                    void onUpdateNotificationPool?.(next);
                                  }}
                                  aria-label="Havuz bildirimini sil"
                                  className="p-1.5 rounded-lg text-[#C9364B] hover:bg-[#C9364B]/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                          {filteredPool.length === 0 && (
                            <p className="text-xs text-[#85858B] text-center py-4">
                              Arama kriterine uyan havuz bildirimi bulunamadı.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })()}

          {/* 11. ANKET YÖNETİMİ */}
          {section === 'surveys' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateSurveySubmit}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div>
                  <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Yeni Anket Oluştur
                  </h2>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Üyelerin tek oy kullanabileceği oylamalar oluşturun. İsterseniz yayınlandığı anda tüm üyelere bildirim gönderilir.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Anket Sorusu / Başlığı
                  </label>
                  <input
                    type="text"
                    required
                    value={surveyTitle}
                    onChange={(e) => setSurveyTitle(e.target.value)}
                    placeholder="Örn: Bu yılki Şıhlı Yayla Şenliği hangi ayda düzenlensin?"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Açıklama (İsteğe Bağlı)
                  </label>
                  <textarea
                    rows={2}
                    value={surveyDesc}
                    onChange={(e) => setSurveyDesc(e.target.value)}
                    placeholder="Anket hakkında üyelere kısa bilgilendirme..."
                    className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                      Anket Seçenekleri (En Az 2)
                    </label>
                    <button
                      type="button"
                      onClick={() => setSurveyOptions((prev) => [...prev, ''])}
                      className="min-h-[32px] px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Seçenek Ekle</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {surveyOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#85858B] w-6 text-center">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSurveyOptions((prev) => prev.map((p, i) => (i === idx ? val : p)));
                          }}
                          placeholder={`Seçenek ${idx + 1}`}
                          className="flex-1 min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                        />
                        {surveyOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSurveyOptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Seçeneği sil"
                            className="min-h-[38px] min-w-[38px] rounded-xl border border-[#C9364B]/30 text-[#C9364B] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={surveyNotifyMembers}
                    onChange={(e) => setSurveyNotifyMembers(e.target.checked)}
                    className="w-4 h-4 accent-[#981F35]"
                  />
                  <span>Tüm üyelere anket bildirimi gönder</span>
                </label>

                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Anketi Yayınla</span>
                </button>
              </form>

              <section className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Yayındaki ve Tamamlanan Anketler ({surveys.length})
                </h3>
                {surveys.length === 0 ? (
                  <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Henüz oluşturulmuş bir anket bulunmuyor.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {surveys.map((survey) => {
                      const totalVotes = survey.options.reduce((sum, o) => sum + (o.votes || 0), 0);
                      const isActive = survey.status === 'active';
                      return (
                        <div
                          key={survey.id}
                          className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3 flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                      isActive
                                        ? 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                                        : 'bg-[#85858B]/15 text-[#5E5E64] dark:text-[#A1A5B0]'
                                    }`}
                                  >
                                    {isActive ? 'Oylamaya Açık' : 'Tamamlandı'}
                                  </span>
                                  <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                                    {totalVotes} Toplam Oy
                                  </span>
                                </div>
                                <h4 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                                  {survey.title}
                                </h4>
                                {survey.description && (
                                  <p className="text-xs text-[#5E5E64] dark:text-[#A1A5B0] mt-1">
                                    {survey.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="space-y-2">
                              {survey.options.map((opt) => {
                                const pct =
                                  totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 0;
                                return (
                                  <div
                                    key={opt.id}
                                    className="rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-2.5 space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                                        {opt.text}
                                      </span>
                                      <span className="font-mono text-[11px] font-bold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                                        %{pct} ({opt.votes || 0})
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-[#ECECEF] dark:bg-[#2A2D36] overflow-hidden">
                                      <div
                                        className="h-full bg-[#981F35] rounded-full transition-all duration-300"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36]">
                            <button
                              type="button"
                              onClick={() =>
                                void onToggleSurveyStatus?.(survey.id, isActive ? 'closed' : 'active')
                              }
                              className="flex-1 min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                            >
                              {isActive ? 'Oylamayı Kapat' : 'Oylamayı Yeniden Aç'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteSurvey?.(survey.id)}
                              className="min-h-[38px] px-3.5 rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 12. RESMİ KURUMLAR YÖNETİMİ */}
          {section === 'officials' && (
            <div className="space-y-6">
              <form
                onSubmit={handleOfficialSubmit}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      {editingOfficialId ? 'Resmi Kurum Bilgilerini Düzenle' : 'Yeni Resmi Kurum Ekle'}
                    </h2>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      Üyeler ana ekranda logolu kurum listesini görür; tıkladıklarında burada tanımlanan logo, yetkili kişi, konum ve telefon açılır. Ekleme/düzenleme yalnızca yöneticilere açıktır.
                    </p>
                  </div>
                  {editingOfficialId && (
                    <button
                      type="button"
                      onClick={resetOfficialForm}
                      className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#85858B] cursor-pointer"
                    >
                      İptal Et
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Liste Sırası
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={officialOrder}
                      onChange={(e) => setOfficialOrder(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] font-mono"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Kurum Adı
                    </label>
                    <input
                      type="text"
                      required
                      value={officialName}
                      onChange={(e) => setOfficialName(e.target.value)}
                      placeholder="Örn: Pozantı Belediyesi"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Görevli Kişi Adı Soyadı
                    </label>
                    <input
                      type="text"
                      required
                      value={officialPersonName}
                      onChange={(e) => setOfficialPersonName(e.target.value)}
                      placeholder="Örn: Ali Avan"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Görevi / Pozisyonu
                    </label>
                    <input
                      type="text"
                      required
                      value={officialPersonTitle}
                      onChange={(e) => setOfficialPersonTitle(e.target.value)}
                      placeholder="Örn: Belediye Başkanı"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      İletişim Telefonu
                    </label>
                    <input
                      type="text"
                      required
                      value={officialPhone}
                      onChange={(e) => setOfficialPhone(e.target.value)}
                      placeholder="0322 581 30 07"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Konum / Adres
                    </label>
                    <input
                      type="text"
                      required
                      value={officialLocation}
                      onChange={(e) => setOfficialLocation(e.target.value)}
                      placeholder="Cumhuriyet Mah. Pozantı / Adana"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6]"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Kurum Logosu
                    </span>
                    {officialLogo && (
                      <div className="w-11 h-11 rounded-lg bg-white border border-[#ECECEF] dark:border-[#2A2D36] p-1 overflow-hidden">
                        <SafeImage
                          src={officialLogo}
                          alt="Kurum logosu önizleme"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                  <label className="min-h-[40px] w-full rounded-xl bg-white dark:bg-[#191B20] border border-dashed border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center gap-2 cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>Kurum Logosu Yükle</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleSponsorImageUpload(e, setOfficialLogo)}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Kurum Açıklaması
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={officialDesc}
                    onChange={(e) => setOfficialDesc(e.target.value)}
                    placeholder="Kurumun Şıhlı ve bölge halkına yönelik görev kapsamı..."
                    className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                >
                  {editingOfficialId ? 'Resmi Kurumu Güncelle' : 'Resmi Kurumu Kaydet'}
                </button>
              </form>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortOfficialInstitutions(officialInstitutions).map((inst) => (
                  <div
                    key={inst.id}
                    className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        {inst.logoImage ? (
                          <div className="w-11 h-11 rounded-xl bg-white border border-[#ECECEF] dark:border-[#2A2D36] p-1 shrink-0 overflow-hidden shadow-xs flex items-center justify-center">
                            <SafeImage
                              src={inst.logoImage}
                              alt={`${inst.name} logosu`}
                              className="w-full h-full object-contain"
                              fallbackTitle={inst.name[0]}
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 border border-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                            <Landmark className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                            {inst.name}
                          </p>
                          <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                            {inst.officialName} · {inst.officialTitle}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-[#5E5E64] dark:text-[#A1A5B0] line-clamp-2">
                        {inst.description}
                      </p>
                      <div className="pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36] flex flex-wrap items-center justify-between gap-2 text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        <span className="inline-flex items-center gap-1 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0" />
                          <span>{inst.location}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                          <span>{inst.phone}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartEditOfficial(inst)}
                        className="flex-1 min-h-[38px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Düzenle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingOfficialId === inst.id) resetOfficialForm();
                          void onDeleteOfficialInstitution?.(inst.id);
                        }}
                        className="flex-1 min-h-[38px] rounded-xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/10 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Sil</span>
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string;
  value: number;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-4">
      <p className="text-xs font-medium text-[#85858B] dark:text-[#A1A5B0]">{label}</p>
      <p
        className={`font-display text-2xl font-bold tabular-nums mt-1 ${
          highlight ? 'text-[#981F35] dark:text-[#E56B7F]' : 'text-[#202124] dark:text-[#F3F4F6]'
        }`}
      >
        {value}
      </p>
      <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] mt-0.5 truncate">{sub}</p>
    </div>
  );
}

function MissingItemTile({
  title,
  count,
  detail,
  actionLabel,
  onAction,
}: {
  title: string;
  count: number;
  detail: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">{title}</p>
          <span
            className={`font-mono text-xs font-bold tabular-nums ${
              count > 0 ? 'text-[#981F35] dark:text-[#E56B7F]' : 'text-[#25865B] dark:text-[#4ADE80]'
            }`}
          >
            {count}
          </span>
        </div>
        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-1 leading-relaxed">{detail}</p>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="min-h-[36px] w-full rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] cursor-pointer transition-colors"
      >
        {actionLabel}
      </button>
    </div>
  );
}

function AdminReplyThread({
  replies,
  onSendReply,
}: {
  replies?: FormReplyMessage[];
  onSendReply: (text: string) => void;
}) {
  const [draft, setDraft] = useState('');

  return (
    <div className="pt-2.5 mt-1 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2">
      {replies && replies.length > 0 && (
        <div className="space-y-1.5">
          {replies.map((rep) => {
            const isFromAdmin = rep.senderRole === 'admin';
            return (
              <div
                key={rep.id}
                className={`rounded-xl px-3 py-2 text-xs ${
                  isFromAdmin
                    ? 'bg-[#981F35]/8 dark:bg-[#981F35]/18 border border-[#981F35]/20'
                    : 'bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1 mb-0.5">
                  <span
                    className={`font-semibold text-[11px] ${
                      isFromAdmin
                        ? 'text-[#981F35] dark:text-[#E56B7F]'
                        : 'text-[#202124] dark:text-[#F3F4F6]'
                    }`}
                  >
                    {isFromAdmin ? 'Dernek Yönetimi (Siz)' : `${rep.senderName} (Üye)`}
                  </span>
                  <span className="text-[10px] text-[#85858B] dark:text-[#A1A5B0]">
                    {rep.createdAt}
                  </span>
                </div>
                <p className="text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">
                  {rep.text}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = draft.trim();
          if (!trimmed) return;
          onSendReply(trimmed);
          setDraft('');
        }}
        className="flex items-center gap-1.5"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Üyeye cevap yazın..."
          className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-xs text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
        />
        <button
          type="submit"
          className="min-h-[36px] px-3 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Send className="w-3 h-3" />
          <span>Cevap Gönder</span>
        </button>
      </form>
    </div>
  );
}

function SubTabButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
        active
          ? 'bg-[#981F35] text-white'
          : 'bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E]'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
