import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Bus,
  CalendarHeart,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  Flag,
  HandHeart,
  Heart,
  ImagePlus,
  Landmark,
  LifeBuoy,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Music,
  Pause,
  Phone,
  Play,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import type {
  AboutConfig,
  AdBannerItem,
  AidRequestRecord,
  AnnouncementItem,
  BoardMember,
  BusScheduleRow,
  CommunityPost,
  ContactMessageRecord,
  CultureStory,
  DailyNotificationConfig,
  DolmusStopRecord,
  GalleryPhoto,
  ImportantPhone,
  JobApplicationRecord,
  LugatEntry,
  OfficialInstitutionRecord,
  PrayerLocationState,
  ServicePanelTab,
  SocialMediaConfig,
  SurveyPollRecord,
  VillageIssueRecord,
  VolunteerApplication,
  FormReplyMessage,
} from '../../types/sihli';
import { WeddingCalendar } from '../ui/WeddingCalendar';
import {
  ABB_405_OFFICIAL_URL,
  CULTURE_BANNER_IMAGE,
  HERO_MOUNTAIN_IMAGE,
  INITIAL_VOLUNTEER_AREAS,
  MEMBER_AVATAR_IMAGE,
  SIHLI_LOGO_IMAGE,
} from '../../data/sihliData';
import {
  getNextPrayerMeta,
  getPrayerTimesForLocation,
  TURKEY_PROVINCES,
} from '../../data/turkeyLocations';
import {
  sortAnnouncementsNewestFirst,
  sortOfficialInstitutions,
  sortSponsorsMainFirst,
} from '../../utils/text';
import { getIstanbulDateParts, getSequentialWordForDay } from '../../utils/dailyNotifications';
import {
  FacebookIcon,
  InstagramIcon,
  JobListingIcon,
  SafeImage,
  SihliCrestLogo,
  TwitterXIcon,
} from '../ui/BrandMark';
import { ReservationsView } from './ReservationsView';

