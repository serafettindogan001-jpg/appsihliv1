export type NavTab =
  | 'home'
  | 'reservations'
  | 'store'
  | 'announcements'
  | 'services'
  | 'profile'
  | 'dashboard';

export interface YouTubeConfig {
  channelUrl: string;
  videoUrl: string;
  title: string;
  description: string;
}

export interface SocialMediaConfig {
  instagramUrl: string;
  facebookUrl: string;
  twitterUrl: string;
  whatsappPhone?: string;
}

export interface FormReplyMessage {
  id: string;
  senderRole: 'admin' | 'member';
  senderName: string;
  text: string;
  createdAt: string;
}

export type StoreCategoryFilter =
  | 'all'
  | 'Kupa Bardak'
  | 'Tişört'
  | 'Atkı'
  | 'Anahtarlık';

export type ServicePanelTab =
  | 'reservations'
  | 'job-applications'
  | 'contact'
  | 'volunteer'
  | 'aid'
  | 'about'
  | 'prayer'
  | 'transport'
  | 'sponsors'
  | 'gallery'
  | 'dictionary'
  | 'community'
  | 'daily'
  | 'culture'
  | 'officials'
  | 'surveys'
  | 'village-issues';

export type AnnouncementCategory = 'cenaze' | 'dugun' | 'etkinlik' | 'is';

export type ApprovalStatus = 'approved' | 'pending' | 'rejected';

export interface UserSession {
  role: 'member' | 'admin';
  fullName: string;
  firstName?: string;
  lastName?: string;
  phone: string;
  neighborhood: string;
  villageAddress?: string;
  adanaAddress?: string;
  status: 'Aktif' | 'Onaylandı' | 'Onay Bekliyor';
  avatar?: string;
  memberId?: string;
  authKey?: string;
  phoneKey?: string;
  firebaseUid?: string;
}

export interface AnnouncementItem {
  id: string;
  category: AnnouncementCategory;
  title: string;
  summary: string;
  description: string;
  dateLabel: string;
  timeLabel?: string;
  location: string;
  mapQuery?: string;
  contactName?: string;
  contactPhone?: string;
  companyName?: string;
  employmentType?: string;
  salaryRange?: string;
  requirements?: string[];
  burialDate?: string;
  burialTime?: string;
  burialPlace?: string;
  condolenceHouse?: string;
  condolenceLocation?: string;
  condolenceMapQuery?: string;
  capacityType?: 'unlimited' | 'limited';
  capacityLimit?: number;
  eventQuestions?: string[];
  approvalStatus: ApprovalStatus;
  submittedBy?: string;
  image?: string;
  published: boolean;
  createdAt: string;
  createdTimestamp?: number;
  replies?: FormReplyMessage[];
}

export interface EventApplication {
  id: string;
  eventId: string;
  eventTitle: string;
  applicantName: string;
  applicantPhone: string;
  answers: { question: string; answer: string }[];
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

export interface JobApplicationRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  applicantName: string;
  applicantPhone: string;
  note: string;
  status: 'Değerlendiriliyor' | 'Onaylandı' | 'Reddedildi';
  dateLabel: string;
  replies?: FormReplyMessage[];
}

export interface ContactMessageRecord {
  id: string;
  senderName: string;
  senderPhone: string;
  subject: string;
  message: string;
  status: 'Yeni' | 'Yanıtlandı';
  dateLabel: string;
  replies?: FormReplyMessage[];
}

export interface AidRequestRecord {
  id: string;
  applicantName: string;
  applicantPhone: string;
  category: string;
  title: string;
  detail: string;
  status: 'İnceleniyor' | 'Onaylandı' | 'Tamamlandı' | 'Reddedildi';
  dateLabel: string;
  replies?: FormReplyMessage[];
}

export interface VolunteerApplication {
  id: string;
  fullName: string;
  phone: string;
  neighborhood: string;
  skillArea: string;
  note: string;
  status: 'Bekliyor' | 'Onaylandı' | 'Reddedildi';
  dateLabel: string;
  replies?: FormReplyMessage[];
}

export interface CommunityComment {
  id: string;
  authorName: string;
  text: string;
  timeAgo: string;
  isOwn?: boolean;
  edited?: boolean;
}

export interface CommunityPost {
  id: string;
  authorName: string;
  authorLocation: string;
  authorAvatar?: string;
  isOwn?: boolean;
  content: string;
  image?: string;
  createdAt: string;
  likes: number;
  likedByMe: boolean;
  comments: CommunityComment[];
  approvalStatus?: ApprovalStatus;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  album: 'Yayla & Doğa' | 'Köy Meydanı' | 'Etkinlikler';
  photographer: string;
  dateLabel: string;
  image: string;
  caption: string;
  approvalStatus?: ApprovalStatus;
}

export interface StoreProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image?: string;
  accentTone: string;
  inStock: boolean;
  sizes?: string[];
}

export interface CartItem {
  product: StoreProduct;
  quantity: number;
  selectedSize?: string;
}

export type PaymentMethod = 'Havale / EFT' | 'Elden Nakit Ödeme';

export type OrderStatus =
  | 'Havale/EFT Onayı Bekliyor'
  | 'Onaylandı & Hazırlanıyor'
  | 'Teslimata İletildi'
  | 'Teslim Edildi'
  | 'İptal Edildi';