function ServiceReplyThread({
  replies,
  onSendReply,
  placeholder,
}: {
  replies?: FormReplyMessage[];
  onSendReply: (text: string) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');

  return (
    <div className="mt-2.5 pt-2.5 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2">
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
                    {isFromAdmin ? 'Dernek Yönetimi' : rep.senderName}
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
          placeholder={placeholder}
          className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-xs text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
        />
        <button
          type="submit"
          className="min-h-[36px] px-3 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Send className="w-3 h-3" />
          <span>Gönder</span>
        </button>
      </form>
    </div>
  );
}

interface ServicesViewProps {
  activeTab: ServicePanelTab;
  viewMode: 'menu' | 'detail';
  onChangeViewMode: (mode: 'menu' | 'detail') => void;
  onChangeTab: (tab: ServicePanelTab) => void;
  onBackHome: () => void;
  memberName: string;
  memberPhone: string;
  isAdmin?: boolean;
  announcements: AnnouncementItem[];
  jobApplications: JobApplicationRecord[];
  contactMessages: ContactMessageRecord[];
  volunteers: VolunteerApplication[];
  volunteerAreas?: string[];
  aidRequests: AidRequestRecord[];
  posts: CommunityPost[];
  blockedUsers: string[];
  galleryPhotos: GalleryPhoto[];
  lugatEntries: LugatEntry[];
  cultureStories: CultureStory[];
  aboutConfig: AboutConfig;
  boardMembers: BoardMember[];
  importantPhones: ImportantPhone[];
  prayerLocation: PrayerLocationState;
  onUpdatePrayerLocation: (province: string, district: string) => void;
  busSchedules: BusScheduleRow[];
  dolmusStops: DolmusStopRecord[];
  adBanners: AdBannerItem[];
  socialMedia: SocialMediaConfig;
  onSelectAnnouncement: (item: AnnouncementItem) => void;
  onSelectSponsor: (sponsor: AdBannerItem) => void;
  onAddAdBanner: (ad: Omit<AdBannerItem, 'id'>) => void;
  onSubmitJobApplication: (payload: {
    jobId: string;
    jobTitle: string;
    companyName: string;
    applicantPhone: string;
    note: string;
  }) => void;
  onSubmitContactMessage: (payload: {
    senderName: string;
    senderPhone: string;
    subject: string;
    message: string;
  }) => void;
  onSubmitVolunteer: (payload: { skillArea: string; note: string }) => void;
  onSubmitAidRequest: (payload: {
    category: string;
    title: string;
    detail: string;
    applicantPhone: string;
  }) => void;
  onReplyJobApplication: (appId: string, text: string) => void;
  onReplyContactMessage: (msgId: string, text: string) => void;
  onReplyVolunteer: (volId: string, text: string) => void;
  onReplyAidRequest: (reqId: string, text: string) => void;
  onReplyAnnouncement: (annId: string, text: string) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onEditComment: (postId: string, commentId: string, newText: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onDeletePost: (postId: string) => void;
  onBlockUser: (authorName: string) => void;
  onReportContent: (payload: {
    targetType: 'post' | 'comment';
    targetId: string;
    postId?: string;
    targetAuthor: string;
    targetContent: string;
    reason: string;
  }) => void;
  onAddGalleryPhoto: (photo: Omit<GalleryPhoto, 'id' | 'dateLabel'>) => void;
  onAddLugatEntry: (entry: LugatEntry) => void;
  onOpenPhotoShare: () => void;
  onOpenWeddingCreate: (preselectedDate?: string) => void;
  onOpenJobCreate: () => void;
  onOpenSubmission: (mode: 'wedding' | 'job' | 'volunteer', preselectedDate?: string) => void;
  onNavigateToAnnouncements: () => void;
  onNotify: (msg: string) => void;
  dailyNotificationConfig?: DailyNotificationConfig;
  officialInstitutions?: OfficialInstitutionRecord[];
  surveys?: SurveyPollRecord[];
  villageIssues?: VillageIssueRecord[];
  memberAuthKey?: string;
  onVoteSurvey?: (surveyId: string, optionId: string) => void;
  onSubmitVillageIssue?: (payload: {
    category: string;
    title: string;
    location: string;
    description: string;
    image?: string;
  }) => void;
  onReplyVillageIssue?: (issueId: string, text: string) => void;
}

const PRIMARY_MENU_ITEMS: { id: ServicePanelTab; label: string; icon: React.ReactNode }[] = [
  { id: 'reservations', label: 'Rezervasyon & Rezerve', icon: <CalendarHeart className="w-[18px] h-[18px]" /> },
  { id: 'village-issues', label: 'Köyün Sorunlarını İlet', icon: <AlertTriangle className="w-[18px] h-[18px]" /> },
  { id: 'surveys', label: 'Anketler & Oylama', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
  { id: 'job-applications', label: 'İlan Başvuruları', icon: <JobListingIcon className="w-[18px] h-[18px]" /> },
  { id: 'contact', label: 'İletişim Formu', icon: <Mail className="w-[18px] h-[18px]" /> },
  { id: 'volunteer', label: 'Gönüllülük Başvurusu', icon: <HandHeart className="w-[18px] h-[18px]" /> },
  { id: 'aid', label: 'Yardım Talepleri', icon: <LifeBuoy className="w-[18px] h-[18px]" /> },
];

const SECONDARY_MENU_ITEMS: { id: ServicePanelTab; label: string; icon: React.ReactNode }[] = [
  { id: 'sponsors', label: 'Sponsor Detayları', icon: <Megaphone className="w-[18px] h-[18px]" /> },
  { id: 'about', label: 'Hakkında', icon: <Users className="w-[18px] h-[18px]" /> },
  { id: 'prayer', label: 'Namaz Vakitleri', icon: <Clock className="w-[18px] h-[18px]" /> },
  { id: 'transport', label: 'Ulaşım (405 & Dolmuş)', icon: <Bus className="w-[18px] h-[18px]" /> },
  { id: 'gallery', label: 'Köy Galerisi', icon: <Camera className="w-[18px] h-[18px]" /> },
  { id: 'dictionary', label: 'Sözlük', icon: <BookOpen className="w-[18px] h-[18px]" /> },
  { id: 'officials', label: 'Resmi Kurumlar', icon: <Landmark className="w-[18px] h-[18px]" /> },
  { id: 'community', label: 'Topluluk', icon: <MessageCircle className="w-[18px] h-[18px]" /> },
  { id: 'daily', label: 'Telefon & Takvim', icon: <Phone className="w-[18px] h-[18px]" /> },
  { id: 'culture', label: 'Müzik & Kültür', icon: <Music className="w-[18px] h-[18px]" /> },
];

const ALL_MENU_ITEMS = [...PRIMARY_MENU_ITEMS, ...SECONDARY_MENU_ITEMS];

export function ServicesView({
  activeTab,
  viewMode,
  onChangeViewMode,
  onChangeTab,
  onBackHome,
  memberName,
  memberPhone,
  isAdmin = false,
  announcements,
  jobApplications,
  contactMessages,
  volunteers,
  volunteerAreas = INITIAL_VOLUNTEER_AREAS,
  aidRequests,
  posts,
  blockedUsers,
  galleryPhotos,
  lugatEntries,
  cultureStories,
  aboutConfig,
  boardMembers,
  importantPhones,
  prayerLocation,
  onUpdatePrayerLocation,
  busSchedules,
  dolmusStops,
  adBanners,
  socialMedia,
  onSelectAnnouncement,
  onSelectSponsor,
  onAddAdBanner,
  onSubmitJobApplication,
  onSubmitContactMessage,
  onSubmitVolunteer,
  onSubmitAidRequest,
  onReplyJobApplication,
  onReplyContactMessage,
  onReplyVolunteer,
  onReplyAidRequest,
  onReplyAnnouncement,
  onToggleLike,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onDeletePost,
  onBlockUser,
  onReportContent,
  onAddGalleryPhoto,
  onAddLugatEntry,
  onOpenPhotoShare,
  onOpenWeddingCreate,
  onOpenJobCreate,
  onOpenSubmission,
  onNavigateToAnnouncements,
  dailyNotificationConfig,
  officialInstitutions = [],
  surveys = [],
  villageIssues = [],
  memberAuthKey,
  onVoteSurvey,
  onSubmitVillageIssue,
  onReplyVillageIssue,
}: ServicesViewProps) {
  const [albumFilter, setAlbumFilter] = useState<'Tümü' | GalleryPhoto['album']>('Tümü');
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoAlbum, setPhotoAlbum] = useState<GalleryPhoto['album']>('Yayla & Doğa');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>(HERO_MOUNTAIN_IMAGE);

  // Resmi Kurumlar 2-step state (clean list -> detail view)
  const [selectedOfficialId, setSelectedOfficialId] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab !== 'officials' || viewMode === 'menu') {
      setSelectedOfficialId(null);
    }
  }, [activeTab, viewMode]);

  // Köyün Sorunlarını İlet form state
  const [issueCategory, setIssueCategory] = useState('Yol & Altyapı');
  const [issueTitle, setIssueTitle] = useState('');
  const [issueLocation, setIssueLocation] = useState('Şıhlı Merkez');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueImage, setIssueImage] = useState('');

  // Job application form state
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [jobAppPhone, setJobAppPhone] = useState(memberPhone);
  const [jobAppNote, setJobAppNote] = useState('');

  // Contact form state
  const [contactSubject, setContactSubject] = useState('Dernek Üyeliği & Genel Bilgi');
  const [contactPhone, setContactPhone] = useState(memberPhone);
  const [contactMessage, setContactMessage] = useState('');

  // Volunteer form state
  const [volSkillArea, setVolSkillArea] = useState(volunteerAreas[0] || '');
  const [volDetailNote, setVolDetailNote] = useState('');

  useEffect(() => {
    if (volunteerAreas.length > 0 && !volunteerAreas.includes(volSkillArea)) {
      setVolSkillArea(volunteerAreas[0]);
    }
  }, [volunteerAreas, volSkillArea]);

  // Aid request form state
  const [aidCategory, setAidCategory] = useState('Eğitim & Öğrenci Bursu');
  const [aidTitle, setAidTitle] = useState('');
  const [aidPhone, setAidPhone] = useState(memberPhone);
  const [aidDetail, setAidDetail] = useState('');

  // Sponsor form inside Hizmetler
  const [showAddSponsor, setShowAddSponsor] = useState(false);
  const [spName, setSpName] = useState('');
  const [spSector, setSpSector] = useState('');
  const [spHeadline, setSpHeadline] = useState('');
  const [spDesc, setSpDesc] = useState('');
  const [spContact, setSpContact] = useState('');
  const [spLocation, setSpLocation] = useState('');
  const [spLogo, setSpLogo] = useState<string>(SIHLI_LOGO_IMAGE);
  const [spBackground, setSpBackground] = useState(CULTURE_BANNER_IMAGE);
  const [spIsMainSponsor, setSpIsMainSponsor] = useState(false);

  const [wordQuery, setWordQuery] = useState('');
  const [showAddWord, setShowAddWord] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExample, setNewExample] = useState('');

  const [selectedProvince, setSelectedProvince] = useState(prayerLocation.province);
  const [selectedDistrict, setSelectedDistrict] = useState(prayerLocation.district);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setSelectedProvince(prayerLocation.province);
    setSelectedDistrict(prayerLocation.district);
  }, [prayerLocation.province, prayerLocation.district]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openCommentMenuId, setOpenCommentMenuId] = useState<string | null>(null);
  const [openPostMenuId, setOpenPostMenuId] = useState<string | null>(null);
  const [reportingTarget, setReportingTarget] = useState<{
    targetType: 'post' | 'comment';
    targetId: string;
    postId?: string;
    targetAuthor: string;
    targetContent: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('Uygunsuz İçerik');
  const [editingComment, setEditingComment] = useState<{
    postId: string;
    commentId: string;
    text: string;
  } | null>(null);
  const [volunteerSent, setVolunteerSent] = useState(false);
  const [playingStoryId, setPlayingStoryId] = useState<string | null>(null);
  const audioTimerRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  const weddings = sortAnnouncementsNewestFirst(
    announcements.filter(
      (a) => a.category === 'dugun' && a.published && a.approvalStatus === 'approved'
    )
  );
  const openJobs = sortAnnouncementsNewestFirst(
    announcements.filter(
      (a) => a.category === 'is' && a.published && a.approvalStatus === 'approved'
    )
  );
  const activeMenuItem = ALL_MENU_ITEMS.find((m) => m.id === activeTab) || PRIMARY_MENU_ITEMS[0];

  const memberDigits = memberPhone.replace(/\D/g, '');
  const memberLower = memberName.trim().toLowerCase();
  const isOwnRecord = (name?: string, phone?: string) => {
    const recDigits = (phone || '').replace(/\D/g, '');
    if (memberDigits && recDigits && recDigits === memberDigits) return true;
    if (name && name.trim().toLowerCase() === memberLower) return true;
    return false;
  };

  const visibleJobApplications = useMemo(
    () =>
      isAdmin
        ? jobApplications
        : jobApplications.filter((a) => isOwnRecord(a.applicantName, a.applicantPhone)),
    [isAdmin, jobApplications, memberDigits, memberLower]
  );

  const visibleContactMessages = useMemo(
    () =>
      isAdmin
        ? contactMessages
        : contactMessages.filter((m) => isOwnRecord(m.senderName, m.senderPhone)),
    [isAdmin, contactMessages, memberDigits, memberLower]
  );

  const visibleVolunteers = useMemo(
    () =>
      isAdmin
        ? volunteers
        : volunteers.filter((v) => isOwnRecord(v.fullName, v.phone)),
    [isAdmin, volunteers, memberDigits, memberLower]
  );

  const visibleAidRequests = useMemo(
    () =>
      isAdmin
        ? aidRequests
        : aidRequests.filter((r) => isOwnRecord(r.applicantName, r.applicantPhone)),
    [isAdmin, aidRequests, memberDigits, memberLower]
  );

  const visibleVillageIssues = useMemo(
    () =>
      isAdmin
        ? villageIssues
        : villageIssues.filter((v) => isOwnRecord(v.reporterName, v.reporterPhone)),
    [isAdmin, villageIssues, memberDigits, memberLower]
  );

  const sortedSponsors = useMemo(() => sortSponsorsMainFirst(adBanners), [adBanners]);
  const sortedOfficials = useMemo(
    () => sortOfficialInstitutions(officialInstitutions),
    [officialInstitutions]
  );
  const selectedOfficial = useMemo(
    () => sortedOfficials.find((o) => o.id === selectedOfficialId) || null,
    [sortedOfficials, selectedOfficialId]
  );

  const activeSurveysCount = useMemo(
    () => surveys.filter((s) => s.status === 'active').length,
    [surveys]
  );
  const voterKey = memberAuthKey || memberDigits || memberLower;

  const socialLinks = [
    {
      id: 'instagram',
      label: 'Instagram',
      url: socialMedia.instagramUrl?.trim() || '',
      icon: <InstagramIcon className="w-4 h-4" />,
    },
    {
      id: 'twitter',
      label: 'Twitter (X)',
      url: socialMedia.twitterUrl?.trim() || '',
      icon: <TwitterXIcon className="w-4 h-4" />,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      url: socialMedia.facebookUrl?.trim() || '',
      icon: <FacebookIcon className="w-4 h-4" />,
    },
  ].filter((s) => Boolean(s.url));

  const currentProvinceObj = useMemo(
    () => TURKEY_PROVINCES.find((p) => p.name === selectedProvince) || TURKEY_PROVINCES[0],
    [selectedProvince]
  );

  const prayerTimes = useMemo(
    () => getPrayerTimesForLocation(selectedProvince, selectedDistrict, now),
    [selectedProvince, selectedDistrict, now]
  );
  const nextPrayerMeta = useMemo(() => getNextPrayerMeta(prayerTimes, now), [prayerTimes, now]);
  const hasUnsavedPrayerLocation =
    selectedProvince !== prayerLocation.province || selectedDistrict !== prayerLocation.district;

  const approvedGalleryPhotos = useMemo(
    () => galleryPhotos.filter((p) => !p.approvalStatus || p.approvalStatus === 'approved'),
    [galleryPhotos]
  );

  const filteredGallery = useMemo(() => {
    if (albumFilter === 'Tümü') return approvedGalleryPhotos;
    return approvedGalleryPhotos.filter((p) => p.album === albumFilter);
  }, [approvedGalleryPhotos, albumFilter]);

  const approvedLugatEntries = useMemo(
    () => lugatEntries.filter((e) => !e.approvalStatus || e.approvalStatus === 'approved'),
    [lugatEntries]
  );

  const wordOfTheDay = useMemo(() => {
    const dayNo = getIstanbulDateParts(now.getTime()).dayNumber;
    const startNo = dailyNotificationConfig?.startDayNumber ?? dayNo;
    return getSequentialWordForDay(approvedLugatEntries, dayNo, startNo);
  }, [approvedLugatEntries, dailyNotificationConfig?.startDayNumber, now]);

  const approvedPosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          (!p.approvalStatus || p.approvalStatus === 'approved') &&
          !blockedUsers.includes(p.authorName)
      ),
    [posts, blockedUsers]
  );

  const filteredWords = useMemo(() => {
    const q = wordQuery.trim().toLowerCase();
    if (!q) return approvedLugatEntries;
    return approvedLugatEntries.filter(
      (e) =>
        e.word.toLowerCase().includes(q) ||
        e.meaning.toLowerCase().includes(q) ||
        e.example.toLowerCase().includes(q)
    );
  }, [approvedLugatEntries, wordQuery]);

  const handleImageUpload = (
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

  const handlePhotoSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!photoTitle.trim()) return;
    onAddGalleryPhoto({
      title: photoTitle.trim(),
      album: photoAlbum,
      photographer: memberName,
      image: photoPreview || HERO_MOUNTAIN_IMAGE,
      caption: photoCaption.trim() || 'Köyümüzden paylaşılan fotoğraf.',
    });
    setPhotoTitle('');
    setPhotoCaption('');
    setShowPhotoModal(false);
  };

  const handleSponsorSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!spName.trim() || !spSector.trim() || !spHeadline.trim()) return;
    onAddAdBanner({
      sponsorName: spName.trim(),
      sector: spSector.trim(),
      logoImage: spLogo || undefined,
      backgroundImage: spBackground || HERO_MOUNTAIN_IMAGE,
      headline: spHeadline.trim(),
      description:
        spDesc.trim() || `${spName.trim()} sponsorluğunda dernek üyelerimize özel destek.`,
      contactInfo: spContact.trim() || '0532 000 00 00',
      location: spLocation.trim() || 'Adana Merkez',
      mapQuery: spLocation.trim() || 'Adana',
      ctaLabel: 'Sponsor Sayfası',
      slotLabel: spIsMainSponsor ? 'Ana Sponsor' : 'Hizmetler Sponsoru',
      tone: 'dark',
      isMainSponsor: spIsMainSponsor,
    });
    setSpName('');
    setSpSector('');
    setSpHeadline('');
    setSpDesc('');
    setSpContact('');
    setSpLocation('');
    setSpIsMainSponsor(false);
    setShowAddSponsor(false);
  };

  const handleVillageIssueSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim() || !issueDescription.trim()) return;
    onSubmitVillageIssue?.({
      category: issueCategory,
      title: issueTitle.trim(),
      location: issueLocation.trim() || 'Şıhlı Merkez',
      description: issueDescription.trim(),
      image: issueImage || undefined,
    });
    setIssueTitle('');
    setIssueDescription('');
    setIssueImage('');
  };

  const handleWordSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newMeaning.trim()) return;
    onAddLugatEntry({
      word: newWord.trim(),
      meaning: newMeaning.trim(),
      example: newExample.trim() || `${newWord.trim()} kelimesi yöremizde sık kullanılır.`,
      contributor: memberName,
    });
    setNewWord('');
    setNewMeaning('');
    setNewExample('');
    setShowAddWord(false);
  };

  const handleCommentSubmit = (e: FormEvent, postId: string) => {
    e.preventDefault();
    const draft = (commentDrafts[postId] || '').trim();
    if (!draft) return;
    onAddComment(postId, draft);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  const toggleMelodyPreview = (story: CultureStory) => {
    if (audioTimerRef.current) {
      window.clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }

    if (playingStoryId === story.id) {
      setPlayingStoryId(null);
      return;
    }

    setPlayingStoryId(story.id);

    if (story.audioUrl) {
      try {
        const audio = new Audio(story.audioUrl);
        audioElementRef.current = audio;
        audio.onended = () => setPlayingStoryId(null);
        void audio.play().catch(() => {
          setPlayingStoryId(null);
        });
        return;
      } catch {
        // Fallback to WebAudio melody below
      }
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const notes = [293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = freq;
          const start = ctx.currentTime + idx * 0.38;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.08, start + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.36);
        });
      }
    } catch {
      // Fallback silently if audio context is blocked
    }

    audioTimerRef.current = window.setTimeout(() => {
      setPlayingStoryId(null);
    }, 3000);
  };

  const openMenuTab = (tab: ServicePanelTab) => {
    onChangeTab(tab);
    onChangeViewMode('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJobApplySubmit = (e: FormEvent, job: AnnouncementItem) => {
    e.preventDefault();
    if (!jobAppNote.trim()) return;
    onSubmitJobApplication({
      jobId: job.id,
      jobTitle: job.title,
      companyName: job.companyName || 'Şıhlı İşletmesi',
      applicantPhone: jobAppPhone.trim() || memberPhone,
      note: jobAppNote.trim(),
    });
    setJobAppNote('');
    setApplyingJobId(null);
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!contactMessage.trim()) return;
    onSubmitContactMessage({
      senderName: memberName,
      senderPhone: contactPhone.trim() || memberPhone,
      subject: contactSubject,
      message: contactMessage.trim(),
    });
    setContactMessage('');
  };

  const handleVolunteerFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!volDetailNote.trim()) return;
    onSubmitVolunteer({
      skillArea: volSkillArea,
      note: volDetailNote.trim(),
    });
    setVolDetailNote('');
  };

  const handleAidSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!aidTitle.trim() || !aidDetail.trim()) return;
    onSubmitAidRequest({
      category: aidCategory,
      title: aidTitle.trim(),
      detail: aidDetail.trim(),
      applicantPhone: aidPhone.trim() || memberPhone,
    });
    setAidTitle('');
    setAidDetail('');
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {viewMode === 'detail' ? (
            <button
              type="button"
              onClick={() => onChangeViewMode('menu')}
              aria-label="Hizmetler menüsüne dön"
              className="min-h-[42px] px-3.5 inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
              <span>Menü</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Ana sayfaya dön"
              className="lg:hidden min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-2xl font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">
              {viewMode === 'menu' ? 'Hizmetler Menüsü' : activeMenuItem.label}
            </h2>
            {viewMode === 'detail' && (
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Hizmetler Menüsü / {activeMenuItem.label}
              </p>
            )}
          </div>
        </div>

        {viewMode === 'detail' && (
          <button
            type="button"
            onClick={() => onChangeViewMode('menu')}
            aria-label="Tüm menü başlıklarını göster"
            className="min-h-[42px] min-w-[42px] px-3 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] text-[#202124] dark:text-[#F3F4F6] inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
            <span className="hidden sm:inline">Tüm Liste</span>
          </button>
        )}
      </div>

      {/* HAMBURGER-STYLE VERTICAL MENU LIST (ONLY TITLES TOP-TO-BOTTOM) */}
      {viewMode === 'menu' && (
        <div className="max-w-2xl space-y-4">
          {/* Primary Requested Vertical Menu Order */}
          <nav
            aria-label="Başvuru ve iletişim menüsü"
            className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36] overflow-hidden shadow-xs"
          >
            {PRIMARY_MENU_ITEMS.map((item) => {
              const itemBadge =
                item.id === 'volunteer' && visibleVolunteers.length > 0
                  ? visibleVolunteers.length
                  : item.id === 'surveys' && activeSurveysCount > 0
                  ? activeSurveysCount
                  : item.id === 'village-issues' && visibleVillageIssues.length > 0
                  ? visibleVillageIssues.length
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openMenuTab(item.id)}
                  className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] active:bg-[#ECECEF]/60 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                    <span className="font-display text-[15px] font-semibold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                      {item.label}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    {itemBadge > 0 && (
                      <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-[#25865B]/12 dark:bg-[#25865B]/25 text-[#25865B] dark:text-[#4ADE80] text-[11px] font-bold tabular-nums flex items-center justify-center">
                        {itemBadge}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0]" />
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Association & Village Services Vertical List */}
          <nav
            aria-label="Dernek ve köy hizmetleri menüsü"
            className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36] overflow-hidden shadow-xs"
          >
            {SECONDARY_MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openMenuTab(item.id)}
                className="w-full min-h-[54px] px-5 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] active:bg-[#ECECEF]/60 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] flex items-center justify-center shrink-0">
                    {item.icon}
                  </span>
                  <span className="font-display text-[15px] font-semibold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                    {item.label}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0" />
              </button>
            ))}
          </nav>
        </div>
      )}

      {/* DETAIL VIEWS (WHEN MENU ITEM CLICKED) */}

      {/* 0. REZERVASYON & REZERVE */}
      {viewMode === 'detail' && activeTab === 'reservations' && (
        <ReservationsView
          memberFullName={memberName}
          memberPhone={memberPhone}
          isAdmin={isAdmin}
          announcements={announcements}
          volunteers={volunteers}
          onNavigate={() => onNavigateToAnnouncements()}
          onSelectAnnouncement={onSelectAnnouncement}
          onOpenSubmission={onOpenSubmission}
          onReplyAnnouncement={onReplyAnnouncement}
          onReplyVolunteer={onReplyVolunteer}
        />
      )}

      {/* A. İLAN BAŞVURULARI */}
      {viewMode === 'detail' && activeTab === 'job-applications' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Açık İş İlanları & Başvuru İşlemleri
              </h3>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Yayındaki iş ilanlarına doğrudan başvuru yapın veya yeni iş ilanı önerin.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenJobCreate}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni İş İlanı Ekle</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 space-y-3">
              {openJobs.length === 0 ? (
                <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-sm text-[#85858B] dark:text-[#A1A5B0]">
                  Şu anda yayında açık iş ilanı bulunmuyor.
                </div>
              ) : (
                openJobs.map((job) => {
                  const isExpanded = applyingJobId === job.id;
                  return (
                    <div
                      key={job.id}
                      className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 ring-1 ring-[#981F35]/15 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                            <JobListingIcon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                              {job.companyName} · {job.employmentType || 'Tam Zamanlı'}
                            </p>
                            <h4 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5">
                              {job.title}
                            </h4>
                            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                              {job.location} · Yönetici: {job.contactName}
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[#202124]/85 dark:text-[#E5E7EB] leading-relaxed">
                        {job.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setApplyingJobId(isExpanded ? null : job.id)}
                          className="min-h-[40px] px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                        >
                          {isExpanded ? 'Formu Gizle' : 'İlân Başvurusu Yap'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectAnnouncement(job)}
                          className="min-h-[40px] px-4 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                        >
                          Tüm İlan Detayını Gör
                        </button>
                      </div>

                      {isExpanded && (
                        <form
                          onSubmit={(e) => handleJobApplySubmit(e, job)}
                          className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3"
                        >
                          <div>
                            <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                              İletişim Telefonunuz
                            </label>
                            <input
                              type="tel"
                              required
                              value={jobAppPhone}
                              onChange={(e) => setJobAppPhone(e.target.value)}
                              className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] font-mono tabular-nums focus:outline-none focus:border-[#981F35]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                              Deneyim & Başvuru Notunuz
                            </label>
                            <textarea
                              rows={2}
                              required
                              value={jobAppNote}
                              onChange={(e) => setJobAppNote(e.target.value)}
                              placeholder="Kısa özgeçmiş, belgeleriniz veya uygun olduğunuz saatler..."
                              className="w-full rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                            />
                          </div>
                          <button
                            type="submit"
                            className="min-h-[40px] px-4 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold cursor-pointer"
                          >
                            Başvuruyu Gönder
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })
              )}
            </section>

            <section className="lg:col-span-5 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                  {isAdmin ? 'Tüm İlan Başvuruları' : 'İlan Başvurularım'} ({visibleJobApplications.length})
                </h3>
                {!isAdmin && (
                  <span className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                    Yalnızca size görünür
                  </span>
                )}
              </div>
              {visibleJobApplications.length === 0 ? (
                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">Henüz yapılmış bir iş başvurusu yok.</p>
              ) : (
                <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                  {visibleJobApplications.map((app) => (
                    <div key={app.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                          {app.jobTitle}
                        </p>
                        <span
                          className={`text-[11px] font-semibold shrink-0 ${
                            app.status === 'Onaylandı'
                              ? 'text-[#25865B] dark:text-[#4ADE80]'
                              : app.status === 'Reddedildi'
                              ? 'text-[#C9364B]'
                              : 'text-[#981F35] dark:text-[#E56B7F]'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        {app.companyName} · {app.dateLabel}
                      </p>
                      <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{app.note}</p>
                      <ServiceReplyThread
                        replies={app.replies}
                        onSendReply={(text) => onReplyJobApplication(app.id, text)}
                        placeholder="Yönetime bu iş başvurusu hakkında yanıt yazın..."
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* B. İLETİŞİM FORMU */}
      {viewMode === 'detail' && activeTab === 'contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleContactSubmit}
            className="lg:col-span-7 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Dernek Yönetim Kurulu İletişim Formu
              </h3>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                Sorularınızı, önerilerinizi veya üyelik taleplerinizi doğrudan yönetim kurulumuza iletin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Konu Başlığı</label>
                <select
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                >
                  <option value="Dernek Üyeliği & Genel Bilgi">Dernek Üyeliği & Genel Bilgi</option>
                  <option value="Köy Konağı & Salon Rezervasyonu">Köy Konağı & Salon Rezervasyonu</option>
                  <option value="Sponsorluk & İş Birliği">Sponsorluk & İş Birliği</option>
                  <option value="Öneri & Görüş Bildirimi">Öneri & Görüş Bildirimi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Telefon Numaranız</label>
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] font-mono tabular-nums focus:outline-none focus:border-[#981F35]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Mesajınız</label>
              <textarea
                rows={4}
                required
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="İletmek istediğiniz mesajı detaylı olarak yazınız..."
                className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Mesajı Yönetime Gönder</span>
            </button>
          </form>

          <section className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                Resmi Dernek İletişim Bilgileri
              </h3>
              <p className="text-xs text-[#202124] dark:text-[#E5E7EB] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0" />
                <span>{aboutConfig.address}</span>
              </p>
              <p className="text-xs font-mono tabular-nums text-[#202124] dark:text-[#E5E7EB] flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0" />
                <span>{aboutConfig.phone}</span>
              </p>
              {socialLinks.length > 0 && (
                <div className="pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36] flex flex-wrap items-center gap-2">
                  {socialLinks.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={item.label}
                      className="min-h-[36px] px-3 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span className="text-[#981F35] dark:text-[#E56B7F]">{item.icon}</span>
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                  {isAdmin ? 'Tüm İletişim Mesajları' : 'İletişim Formu Mesajlarım'} ({visibleContactMessages.length})
                </h3>
                {!isAdmin && (
                  <span className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                    Yalnızca size görünür
                  </span>
                )}
              </div>
              {visibleContactMessages.length === 0 ? (
                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                  Henüz gönderilmiş iletişim formu mesajınız bulunmuyor.
                </p>
              ) : (
                <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                  {visibleContactMessages.map((msg) => (
                    <div key={msg.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">{msg.subject}</p>
                        <span
                          className={`text-[11px] font-semibold shrink-0 ${
                            msg.status === 'Yanıtlandı' ? 'text-[#25865B] dark:text-[#4ADE80]' : 'text-[#981F35] dark:text-[#E56B7F]'
                          }`}
                        >
                          {msg.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">{msg.senderName} · {msg.dateLabel}</p>
                      <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{msg.message}</p>
                      <ServiceReplyThread
                        replies={msg.replies}
                        onSendReply={(text) => onReplyContactMessage(msg.id, text)}
                        placeholder="Yönetimin cevabına karşılık yazın..."
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* C. GÖNÜLLÜLÜK BAŞVURUSU */}
      {viewMode === 'detail' && activeTab === 'volunteer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleVolunteerFormSubmit}
            className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Dernek Gönüllüsü Başvuru Formu
              </h3>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                Köy etkinlikleri, taziye organizasyonları veya burs çalışmalarında aktif görev alın.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Gönüllülük Alanı</label>
              <select
                value={volSkillArea}
                onChange={(e) => setVolSkillArea(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
              >
                {volunteerAreas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                Deneyim ve Müsaitlik Notunuz
              </label>
              <textarea
                rows={4}
                required
                value={volDetailNote}
                onChange={(e) => setVolDetailNote(e.target.value)}
                placeholder="Hangi günlerde destek verebileceğinizi ve deneyiminizi paylaşın..."
                className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <HandHeart className="w-4 h-4" />
              <span>Gönüllülük Başvurusu Gönder</span>
            </button>
          </form>

          <section className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                {isAdmin ? 'Gönüllü Başvuruları Durumu' : 'Gönüllü Başvurularım'} ({visibleVolunteers.length})
              </h3>
              {!isAdmin && (
                <span className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                  Yalnızca size görünür
                </span>
              )}
            </div>
            {visibleVolunteers.length === 0 ? (
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Henüz gönderilmiş gönüllü başvurunuz bulunmuyor.
              </p>
            ) : (
              <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                {visibleVolunteers.map((v) => (
                  <div key={v.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">{v.fullName}</p>
                      <span
                        className={`text-xs font-semibold ${
                          v.status === 'Onaylandı'
                            ? 'text-[#25865B] dark:text-[#4ADE80]'
                            : v.status === 'Reddedildi'
                            ? 'text-[#C9364B]'
                            : 'text-[#981F35] dark:text-[#E56B7F]'
                        }`}
                      >
                        {v.status}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#85858B] dark:text-[#A1A5B0]">
                      {v.skillArea} · {v.dateLabel}
                    </p>
                    <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{v.note}</p>
                    <ServiceReplyThread
                      replies={v.replies}
                      onSendReply={(text) => onReplyVolunteer(v.id, text)}
                      placeholder="Yönetime gönüllülük başvurunuz hakkında yanıt yazın..."
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* D. YARDIM TALEPLERİ */}
      {viewMode === 'detail' && activeTab === 'aid' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleAidSubmit}
            className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Yardım & Destek Talebi Oluştur
              </h3>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                Eğitim bursu, sağlık ulaşımı, taziye veya ayni yardım talepleriniz gizlilikle incelenir.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Talep Kategorisi</label>
                <select
                  value={aidCategory}
                  onChange={(e) => setAidCategory(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                >
                  <option value="Eğitim & Öğrenci Bursu">Eğitim & Öğrenci Bursu</option>
                  <option value="Sağlık & İlaç Desteği">Sağlık & İlaç Desteği</option>
                  <option value="Taziye & Cenaze Desteği">Taziye & Cenaze Desteği</option>
                  <option value="Ayni / Gıda Desteği">Ayni / Gıda Desteği</option>
                  <option value="Acil Aile Desteği">Acil Aile Desteği</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">İletişim Telefonu</label>
                <input
                  type="tel"
                  required
                  value={aidPhone}
                  onChange={(e) => setAidPhone(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] font-mono tabular-nums focus:outline-none focus:border-[#981F35]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Talep Başlığı</label>
              <input
                type="text"
                required
                value={aidTitle}
                onChange={(e) => setAidTitle(e.target.value)}
                placeholder="Örn: Öğrenci yurt ve kırtasiye desteği talebi"
                className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Detaylı Açıklama</label>
              <textarea
                rows={4}
                required
                value={aidDetail}
                onChange={(e) => setAidDetail(e.target.value)}
                placeholder="İhtiyaç konusu ve destek detaylarını paylaşınız..."
                className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Yardım Talebini Gönder</span>
            </button>
          </form>

          <section className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                {isAdmin ? 'Yardım Talepleri Takibi' : 'Yardım & Destek Taleplerim'} ({visibleAidRequests.length})
              </h3>
              {!isAdmin && (
                <span className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                  Yalnızca size görünür
                </span>
              )}
            </div>
            {visibleAidRequests.length === 0 ? (
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Henüz gönderilmiş yardım talebiniz bulunmuyor.
              </p>
            ) : (
              <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                {visibleAidRequests.map((req) => (
                  <div key={req.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">{req.title}</p>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          req.status === 'Onaylandı' || req.status === 'Tamamlandı'
                            ? 'text-[#25865B] dark:text-[#4ADE80]'
                            : req.status === 'Reddedildi'
                            ? 'text-[#C9364B]'
                            : 'text-[#981F35] dark:text-[#E56B7F]'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#85858B] dark:text-[#A1A5B0]">
                      {req.category} · {req.applicantName} · {req.dateLabel}
                    </p>
                    <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB]">{req.detail}</p>
                    <ServiceReplyThread
                      replies={req.replies}
                      onSendReply={(text) => onReplyAidRequest(req.id, text)}
                      placeholder="Yönetimin cevabına karşılık yazın..."
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* 1. DERNEK HAKKINDA */}
      {viewMode === 'detail' && activeTab === 'about' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-7 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <SihliCrestLogo variant="full" className="w-28 h-28 shrink-0" />
              <div className="space-y-2 text-center sm:text-left">
                <p className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
                  {aboutConfig.foundedLabel}
                </p>
                <h3 className="font-display text-xl font-bold text-[#202124] dark:text-[#F3F4F6]">
                  {aboutConfig.title}
                </h3>
                <p className="text-sm text-[#202124]/85 dark:text-[#E5E7EB] leading-relaxed">
                  {aboutConfig.description}
                </p>
              </div>
            </div>

            {aboutConfig.sections.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36]">
                {aboutConfig.sections.map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] p-4 space-y-1"
                  >
                    <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      {sec.title}
                    </p>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] leading-relaxed">
                      {sec.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setVolunteerSent(true);
                  onSubmitVolunteer({
                    skillArea: volunteerAreas[0] || 'Genel Dernek Faaliyetleri',
                    note: 'Dernek Hakkında bölümünden gönüllü başvurusu gönderildi.',
                  });
                  openMenuTab('volunteer');
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {volunteerSent ? 'Gönüllülük Başvurularım' : 'Dernek Gönüllüsü Ol'}
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('sponsors')}
                className="min-h-[44px] px-4 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:border-[#981F35]/40 cursor-pointer"
              >
                Sponsor Detaylarını İncele
              </button>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">Yönetim Kurulu</h3>
            <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
              {boardMembers.map((bm, idx) => (
                <div
                  key={bm.id || `${bm.name}-${idx}`}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6]">{bm.name}</p>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">{bm.title}</p>
                  </div>
                  <span className="font-mono text-[11px] text-[#85858B] dark:text-[#A1A5B0] tabular-nums">{bm.term}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2 text-xs text-[#85858B] dark:text-[#A1A5B0]">
              <p className="flex items-center gap-2 text-[#202124] dark:text-[#F3F4F6] font-medium">
                <MapPin className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                <span>{aboutConfig.address}</span>
              </p>
              <p className="flex items-center gap-2 font-mono tabular-nums text-[#202124] dark:text-[#F3F4F6]">
                <Phone className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                <span>{aboutConfig.phone}</span>
              </p>
              {socialLinks.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  {socialLinks.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={item.label}
                      className="min-h-[36px] px-3 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span className="text-[#981F35] dark:text-[#E56B7F]">{item.icon}</span>
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* 2. SPONSOR DETAYLARI & SPONSOR BİLGİ GİRİŞİ */}
      {viewMode === 'detail' && activeTab === 'sponsors' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Dernek Sponsorları & Detaylı Tanıtım Alanı
              </h3>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Sponsorların logo, arka plan görseli, hizmet sektörü, iletişim ve konum detaylarını inceleyin veya yeni sponsor ekleyin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSponsor((prev) => !prev)}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddSponsor ? 'Formu Kapat' : 'Sponsor Detayı Ekle'}</span>
            </button>
          </div>

          {showAddSponsor && (
            <form
              onSubmit={handleSponsorSubmit}
              className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
            >
              <h4 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                Yeni Sponsor Bilgileri Gir
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Sponsorun Adı</label>
                  <input
                    type="text"
                    required
                    value={spName}
                    onChange={(e) => setSpName(e.target.value)}
                    placeholder="Örn: Yıldız Tarım & Sulama"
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
                    placeholder="Örn: Tarım & Ekipman"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Tanıtım Başlığı</label>
                  <input
                    type="text"
                    required
                    value={spHeadline}
                    onChange={(e) => setSpHeadline(e.target.value)}
                    placeholder="Dernek üyelerine özel destek"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">İletişim Bilgisi</label>
                  <input
                    type="tel"
                    required
                    value={spContact}
                    onChange={(e) => setSpContact(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] font-mono tabular-nums focus:outline-none focus:border-[#981F35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Konumu</label>
                  <input
                    type="text"
                    required
                    value={spLocation}
                    onChange={(e) => setSpLocation(e.target.value)}
                    placeholder="Adana / Akçatur"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="min-h-[44px] px-3.5 rounded-xl border border-dashed border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] flex items-center justify-between gap-2 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <ImagePlus className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                    <span>Sponsor Logosu Yükle</span>
                  </span>
                  {spLogo && (
                    <span className="w-8 h-8 rounded-lg bg-white border border-[#ECECEF] dark:border-[#2A2D36] p-0.5 overflow-hidden shrink-0">
                      <SafeImage src={spLogo} alt="Logo" className="w-full h-full object-contain" />
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, setSpLogo)}
                    className="sr-only"
                  />
                </label>

                <label className="min-h-[44px] px-3.5 rounded-xl border border-dashed border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] flex items-center justify-between gap-2 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <ImagePlus className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                    <span>Arka Plan Görseli Yükle</span>
                  </span>
                  {spBackground && (
                    <span className="w-12 h-8 rounded-lg bg-white border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden shrink-0">
                      <SafeImage src={spBackground} alt="Arka Plan" className="w-full h-full object-cover" />
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, setSpBackground)}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Sponsor Hakkında Açıklama</label>
                <textarea
                  rows={2}
                  required
                  value={spDesc}
                  onChange={(e) => setSpDesc(e.target.value)}
                  placeholder="Sponsorun faaliyetleri ve dernek üyelerine sağladığı avantajlar..."
                  className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={spIsMainSponsor}
                    onChange={(e) => setSpIsMainSponsor(e.target.checked)}
                    className="w-4 h-4 accent-[#981F35] rounded cursor-pointer"
                  />
                  <span>Ana Sponsor Olarak İşaretle (Üstte ve altın vurgulu gösterilir)</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    Sponsoru Kaydet & Yayınla
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddSponsor(false)}
                    className="min-h-[42px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0] cursor-pointer"
                  >
                    İptal
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Sponsor Detail Cards (Ana Sponsor En Üstte) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {sortedSponsors.map((ad) => {
              const phoneClean = ad.contactInfo.replace(/\s+/g, '');
              const mapTarget = ad.mapQuery || ad.location;
              return (
                <article
                  key={ad.id}
                  className={`bg-white dark:bg-[#191B20] rounded-3xl overflow-hidden flex flex-col justify-between shadow-xs ${
                    ad.isMainSponsor
                      ? 'border-2 border-[#C4A46B] shadow-md'
                      : 'border border-[#ECECEF] dark:border-[#2A2D36]'
                  }`}
                >
                  {/* Cover + Logo */}
                  <div className="relative h-44 w-full bg-[#1A1B1F]">
                    <SafeImage
                      src={ad.backgroundImage || HERO_MOUNTAIN_IMAGE}
                      alt={ad.sponsorName}
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                    {ad.isMainSponsor && (
                      <span className="absolute top-3.5 left-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C4A46B] text-[#1A1B1F] text-[10px] font-extrabold uppercase tracking-wider shadow-md">
                        <Star className="w-3 h-3 fill-[#1A1B1F]" />
                        <span>ANA SPONSOR</span>
                      </span>
                    )}
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end gap-3">
                      {ad.logoImage && (
                        <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-md shrink-0 overflow-hidden">
                          <SafeImage
                            src={ad.logoImage}
                            alt={`${ad.sponsorName} logosu`}
                            className="w-full h-full object-contain"
                            fallbackTitle={ad.sponsorName[0]}
                          />
                        </div>
                      )}
                      <div className="min-w-0 text-white">
                        <p className="text-[11px] font-semibold text-[#C4A46B] leading-snug">
                          {ad.isMainSponsor ? 'Ana Sponsor' : ad.slotLabel}
                        </p>
                        <h4 className="font-display text-lg font-bold leading-snug">
                          {ad.sponsorName}
                        </h4>
                      </div>
                    </div>
                  </div>

                  {/* Detailed Information */}
                  <div className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
                        <Briefcase className="w-3.5 h-3.5" />
                        <span>{ad.sector}</span>
                      </div>
                      <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">{ad.headline}</p>
                      <p className="text-xs sm:text-sm text-[#202124]/85 dark:text-[#E5E7EB] leading-relaxed">
                        {ad.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#85858B] dark:text-[#A1A5B0] flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                          <span>İletişim:</span>
                        </span>
                        <a
                          href={`tel:${phoneClean}`}
                          className="font-mono font-bold text-[#202124] dark:text-[#F3F4F6] hover:text-[#981F35] dark:hover:text-[#E56B7F] tabular-nums"
                        >
                          {ad.contactInfo}
                        </a>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[#85858B] dark:text-[#A1A5B0] flex items-center gap-1.5 shrink-0">
                          <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                          <span>Konum:</span>
                        </span>
                        <div className="text-right">
                          <p className="font-medium text-[#202124] dark:text-[#F3F4F6]">{ad.location}</p>
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(mapTarget)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline mt-0.5"
                          >
                            <span>Haritada Gör</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectSponsor(ad)}
                      className="w-full min-h-[42px] rounded-xl bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#981F35] text-[#202124] dark:text-[#F3F4F6] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>Sponsor Sayfasını Tam Ekran Aç</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. NAMAZ VAKİTLERİ (OTOBÜS SAATLERİNDEN BAĞIMSIZ AYRI PANEL) */}
      {viewMode === 'detail' && activeTab === 'prayer' && (
        <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-7 space-y-5 max-w-3xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Namaz Vakitleri (81 İl & İlçe)
                </h3>
                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                  İl ve ilçeyi seçip Güncelle butonuna bastığınızda seçiminiz ve güncel vakitler kalıcı olarak kaydedilir
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] block">
                {selectedProvince} / {selectedDistrict}
              </span>
              <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] tabular-nums block">
                Son Güncelleme: {prayerLocation.updatedAt}
              </span>
            </div>
          </div>

          {/* Live Next Prayer Highlight Banner */}
          <div className="rounded-2xl bg-[#981F35]/8 dark:bg-[#981F35]/18 border border-[#981F35]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F] uppercase tracking-wider">
                Güncel Saate Göre Sıradaki Vakit · Saat {nextPrayerMeta.currentClockLabel}
              </p>
              <p className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5 tabular-nums">
                {nextPrayerMeta.nextPrayer.name} · {nextPrayerMeta.nextPrayer.time}{' '}
                <span className="text-xs font-semibold text-[#25865B] dark:text-[#4ADE80]">
                  ({nextPrayerMeta.remainingLabel})
                </span>
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0]">
              Kayıtlı Konum: <strong className="text-[#202124] dark:text-[#F3F4F6]">{prayerLocation.province} / {prayerLocation.district}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0] mb-1">
                İl Seçin (81 İl)
              </label>
              <select
                value={selectedProvince}
                onChange={(e) => {
                  const provName = e.target.value;
                  setSelectedProvince(provName);
                  const found = TURKEY_PROVINCES.find((p) => p.name === provName);
                  if (found && found.districts.length > 0) {
                    setSelectedDistrict(found.districts[0]);
                  }
                }}
                className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
              >
                {TURKEY_PROVINCES.map((prov) => (
                  <option key={prov.plate} value={prov.name}>
                    {prov.plate} · {prov.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0] mb-1">
                İlçe Seçin
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
              >
                {currentProvinceObj.districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={() => onUpdatePrayerLocation(selectedProvince, selectedDistrict)}
                className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap ${
                  hasUnsavedPrayerLocation
                    ? 'bg-[#981F35] hover:bg-[#681525]'
                    : 'bg-[#25865B] hover:bg-[#1D6B48]'
                }`}
              >
                {hasUnsavedPrayerLocation ? 'Konumu Güncelle' : 'Vakitleri Güncelle'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {prayerTimes.map((p) => (
              <div
                key={p.name}
                className={`rounded-2xl p-4 text-center border ${
                  p.isNext
                    ? 'bg-[#981F35] text-white border-[#981F35] shadow-sm'
                    : 'bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] border-[#ECECEF] dark:border-[#2A2D36]'
                }`}
              >
                <span className={`text-xs block ${p.isNext ? 'text-white/85 font-semibold' : 'text-[#85858B] dark:text-[#A1A5B0]'}`}>
                  {p.name}
                </span>
                <span className="font-mono text-base font-bold tabular-nums mt-1 block">
                  {p.time}
                </span>
                {p.isNext && (
                  <span className="text-[10px] font-semibold text-[#C4A46B] block mt-1">
                    Sıradaki
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. ULAŞIM (405 BASİT KALKIŞ/VARIŞ + ABB LİNKİ & DOLMUŞLAR) */}
      {viewMode === 'detail' && activeTab === 'transport' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-7 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <a
                href={ABB_405_OFFICIAL_URL}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-3 text-left rounded-2xl p-1.5 -m-1.5 hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] transition-colors"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#25865B] text-white font-mono font-bold text-base flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                  405
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6] group-hover:text-[#25865B] dark:group-hover:text-[#4ADE80] inline-flex items-center gap-1.5 transition-colors">
                    <span>405 Akçatur – Tekel – Pozantı</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                  </h3>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    405’e tıklayarak Adana Büyükşehir Belediyesi resmi sefer sayfasına gidebilirsiniz.
                  </p>
                </div>
              </a>

              <a
                href={ABB_405_OFFICIAL_URL}
                target="_blank"
                rel="noreferrer"
                className="min-h-[38px] px-3.5 rounded-xl bg-[#25865B] hover:bg-[#1D6B48] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <span>ABB Resmi Sayfası</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Adana Kalkış -> Pozantı Varış */}
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#ECECEF] dark:border-[#2A2D36] pb-2">
                  <span className="font-display text-xs font-bold text-[#981F35] dark:text-[#E56B7F]">
                    Adana → Pozantı
                  </span>
                  <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                    Kalkış / Varış
                  </span>
                </div>
                <div className="space-y-2">
                  {busSchedules
                    .filter((b) => b.direction.startsWith('Adana'))
                    .map((bus) => (
                      <div
                        key={bus.id}
                        className="rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="block text-[10px] text-[#85858B] dark:text-[#A1A5B0]">
                            {bus.departureLocation}
                          </span>
                          <span className="font-mono text-sm font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                            {bus.departureTime}
                          </span>
                        </div>
                        <span className="text-xs text-[#85858B]">→</span>
                        <div className="text-right">
                          <span className="block text-[10px] text-[#85858B] dark:text-[#A1A5B0]">
                            {bus.arrivalLocation}
                          </span>
                          <span className="font-mono text-sm font-bold text-[#25865B] dark:text-[#4ADE80] tabular-nums">
                            {bus.arrivalTime}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Pozantı Kalkış -> Adana Varış */}
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#ECECEF] dark:border-[#2A2D36] pb-2">
                  <span className="font-display text-xs font-bold text-[#25865B] dark:text-[#4ADE80]">
                    Pozantı → Adana
                  </span>
                  <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                    Kalkış / Varış
                  </span>
                </div>
                <div className="space-y-2">
                  {busSchedules
                    .filter((b) => !b.direction.startsWith('Adana'))
                    .map((bus) => (
                      <div
                        key={bus.id}
                        className="rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="block text-[10px] text-[#85858B] dark:text-[#A1A5B0]">
                            {bus.departureLocation}
                          </span>
                          <span className="font-mono text-sm font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                            {bus.departureTime}
                          </span>
                        </div>
                        <span className="text-xs text-[#85858B]">→</span>
                        <div className="text-right">
                          <span className="block text-[10px] text-[#85858B] dark:text-[#A1A5B0]">
                            {bus.arrivalLocation}
                          </span>
                          <span className="font-mono text-sm font-bold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                            {bus.arrivalTime}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Detaylı ara durak geçişleri ve güncel resmi duyurular için Adana Büyükşehir Belediyesi otobüs sayfasını ziyaret edebilirsiniz.
              </p>
              <a
                href={ABB_405_OFFICIAL_URL}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Detaylı Bilgi</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Phone className="w-5 h-5 text-[#981F35] dark:text-[#E56B7F]" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Akçatur Dolmuş Durakları
                  </h3>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Durak sorumlusu ve doğrudan arama hatları
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                {dolmusStops.length} Durak
              </span>
            </div>

            <div className="space-y-3">
              {dolmusStops.map((stop) => (
                <div
                  key={stop.id}
                  className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      {stop.stopName}
                    </p>
                    <p className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] mt-0.5">
                      {stop.driverName}
                    </p>
                    <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                      {stop.routeNote}
                    </p>
                  </div>
                  <a
                    href={`tel:${stop.phone.replace(/\s+/g, '')}`}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] hover:bg-[#981F35] text-xs font-mono font-bold text-[#202124] dark:text-[#F3F4F6] hover:text-white transition-colors tabular-nums shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{stop.phone}</span>
                  </a>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 5. KÖY GALERİSİ */}
      {viewMode === 'detail' && activeTab === 'gallery' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['Tümü', 'Yayla & Doğa', 'Köy Meydanı', 'Etkinlikler'] as const).map((alb) => (
                <button
                  key={alb}
                  type="button"
                  onClick={() => setAlbumFilter(alb)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    albumFilter === alb
                      ? 'bg-[#202124] dark:bg-[#981F35] text-white'
                      : 'bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6]'
                  }`}
                >
                  {alb}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowPhotoModal(true)}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Köyden Fotoğraf Paylaş</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGallery.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="group bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden text-left transition-all hover:border-[#981F35]/40 cursor-pointer"
              >
                <div className="aspect-4/3 w-full overflow-hidden">
                  <SafeImage
                    src={photo.image}
                    alt={photo.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    fallbackTitle={photo.title}
                  />
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-medium text-[#981F35] dark:text-[#E56B7F]">
                    {photo.album} · {photo.dateLabel}
                  </p>
                  <h4 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5">
                    {photo.title}
                  </h4>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-1 line-clamp-2">{photo.caption}</p>
                  <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] mt-2">
                    Paylaşan: <span className="font-medium text-[#202124] dark:text-[#F3F4F6]">{photo.photographer}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 6. ŞIHLI SÖZLÜĞÜ (SÖZCÜKLER) */}
      {viewMode === 'detail' && activeTab === 'dictionary' && (
        <div className="space-y-4">
          {wordOfTheDay && (
            <section
              aria-label="Günün Sözü"
              className="rounded-3xl bg-[#981F35] text-white p-5 sm:p-6 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/90">
                  <BookOpen className="w-3.5 h-3.5 text-white" />
                  <span>Günün Sözü</span>
                </span>
                {wordOfTheDay.contributor && (
                  <span className="text-[11px] text-white/80">{wordOfTheDay.contributor}</span>
                )}
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                {wordOfTheDay.word}
              </h3>
              <p className="text-sm text-white/95 leading-relaxed">{wordOfTheDay.meaning}</p>
              <p className="text-xs italic text-white/85 pt-0.5">“{wordOfTheDay.example}”</p>
            </section>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={wordQuery}
                onChange={(e) => setWordQuery(e.target.value)}
                placeholder="Şıhlı sözlüğünde kelime veya anlam ara..."
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddWord((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Sözcük Öner</span>
            </button>
          </div>

          {showAddWord && (
            <form
              onSubmit={handleWordSubmit}
              className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3"
            >
              <h4 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                Sözlüğe Yeni Kelime Ekle
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="Yöresel Sözcük (Örn: Eşme)"
                  className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                />
                <input
                  type="text"
                  value={newExample}
                  onChange={(e) => setNewExample(e.target.value)}
                  placeholder="Örnek cümle (isteğe bağlı)"
                  className="min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                />
              </div>
              <textarea
                rows={2}
                required
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="Sözcüğün anlamı..."
                className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-[#981F35] text-white text-xs font-semibold cursor-pointer"
                >
                  Sözlüğe Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddWord(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0] cursor-pointer"
                >
                  İptal
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredWords.map((entry) => (
              <div
                key={entry.word}
                className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#981F35] dark:text-[#E56B7F]">
                    {entry.word}
                  </h4>
                  {entry.contributor && (
                    <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">{entry.contributor}</span>
                  )}
                </div>
                <p className="text-sm text-[#202124] dark:text-[#E5E7EB] leading-relaxed">{entry.meaning}</p>
                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] italic pt-1">“{entry.example}”</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. TOPLULUK AKIŞI */}
      {viewMode === 'detail' && activeTab === 'community' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#85858B] dark:text-[#A1A5B0]">
              {approvedPosts.length} aktif fotoğraf paylaşımı
            </p>
            <button
              type="button"
              onClick={onOpenPhotoShare}
              className="min-h-[40px] px-4 rounded-xl bg-[#981F35] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Fotoğraf Paylaş</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {approvedPosts.map((post) => {
              const isPostOwner =
                Boolean(post.isOwn) ||
                post.authorName.trim().toLowerCase() === memberName.trim().toLowerCase();
              const visibleComments = post.comments.filter(
                (c) => !blockedUsers.includes(c.authorName)
              );

              return (
                <article
                  key={post.id}
                  className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {post.authorAvatar && (
                          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
                            <SafeImage
                              src={post.authorAvatar}
                              alt={post.authorName}
                              className="w-full h-full object-cover"
                              fallbackTitle={post.authorName[0]}
                              fallbackSrc={MEMBER_AVATAR_IMAGE}
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                            {post.authorName}
                          </h4>
                          <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                            {post.authorLocation} · {post.createdAt}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 relative">
                        {(isPostOwner || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => onDeletePost(post.id)}
                            aria-label="Paylaşımı sil"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] hover:text-[#C9364B] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        {!isPostOwner && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenPostMenuId((prev) => (prev === post.id ? null : post.id))
                              }
                              aria-label="Paylaşım şikayet ve engelleme seçenekleri"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                            {openPostMenuId === post.id && (
                              <div className="absolute right-0 top-10 z-20 min-w-[168px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] shadow-lg p-1.5 space-y-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReportingTarget({
                                      targetType: 'post',
                                      targetId: post.id,
                                      postId: post.id,
                                      targetAuthor: post.authorName,
                                      targetContent: post.content,
                                    });
                                    setOpenPostMenuId(null);
                                  }}
                                  className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] flex items-center gap-2 cursor-pointer"
                                >
                                  <Flag className="w-3.5 h-3.5 shrink-0" />
                                  <span>Şikayet Et / Raporla</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onBlockUser(post.authorName);
                                    setOpenPostMenuId(null);
                                  }}
                                  className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-[#C9364B] hover:bg-[#C9364B]/10 flex items-center gap-2 cursor-pointer"
                                >
                                  <UserX className="w-3.5 h-3.5 shrink-0" />
                                  <span>Kullanıcıyı Engelle</span>
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">{post.content}</p>

                    {post.image && (
                      <div className="aspect-16/9 rounded-2xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36]">
                        <SafeImage
                          src={post.image}
                          alt={post.authorName}
                          className="w-full h-full object-cover"
                          fallbackTitle="Topluluk Fotoğrafı"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36]">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                          post.likedByMe ? 'text-[#981F35] dark:text-[#E56B7F]' : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-[#981F35] dark:fill-[#E56B7F]' : ''}`} />
                        <span className="tabular-nums">{post.likes}</span>
                      </button>
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        <MessageCircle className="w-4 h-4" />
                        <span className="tabular-nums">{visibleComments.length} Yorum</span>
                      </span>
                    </div>

                    {visibleComments.length > 0 && (
                      <div className="space-y-2 bg-[#F7F7F5] dark:bg-[#111215] rounded-2xl p-3">
                        {visibleComments.map((c) => {
                          const isCommentOwner =
                            Boolean(c.isOwn) ||
                            c.authorName.trim().toLowerCase() === memberName.trim().toLowerCase();
                          const canDeleteComment =
                            isCommentOwner || isPostOwner || isAdmin;
                          const isEditingThis =
                            editingComment?.postId === post.id &&
                            editingComment?.commentId === c.id;
                          const isMenuOpen = openCommentMenuId === c.id;

                          return (
                            <div key={c.id} className="group relative text-xs">
                              {isEditingThis ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const cleaned = editingComment.text.trim();
                                    if (!cleaned) return;
                                    onEditComment(post.id, c.id, cleaned);
                                    setEditingComment(null);
                                  }}
                                  className="flex items-center gap-1.5"
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editingComment.text}
                                    onChange={(e) =>
                                      setEditingComment((prev) =>
                                        prev ? { ...prev, text: e.target.value } : prev
                                      )
                                    }
                                    className="flex-1 h-8 px-2.5 rounded-lg bg-white dark:bg-[#191B20] border border-[#981F35]/50 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                                  />
                                  <button
                                    type="submit"
                                    className="h-8 px-2.5 rounded-lg bg-[#981F35] text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Kaydet
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingComment(null)}
                                    className="h-8 px-2 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-[11px] font-semibold text-[#85858B] cursor-pointer"
                                  >
                                    İptal
                                  </button>
                                </form>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1 leading-relaxed">
                                    <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                                      {c.authorName}{' '}
                                    </span>
                                    <span className="text-[#202124]/85 dark:text-[#E5E7EB]">
                                      {c.text}
                                    </span>
                                    <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] ml-1.5">
                                      · {c.timeAgo}
                                      {c.edited ? ' · düzenlendi' : ''}
                                    </span>
                                  </div>

                                  <div className="relative shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpenCommentMenuId((prev) =>
                                          prev === c.id ? null : c.id
                                        )
                                      }
                                      aria-label="Yorum seçenekleri"
                                      className="h-6 w-6 rounded-md flex items-center justify-center text-[#85858B] dark:text-[#A1A5B0] hover:bg-white dark:hover:bg-[#191B20] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                                    >
                                      <MoreHorizontal className="w-3.5 h-3.5" />
                                    </button>

                                    {isMenuOpen && (
                                      <div className="absolute right-0 top-7 z-20 min-w-[152px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] shadow-lg p-1 space-y-0.5">
                                        {isCommentOwner && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingComment({
                                                postId: post.id,
                                                commentId: c.id,
                                                text: c.text,
                                              });
                                              setOpenCommentMenuId(null);
                                            }}
                                            className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] flex items-center gap-1.5 cursor-pointer"
                                          >
                                            <Edit3 className="w-3 h-3 text-[#981F35] dark:text-[#E56B7F]" />
                                            <span>Düzenle</span>
                                          </button>
                                        )}
                                        {canDeleteComment && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onDeleteComment(post.id, c.id);
                                              setOpenCommentMenuId(null);
                                            }}
                                            className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-semibold text-[#C9364B] hover:bg-[#C9364B]/10 flex items-center gap-1.5 cursor-pointer"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                            <span>Sil</span>
                                          </button>
                                        )}
                                        {!isCommentOwner && (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setReportingTarget({
                                                  targetType: 'comment',
                                                  targetId: c.id,
                                                  postId: post.id,
                                                  targetAuthor: c.authorName,
                                                  targetContent: c.text,
                                                });
                                                setOpenCommentMenuId(null);
                                              }}
                                              className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] flex items-center gap-1.5 cursor-pointer"
                                            >
                                              <Flag className="w-3 h-3" />
                                              <span>Şikayet Et / Raporla</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                onBlockUser(c.authorName);
                                                setOpenCommentMenuId(null);
                                              }}
                                              className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-semibold text-[#C9364B] hover:bg-[#C9364B]/10 flex items-center gap-1.5 cursor-pointer"
                                            >
                                              <UserX className="w-3 h-3" />
                                              <span>Kullanıcıyı Engelle</span>
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                  <form onSubmit={(e) => handleCommentSubmit(e, post.id)} className="flex gap-2">
                    <input
                      type="text"
                      value={commentDrafts[post.id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="Yorum ekle..."
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-xs text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#16181D]"
                    />
                    <button
                      type="submit"
                      aria-label="Yorum gönder"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#202124] dark:bg-[#981F35] text-white cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 8. ÖNEMLİ KÖY TELEFONLARI & DÜĞÜN TAKVİMİ */}
      {viewMode === 'detail' && activeTab === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-[#981F35] dark:text-[#E56B7F]" />
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Önemli Köy Telefonları
              </h3>
            </div>
            <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
              {importantPhones.map((row) => (
                <div key={row.id || row.unit} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6]">{row.unit}</p>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">{row.contact}</p>
                  </div>
                  <a
                    href={`tel:${row.phone.replace(/\s+/g, '')}`}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#981F35] text-xs font-mono font-semibold text-[#202124] dark:text-[#F3F4F6] hover:text-white transition-colors tabular-nums"
                  >
                    {row.phone}
                  </a>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarHeart className="w-5 h-5 text-[#981F35] dark:text-[#E56B7F]" />
                <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Düğün & Nişan Takvimi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenWeddingCreate()}
                className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer"
              >
                + Düğün Tarihi Ekle
              </button>
            </div>

            <WeddingCalendar
              mode="browse"
              compact
              announcements={announcements}
              onSelectEmptyDate={(_key, formatted) => onOpenWeddingCreate(formatted)}
              onSelectBookedAnnouncement={onSelectAnnouncement}
            />

            <div className="space-y-2.5 pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36]">
              {weddings.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectAnnouncement(w)}
                  className="w-full text-left rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF]/70 dark:hover:bg-[#23262E] px-4 py-3 cursor-pointer transition-colors"
                >
                  <p className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
                    {w.dateLabel} · {w.timeLabel}
                  </p>
                  <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5">{w.title}</p>
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">{w.location}</p>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 9. MÜZİK & KÜLTÜR */}
      {viewMode === 'detail' && activeTab === 'culture' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {cultureStories.map((story) => {
            const isPlaying = playingStoryId === story.id;
            const playable = Boolean(story.hasAudio || story.audioUrl || story.id === 'cul-1');
            return (
              <section
                key={story.id}
                className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#981F35] dark:text-[#E56B7F]">
                      {story.type} · {story.duration}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5">
                      {story.title}
                    </h3>
                  </div>

                  {playable && (
                    <button
                      type="button"
                      onClick={() => toggleMelodyPreview(story)}
                      aria-label={isPlaying ? 'Dinletiyi durdur' : 'Ezgiyi dinle'}
                      className="min-h-[44px] min-w-[44px] rounded-full bg-[#981F35] hover:bg-[#681525] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </button>
                  )}
                </div>

                <p className="text-sm text-[#85858B] dark:text-[#A1A5B0] leading-relaxed">{story.excerpt}</p>

                <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-1.5">
                  {story.notes.map((line, i) => (
                    <p key={i} className="text-sm text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">
                      {line}
                    </p>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* 10. RESMİ KURUMLAR (2 AŞAMALI: LOGOLU TEMİZ LİSTE -> DETAY SAYFASI, ÜYELERE SALT OKUNUR) */}
      {viewMode === 'detail' && activeTab === 'officials' && (
        <div className="max-w-2xl space-y-4">
          {!selectedOfficial ? (
            <section
              aria-label="Resmi Kurumlar Listesi"
              className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] divide-y divide-[#ECECEF] dark:divide-[#2A2D36] overflow-hidden shadow-xs"
            >
              {sortedOfficials.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#85858B] dark:text-[#A1A5B0]">
                  Henüz kayıtlı resmi kurum bulunmuyor.
                </div>
              ) : (
                sortedOfficials.map((inst) => (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => setSelectedOfficialId(inst.id)}
                    className="w-full min-h-[68px] px-5 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] active:bg-[#ECECEF]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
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
                      <span className="font-display text-[15px] font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug truncate">
                        {inst.name}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0" />
                  </button>
                ))
              )}
            </section>
          ) : (
            <article className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-7 space-y-5 shadow-xs">
              <button
                type="button"
                onClick={() => setSelectedOfficialId(null)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                <span>Resmi Kurumlara Dön</span>
              </button>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-[#ECECEF] dark:border-[#2A2D36]">
                {selectedOfficial.logoImage ? (
                  <div className="w-16 h-16 rounded-2xl bg-white border border-[#ECECEF] dark:border-[#2A2D36] p-2 shrink-0 overflow-hidden shadow-xs flex items-center justify-center">
                    <SafeImage
                      src={selectedOfficial.logoImage}
                      alt={`${selectedOfficial.name} logosu`}
                      className="w-full h-full object-contain"
                      fallbackTitle={selectedOfficial.name[0]}
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#981F35]/10 dark:bg-[#981F35]/20 border border-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
                    <Landmark className="w-8 h-8" />
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#981F35] dark:text-[#E56B7F]">
                    Resmi Kurum
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                    {selectedOfficial.name}
                  </h3>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#85858B] dark:text-[#A1A5B0]">
                  Kurum Açıklaması
                </p>
                <p className="text-sm text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">
                  {selectedOfficial.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                    <UserCheck className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                    <span>Görevli Kişi</span>
                  </div>
                  <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                    {selectedOfficial.officialName}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                    <Briefcase className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                    <span>Görevi / Pozisyonu</span>
                  </div>
                  <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                    {selectedOfficial.officialTitle}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-3">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                  <div className="text-sm flex-1">
                    <span className="text-xs text-[#85858B] dark:text-[#A1A5B0] block">Konum</span>
                    <span className="font-medium text-[#202124] dark:text-[#F3F4F6] block">
                      {selectedOfficial.location}
                    </span>
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(
                        selectedOfficial.location || selectedOfficial.name
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline mt-1"
                    >
                      <span>Haritada Konumu Gör</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-start gap-3 min-w-0">
                    <Phone className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                    <div className="text-sm min-w-0">
                      <span className="text-xs text-[#85858B] dark:text-[#A1A5B0] block">İletişim</span>
                      <a
                        href={`tel:${selectedOfficial.phone.replace(/\s+/g, '')}`}
                        className="font-mono font-bold text-[#202124] dark:text-[#F3F4F6] hover:text-[#981F35] dark:hover:text-[#E56B7F] tabular-nums"
                      >
                        {selectedOfficial.phone}
                      </a>
                    </div>
                  </div>
                  <a
                    href={`tel:${selectedOfficial.phone.replace(/\s+/g, '')}`}
                    className="min-h-[42px] px-4 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Hemen Ara</span>
                  </a>
                </div>
              </div>
            </article>
          )}
        </div>
      )}

      {/* 11. ANKETLER & ÜYE OYLAMASI */}
      {viewMode === 'detail' && activeTab === 'surveys' && (
        <div className="max-w-3xl space-y-4">
          <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Dernek Anketleri & Üye Oylaması
              </h3>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                Yönetimin açtığı köy ve dernek anketlerinde oyunuzu kullanabilir, oylama açıkken seçiminizi değiştirebilirsiniz.
              </p>
            </div>
            <span className="min-h-[30px] px-3 rounded-xl bg-[#981F35]/10 text-[#981F35] dark:text-[#E56B7F] text-xs font-bold inline-flex items-center shrink-0">
              {activeSurveysCount} Aktif
            </span>
          </div>

          {surveys.length === 0 ? (
            <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-8 text-center text-sm text-[#85858B] dark:text-[#A1A5B0]">
              Şu anda yayınlanmış anket bulunmuyor.
            </div>
          ) : (
            <div className="space-y-4">
              {surveys.map((survey) => {
                const isClosed = survey.status === 'closed';
                const chosenOptId = voterKey ? survey.voterChoices?.[voterKey] : undefined;
                const hasVoted = Boolean(
                  chosenOptId || (voterKey && survey.voterKeys?.includes(voterKey))
                );
                const totalVotes = survey.options.reduce((sum, opt) => sum + (opt.votes || 0), 0);

                return (
                  <article
                    key={survey.id}
                    className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              isClosed
                                ? 'bg-[#85858B]/15 text-[#5E5E64] dark:text-[#A1A5B0]'
                                : 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                            }`}
                          >
                            {isClosed ? 'Anket Tamamlandı' : 'Oylama Açık'}
                          </span>
                          <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                            {survey.createdAt} · {totalVotes} oy
                          </span>
                          {hasVoted && !isClosed && (
                            <span className="text-[11px] font-medium text-[#981F35] dark:text-[#E56B7F]">
                              · Farklı bir seçeneğe dokunarak oyunuzu değiştirebilirsiniz
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-base sm:text-lg font-bold text-[#202124] dark:text-[#F3F4F6]">
                          {survey.title}
                        </h4>
                        {survey.description && (
                          <p className="text-xs sm:text-sm text-[#85858B] dark:text-[#A1A5B0] leading-relaxed">
                            {survey.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {survey.options.map((opt) => {
                        const optVotes = opt.votes || 0;
                        const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                        const isMine = chosenOptId === opt.id;
                        const canVote = !isClosed && !isMine && Boolean(onVoteSurvey);

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={!canVote}
                            onClick={() => {
                              if (canVote) onVoteSurvey?.(survey.id, opt.id);
                            }}
                            className={`relative w-full overflow-hidden rounded-2xl border p-3.5 text-left transition-all ${
                              isMine
                                ? 'border-[#981F35] bg-[#981F35]/6 dark:bg-[#981F35]/15 cursor-default'
                                : canVote
                                ? 'border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:border-[#981F35]/50 cursor-pointer'
                                : 'border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] cursor-default'
                            }`}
                          >
                            {(hasVoted || isClosed) && (
                              <div
                                className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                  isMine
                                    ? 'bg-[#981F35]/14 dark:bg-[#981F35]/28'
                                    : 'bg-[#202124]/6 dark:bg-white/8'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            )}
                            <div className="relative z-10 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`text-sm font-semibold ${
                                    isMine
                                      ? 'text-[#981F35] dark:text-[#E56B7F]'
                                      : 'text-[#202124] dark:text-[#F3F4F6]'
                                  }`}
                                >
                                  {opt.text}
                                </span>
                                {isMine && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#981F35] text-white shrink-0">
                                    Oyunuz
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {hasVoted && !isClosed && !isMine && (
                                  <span className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                                    Oy Değiştir
                                  </span>
                                )}
                                {hasVoted || isClosed ? (
                                  <span className="font-mono text-xs font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                                    %{pct} ({optVotes})
                                  </span>
                                ) : (
                                  <span className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
                                    Oy Ver
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 12. KÖYÜN SORUNLARINI İLET */}
      {viewMode === 'detail' && activeTab === 'village-issues' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleVillageIssueSubmit}
            className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Köyün Sorunlarını İlet (Dernek Ekibi)
              </h3>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                Köyümüzdeki yol, su, aydınlatma, çevre veya altyapı sorunlarını Dernek Ekibimize iletin; ekip ilgili resmi birime yönlendirip takibini paylaşsın.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Sorun Kategorisi
                </label>
                <select
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                >
                  <option value="Yol & Altyapı">Yol & Altyapı</option>
                  <option value="Su & Kanalizasyon">Su & Kanalizasyon</option>
                  <option value="Elektrik & Aydınlatma">Elektrik & Aydınlatma</option>
                  <option value="Çevre & Temizlik">Çevre & Temizlik</option>
                  <option value="Okul, Cami & Ortak Alan">Okul, Cami & Ortak Alan</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Mahalle / Mevki
                </label>
                <input
                  type="text"
                  required
                  value={issueLocation}
                  onChange={(e) => setIssueLocation(e.target.value)}
                  placeholder="Örn: Şıhlı Merkez / Çeşme Yolu"
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                Sorun Başlığı
              </label>
              <input
                type="text"
                required
                value={issueTitle}
                onChange={(e) => setIssueTitle(e.target.value)}
                placeholder="Örn: Yayla yolu girişinde aydınlatma arızası"
                className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                Detaylı Açıklama
              </label>
              <textarea
                rows={4}
                required
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="Sorunun yerini, durumunu ve varsa aciliyetini açıklayın..."
                className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="min-h-[42px] px-3.5 rounded-xl border border-dashed border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] flex items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-2">
                  <ImagePlus className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                  <span>{issueImage ? 'Fotoğraf Eklendi (Değiştir)' : 'Fotoğraf Ekle (İsteğe Bağlı)'}</span>
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, setIssueImage)}
                  className="sr-only"
                />
              </label>
              {issueImage && (
                <div className="relative h-32 rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36]">
                  <SafeImage src={issueImage} alt="Sorun görseli" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setIssueImage('')}
                    aria-label="Fotoğrafı kaldır"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Dernek Ekibine İlet</span>
            </button>
          </form>

          <section className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                {isAdmin ? 'Tüm Köy Sorunu Bildirimleri' : 'İlettiğim Sorunlar'} ({visibleVillageIssues.length})
              </h3>
              {!isAdmin && (
                <span className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                  Yalnızca size görünür
                </span>
              )}
            </div>

            {visibleVillageIssues.length === 0 ? (
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Henüz iletilmiş bir köy sorunu kaydı bulunmuyor.
              </p>
            ) : (
              <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                {visibleVillageIssues.map((issue) => (
                  <div key={issue.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                        {issue.title}
                      </p>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                          issue.status === 'Çözüldü'
                            ? 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                            : issue.status === 'Resmi Birime İletildi'
                            ? 'bg-[#C4A46B]/20 text-[#8A6D3B] dark:text-[#E8CF9D]'
                            : 'bg-[#981F35]/12 text-[#981F35] dark:text-[#E56B7F]'
                        }`}
                      >
                        {issue.status}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-[#85858B] dark:text-[#A1A5B0]">
                      {issue.category} · {issue.location} · {issue.dateLabel}
                    </p>
                    <p className="text-xs text-[#202124]/85 dark:text-[#E5E7EB] leading-relaxed">
                      {issue.description}
                    </p>

                    {issue.image && (
                      <div className="h-32 rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36]">
                        <SafeImage src={issue.image} alt={issue.title} className="w-full h-full object-cover" />
                      </div>
                    )}

                    {issue.forwardedUnit && (
                      <div className="rounded-xl bg-[#C4A46B]/12 border border-[#C4A46B]/30 px-3 py-2 text-xs space-y-0.5">
                        <p className="font-bold text-[#202124] dark:text-[#F3F4F6]">
                          İletilen Resmi Birim: {issue.forwardedUnit}
                        </p>
                        {issue.forwardedNote && (
                          <p className="text-[#5E5E64] dark:text-[#A1A5B0]">{issue.forwardedNote}</p>
                        )}
                      </div>
                    )}

                    {onReplyVillageIssue && (
                      <ServiceReplyThread
                        replies={issue.replies}
                        onSendReply={(text) => onReplyVillageIssue(issue.id, text)}
                        placeholder="Dernek ekibine bu sorunla ilgili not yazın..."
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Lightbox Modal for Gallery Photos */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxPhoto(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[86vh] bg-white dark:bg-[#191B20] border border-transparent dark:border-[#2A2D36] rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                  {lightboxPhoto.album} · {lightboxPhoto.dateLabel} · {lightboxPhoto.photographer}
                </p>
                <h4 className="font-display text-base sm:text-lg font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                  {lightboxPhoto.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Kapat"
                className="min-h-[40px] px-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                <span>Kapat</span>
              </button>
            </div>
            <div className="overflow-y-auto">
              <div className="aspect-16/10 w-full bg-[#202124]">
                <SafeImage
                  src={lightboxPhoto.image}
                  alt={lightboxPhoto.title}
                  className="w-full h-full object-cover"
                  fallbackTitle={lightboxPhoto.title}
                />
              </div>
              {lightboxPhoto.caption && (
                <div className="p-5">
                  <p className="text-sm text-[#85858B] dark:text-[#A1A5B0]">{lightboxPhoto.caption}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Village Photo Modal */}
      {showPhotoModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md max-h-[88vh] bg-white dark:bg-[#191B20] border border-transparent dark:border-[#2A2D36] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Köyden Fotoğraf Paylaş
              </h3>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                aria-label="Kapat"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              id="gallery-photo-form"
              onSubmit={handlePhotoSubmit}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Fotoğraf Başlığı</label>
                <input
                  type="text"
                  required
                  value={photoTitle}
                  onChange={(e) => setPhotoTitle(e.target.value)}
                  placeholder="Örn: Yayla Yolunda Kar Manzarası"
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Albüm</label>
                <select
                  value={photoAlbum}
                  onChange={(e) => setPhotoAlbum(e.target.value as GalleryPhoto['album'])}
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                >
                  <option value="Yayla & Doğa">Yayla & Doğa</option>
                  <option value="Köy Meydanı">Köy Meydanı</option>
                  <option value="Etkinlikler">Etkinlikler</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Fotoğraf Seç / Yükle</label>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(HERO_MOUNTAIN_IMAGE)}
                    className={`min-h-[36px] rounded-xl border text-xs font-medium cursor-pointer ${
                      photoPreview === HERO_MOUNTAIN_IMAGE
                        ? 'border-[#981F35] text-[#981F35] dark:text-[#E56B7F] bg-[#981F35]/5'
                        : 'border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0]'
                    }`}
                  >
                    Vadi Karesi
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(CULTURE_BANNER_IMAGE)}
                    className={`min-h-[36px] rounded-xl border text-xs font-medium cursor-pointer ${
                      photoPreview === CULTURE_BANNER_IMAGE
                        ? 'border-[#981F35] text-[#981F35] dark:text-[#E56B7F] bg-[#981F35]/5'
                        : 'border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0]'
                    }`}
                  >
                    Köy Meydanı
                  </button>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, setPhotoPreview)}
                  className="block w-full text-xs text-[#85858B] dark:text-[#A1A5B0] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#F7F7F5] dark:file:bg-[#111215] file:text-[#202124] dark:file:text-[#F3F4F6] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Açıklama</label>
                <textarea
                  rows={2}
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="Fotoğraf hakkında kısa not..."
                  className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                />
              </div>
            </form>

            {/* Bottom Action Bar above mobile safe area */}
            <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#14161A] flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                form="gallery-photo-form"
                className="flex-1 min-h-[42px] rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold cursor-pointer"
              >
                Galeriye Ekle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Şikayet Et / Raporla Modalı */}
      {reportingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReportingTarget(null);
          }}
        >
          <div className="w-full sm:max-w-md max-h-[88vh] bg-white dark:bg-[#191B20] border border-transparent dark:border-[#2A2D36] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-xl">
            <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
              <div className="flex items-center gap-2">
                <Flag className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24]" />
                <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                  İçeriği Şikayet Et / Raporla
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportingTarget(null)}
                aria-label="Kapat"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3 text-xs space-y-1">
                <p className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                  {reportingTarget.targetAuthor} ({reportingTarget.targetType === 'post' ? 'Paylaşım' : 'Yorum'})
                </p>
                <p className="text-[#85858B] dark:text-[#A1A5B0] line-clamp-2">
                  “{reportingTarget.targetContent}”
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                  Şikayet Nedeni Seçin
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {['Uygunsuz İçerik', 'Hakaret / Taciz', 'Spam / Reklam', 'Yanıltıcı Bilgi'].map(
                    (reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setReportReason(reason)}
                        className={`min-h-[40px] px-3.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                          reportReason === reason
                            ? 'bg-[#981F35] border-[#981F35] text-white'
                            : 'bg-[#F7F7F5] dark:bg-[#111215] border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6]'
                        }`}
                      >
                        {reason}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Action Bar above mobile safe area */}
            <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#14161A] flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onReportContent({
                    targetType: reportingTarget.targetType,
                    targetId: reportingTarget.targetId,
                    postId: reportingTarget.postId,
                    targetAuthor: reportingTarget.targetAuthor,
                    targetContent: reportingTarget.targetContent,
                    reason: reportReason,
                  });
                  setReportingTarget(null);
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
              >
                Raporu Yönetime İlet
              </button>
              <button
                type="button"
                onClick={() => {
                  onBlockUser(reportingTarget.targetAuthor);
                  setReportingTarget(null);
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#191B20] border border-[#C9364B]/30 text-[#C9364B] text-xs font-semibold cursor-pointer"
              >
                Engelle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