export interface OrderRecord {
  id: string;
  customerName: string;
  customerPhone?: string;
  itemsSummary: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentVerified: boolean;
  transferReference?: string;
  deliveryLocation: string;
  status: OrderStatus;
  date: string;
}

export interface MemberRecord {
  id: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  phone: string;
  password?: string;
  passwordHash?: string;
  authKey?: string;
  phoneKey?: string;
  readAnnouncementIds?: string[];
  neighborhood: string;
  villageAddress?: string;
  adanaAddress?: string;
  role: 'Üye' | 'Yönetici';
  status: 'Aktif' | 'Onaylandı' | 'Onay Bekliyor';
  joinedDate: string;
  avatar?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  read: boolean;
  targetTab: NavTab;
  targetServiceTab?: ServicePanelTab;
  recipientMemberId?: string;
  recipientPhone?: string;
  isBroadcast?: boolean;
}

export type DailyPoolMixMode = 'balanced' | 'pool_priority' | 'pool_only';

export interface NotificationPoolItem {
  id: string;
  title: string;
  detail: string;
  targetTab: NavTab;
  targetServiceTab?: ServicePanelTab;
  active: boolean;
  createdAt: string;
}

export interface DailyNotificationConfig {
  enabled: boolean;
  startDayNumber: number;
  slot1Time: string;
  slot2Time: string;
  slot3Time: string;
  dailyCount?: number;
  slotTimes?: string[];
  poolMixMode?: DailyPoolMixMode;
}

export interface ScheduledNotificationRecord {
  id: string;
  title: string;
  detail: string;
  targetTab: NavTab;
  mode: 'immediate' | 'scheduled';
  scheduledForIso: string;
  scheduledLabel: string;
  status: 'Bekliyor' | 'Gönderildi';
  createdAt: string;
  sentAt?: string;
}

export interface PromoSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetTab: NavTab;
  image?: string;
  published?: boolean;
}

export interface AdBannerItem {
  id: string;
  sponsorName: string;
  sector: string;
  logoImage?: string;
  backgroundImage?: string;
  headline: string;
  description: string;
  contactInfo: string;
  location: string;
  mapQuery?: string;
  ctaLabel: string;
  slotLabel: string;
  tone: 'dark' | 'champagne' | 'light';
  isMainSponsor?: boolean;
}

export interface PrayerTimeRow {
  name: string;
  time: string;
  isNext?: boolean;
}

export interface PrayerLocationState {
  province: string;
  district: string;
  updatedAt: string;
}

export interface BusScheduleRow {
  id: string;
  lineCode: string;
  direction: 'Adana → Pozantı' | 'Pozantı → Adana' | string;
  departureLocation: string;
  departureTime: string;
  arrivalLocation: string;
  arrivalTime: string;
}

export interface DolmusStopRecord {
  id: string;
  stopName: string;
  driverName: string;
  phone: string;
  routeNote: string;
}

export interface LugatEntry {
  id?: string;
  word: string;
  meaning: string;
  example: string;
  contributor?: string;
  approvalStatus?: ApprovalStatus;
}

export interface BoardMember {
  id?: string;
  name: string;
  title: string;
  term: string;
}

export interface BankTransferConfig {
  bankName: string;
  accountHolder: string;
  iban: string;
  branch?: string;
  note?: string;
}

export interface ReportRecord {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  postId?: string;
  targetAuthor: string;
  targetContent: string;
  reason: string;
  reportedBy: string;
  createdAt: string;
  status: 'İnceleniyor' | 'Çözüldü';
}

export interface ImportantPhone {
  id?: string;
  unit: string;
  contact: string;
  phone: string;
}

export interface CultureStory {
  id: string;
  title: string;
  type: string;
  duration: string;
  excerpt: string;
  notes: string[];
  hasAudio?: boolean;
  audioUrl?: string;
}

export interface AboutSectionBlock {
  id: string;
  title: string;
  description: string;
}

export interface AboutConfig {
  foundedLabel: string;
  title: string;
  description: string;
  address: string;
  phone: string;
  sections: AboutSectionBlock[];
}

export interface OfficialInstitutionRecord {
  id: string;
  name: string;
  logoImage?: string;
  description: string;
  officialName: string;
  officialTitle: string;
  location: string;
  mapQuery?: string;
  phone: string;
  order?: number;
}

export interface SurveyOption {
  id: string;
  text: string;
  votes: number;
}

export interface SurveyPollRecord {
  id: string;
  title: string;
  description?: string;
  options: SurveyOption[];
  voterKeys?: string[];
  voterChoices?: Record<string, string>;
  status: 'active' | 'closed';
  createdAt: string;
  createdTimestamp?: number;
  isPublic?: boolean;
}

export interface VillageIssueRecord {
  id: string;
  title: string;
  category: string;
  location: string;
  description: string;
  reporterName: string;
  reporterPhone: string;
  image?: string;
  status: 'İnceleniyor' | 'Resmi Birime İletildi' | 'Çözüldü';
  forwardedUnit?: string;
  forwardedNote?: string;
  forwardedAt?: string;
  dateLabel: string;
  replies?: FormReplyMessage[];
  ownerAuthKey?: string;
}
