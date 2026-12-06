import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bus,
  CalendarHeart,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  Landmark,
  MapPin,
  Megaphone,
  MessageCircle,
  Music,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  Users,
  Youtube,
} from 'lucide-react';
import type {
  AdBannerItem,
  AnnouncementItem,
  CommunityPost,
  EventApplication,
  NavTab,
  PrayerLocationState,
  PromoSlide,
  ServicePanelTab,
  SocialMediaConfig,
  StoreProduct,
  YouTubeConfig,
} from '../../types/sihli';
import { HERO_MOUNTAIN_IMAGE, MEMBER_AVATAR_IMAGE } from '../../data/sihliData';
import { getPrayerTimesForLocation } from '../../data/turkeyLocations';
import {
  formatPersonName,
  sortAnnouncementsNewestFirst,
  sortSponsorsMainFirst,
} from '../../utils/text';
import { resolveYouTubePreview } from '../../utils/youtube';
import { AnnouncementCard } from '../announcements/AnnouncementCard';
import {
  FacebookIcon,
  InstagramIcon,
  MountainSilhouetteOverlay,
  SafeImage,
  TwitterXIcon,
} from '../ui/BrandMark';

const HERITAGE_REFLECTIONS = [
  {
    tag: 'Şıhlı Ruhu',
    text: 'Kökü Toroslar’da, gönlü bir olan hemşehrilerimizle dayanışma mirasımızı bugüne ve yarınlara taşıyoruz.',
  },
  {
    tag: 'İmece & Bereket',
    text: 'Taş fırından yükselen imece sıcaklığı, büyüklerimizin duası ve gençlerimizin emeğiyle bir aradayız.',
  },
  {
    tag: 'Sıla ve Gurbet',
    text: 'Sıla ile gurbet arasındaki gönül köprümüz; her paylaşım, her selam ve her destekle daha da güçlenir.',
  },
  {
    tag: 'Kültür Mirası',
    text: 'Yayla rüzgârında yankılanan türkümüzü, yöresel sözlüğümüzü ve köklü geleneklerimizi yaşatıyoruz.',
  },
  {
    tag: 'Birlik & Kardeşlik',
    text: 'Birlikte rahmet, paylaşmada bereket vardır; darda kalanın yanında, sevincin ortağıyız.',
  },
];

interface HomeViewProps {
  memberFirstName: string;
  memberFullName: string;
  slides: PromoSlide[];
  adBanners: AdBannerItem[];
  announcements: AnnouncementItem[];
  unreadAnnouncements?: number;
  readAnnouncementIds?: string[];
  eventApplications: EventApplication[];
  posts: CommunityPost[];
  blockedUsers?: string[];
  products: StoreProduct[];
  youtubeConfig: YouTubeConfig;
  socialMedia: SocialMediaConfig;
  prayerLocation: PrayerLocationState;
  onNavigate: (tab: NavTab, serviceTab?: ServicePanelTab) => void;
  onSelectAnnouncement: (item: AnnouncementItem) => void;
  onSelectSponsor: (sponsor: AdBannerItem) => void;
  onToggleLike: (postId: string) => void;
  onOpenPhotoShare: () => void;
}

export function HomeView({
  memberFirstName,
  memberFullName,
  slides,
  adBanners,
  announcements,
  unreadAnnouncements,
  readAnnouncementIds = [],
  eventApplications,
  posts,
  blockedUsers = [],
  products,
  youtubeConfig,
  socialMedia,
  prayerLocation,
  onNavigate,
  onSelectAnnouncement,
  onSelectSponsor,
  onToggleLike,
  onOpenPhotoShare,
}: HomeViewProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const safeSlideIdx = slides.length > 0 ? slideIdx % slides.length : 0;
  const currentSlide = slides[safeSlideIdx];
  const currentReflection = HERITAGE_REFLECTIONS[quoteIdx % HERITAGE_REFLECTIONS.length];

  useEffect(() => {
    const clockTimer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length, safeSlideIdx]);

  const publishedAnnouncements = sortAnnouncementsNewestFirst(
    announcements.filter((a) => a.published && a.approvalStatus === 'approved')
  );
  const unreadCount =
    typeof unreadAnnouncements === 'number'
      ? unreadAnnouncements
      : publishedAnnouncements.filter((a) => !readAnnouncementIds.includes(a.id)).length;
  const livePrayerRows = getPrayerTimesForLocation(
    prayerLocation.province,
    prayerLocation.district,
    now
  );
  const nextPrayer = livePrayerRows.find((p) => p.isNext) || livePrayerRows[0];
  const approvedPosts = posts.filter(
    (p) =>
      (!p.approvalStatus || p.approvalStatus === 'approved') &&
      !blockedUsers.includes(p.authorName)
  );
  const featuredPost = approvedPosts[0];
  const hasChannelLink = Boolean(youtubeConfig.channelUrl.trim());
  const ytPreview = resolveYouTubePreview(youtubeConfig.channelUrl, youtubeConfig.videoUrl);
  const hasAnyYouTubeLink = hasChannelLink || Boolean(youtubeConfig.videoUrl.trim()) || Boolean(ytPreview.embedUrl);
  const channelButtonUrl =
    youtubeConfig.channelUrl.trim() || youtubeConfig.videoUrl.trim() || ytPreview.channelUrl;
  const formattedFirstName = formatPersonName(memberFirstName);
  const sortedSponsors = sortSponsorsMainFirst(adBanners);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Welcome Hero Banner + Köklerden Gelen Miras */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#8E1B30] via-[#751426] to-[#520D1A] text-white shadow-sm">
        <div className="absolute inset-0 pointer-events-none">
          <SafeImage
            src={HERO_MOUNTAIN_IMAGE}
            alt="Şıhlı dağ manzarası"
            className="w-full h-full object-cover opacity-30 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#520D1A]/95 via-[#751426]/82 to-[#8E1B30]/50" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_14%,rgba(196,164,107,0.22),transparent_52%)]" />
        </div>

        <MountainSilhouetteOverlay className="absolute bottom-0 inset-x-0 h-16 sm:h-24 text-[#340710] pointer-events-none" />

        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5 space-y-3.5">
          {/* Eyebrow + Top-Right Icon-Only Duyurular */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E8CF9D] tracking-wide min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#C4A46B] shrink-0" />
              <span className="leading-snug">Köklerden gelen miras · {currentReflection.tag}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('announcements')}
              aria-label={
                unreadCount > 0 ? `Okunmamış Duyurular (${unreadCount})` : 'Duyurular'
              }
              title="Duyurular"
              className="relative h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white inline-flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer shrink-0"
            >
              <Megaphone className="w-4 h-4 text-[#E8CF9D]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-white text-[#981F35] font-mono text-[9px] font-bold tabular-nums flex items-center justify-center shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* Greeting + Icon-Only Social Links + Side-by-Side Compact Actions */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-tight text-balance">
                  Hoşgeldin, {formattedFirstName}
                </h2>
                <p className="text-xs sm:text-sm text-white/80 mt-0.5">
                  Şıhlıya dair her şey cebinizde olacak.
                </p>
              </div>
              <div className="flex md:hidden items-center gap-1.5 shrink-0 pt-0.5">
                <a
                  href={socialMedia.twitterUrl?.trim() || '#'}
                  target={socialMedia.twitterUrl?.trim() ? '_blank' : undefined}
                  rel={socialMedia.twitterUrl?.trim() ? 'noreferrer' : undefined}
                  aria-label="Dernek Twitter / X Hesabı"
                  title="Twitter / X"
                  className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-xs transition-colors ${
                    socialMedia.twitterUrl?.trim()
                      ? 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                      : 'bg-white/10 border-white/10 text-white/40 pointer-events-none'
                  }`}
                >
                  <TwitterXIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={socialMedia.instagramUrl?.trim() || '#'}
                  target={socialMedia.instagramUrl?.trim() ? '_blank' : undefined}
                  rel={socialMedia.instagramUrl?.trim() ? 'noreferrer' : undefined}
                  aria-label="Dernek Instagram Hesabı"
                  title="Instagram"
                  className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-xs transition-colors ${
                    socialMedia.instagramUrl?.trim()
                      ? 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                      : 'bg-white/10 border-white/10 text-white/40 pointer-events-none'
                  }`}
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={socialMedia.facebookUrl?.trim() || '#'}
                  target={socialMedia.facebookUrl?.trim() ? '_blank' : undefined}
                  rel={socialMedia.facebookUrl?.trim() ? 'noreferrer' : undefined}
                  aria-label="Dernek Facebook Hesabı"
                  title="Facebook"
                  className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-xs transition-colors ${
                    socialMedia.facebookUrl?.trim()
                      ? 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                      : 'bg-white/10 border-white/10 text-white/40 pointer-events-none'
                  }`}
                >
                  <FacebookIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="hidden md:flex items-center gap-1.5 mr-1">
                <a
                  href={socialMedia.twitterUrl?.trim() || '#'}
                  target={socialMedia.twitterUrl?.trim() ? '_blank' : undefined}
                  rel={socialMedia.twitterUrl?.trim() ? 'noreferrer' : undefined}
                  aria-label="Dernek Twitter / X Hesabı"
                  title="Twitter / X"
                  className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-xs transition-colors ${
                    socialMedia.twitterUrl?.trim()
                      ? 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                      : 'bg-white/10 border-white/10 text-white/40 pointer-events-none'
                  }`}
                >
                  <TwitterXIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={socialMedia.instagramUrl?.trim() || '#'}
                  target={socialMedia.instagramUrl?.trim() ? '_blank' : undefined}
                  rel={socialMedia.instagramUrl?.trim() ? 'noreferrer' : undefined}
                  aria-label="Dernek Instagram Hesabı"
                  title="Instagram"
                  className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-xs transition-colors ${
                    socialMedia.instagramUrl?.trim()
                      ? 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                      : 'bg-white/10 border-white/10 text-white/40 pointer-events-none'
                  }`}
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={socialMedia.facebookUrl?.trim() || '#'}
                  target={socialMedia.facebookUrl?.trim() ? '_blank' : undefined}
                  rel={socialMedia.facebookUrl?.trim() ? 'noreferrer' : undefined}
                  aria-label="Dernek Facebook Hesabı"
                  title="Facebook"
                  className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-xs transition-colors ${
                    socialMedia.facebookUrl?.trim()
                      ? 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                      : 'bg-white/10 border-white/10 text-white/40 pointer-events-none'
                  }`}
                >
                  <FacebookIcon className="w-3.5 h-3.5" />
                </a>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="h-7 sm:h-8 px-2.5 rounded-lg bg-white text-[#981F35] text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 shadow-xs hover:bg-[#F7F7F5] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Hizmetlere Git</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services', 'prayer')}
                className="h-7 sm:h-8 px-2.5 rounded-lg bg-black/25 hover:bg-black/35 text-white text-[11px] sm:text-xs font-medium border border-white/15 backdrop-blur-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap min-w-0"
              >
                <Clock className="w-3.5 h-3.5 text-[#C4A46B] shrink-0" />
                <span className="tabular-nums">
                  {nextPrayer.name} {nextPrayer.time} · {prayerLocation.district}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive Heritage Quote & Quick Cultural Links */}
          <div className="rounded-xl bg-black/20 border border-white/10 backdrop-blur-xs px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-white/90 leading-relaxed">
              “{currentReflection.text}”
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setQuoteIdx((prev) => (prev + 1) % HERITAGE_REFLECTIONS.length)}
                title="Başka bir miras sözü göster"
                className="h-7 px-2 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3 text-[#C4A46B]" />
                <span>Söz Değiştir</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services', 'culture')}
                className="h-7 px-2 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Music className="w-3 h-3 text-[#C4A46B]" />
                <span>Kültür</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services', 'about')}
                className="h-7 px-2 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3 h-3 text-[#C4A46B]" />
                <span>Hakkında</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 1.5 YouTube Kanal & Video Önizleme Alanı (Sadece Önizleme) */}
      <section
        aria-labelledby="youtube-preview-heading"
        className="bg-white dark:bg-[#191B20] rounded-2xl sm:rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#DC2626]/10 dark:bg-[#DC2626]/20 text-[#DC2626] flex items-center justify-center shrink-0">
              <Youtube className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-[#DC2626] uppercase tracking-wider leading-none">
                YouTube Kanalı
              </p>
              <h3
                id="youtube-preview-heading"
                className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] truncate mt-0.5"
              >
                {youtubeConfig.title?.trim() || 'YouTube Kanalı'}
              </h3>
            </div>
          </div>

          {hasAnyYouTubeLink && (
            <a
              href={channelButtonUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Kanala Git</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="bg-[#111215] aspect-16/9 max-h-[240px] sm:max-h-[300px] w-full relative overflow-hidden">
          {ytPreview.embedUrl ? (
            <iframe
              src={ytPreview.embedUrl}
              title={youtubeConfig.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <div className="w-full h-full relative flex flex-col items-center justify-center p-5 text-center text-white">
              <SafeImage
                src={HERO_MOUNTAIN_IMAGE}
                alt="YouTube kanal önizlemesi"
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="relative z-10 flex flex-col items-center gap-2 max-w-md">
                <div
                  aria-hidden="true"
                  className="w-11 h-11 rounded-full bg-[#DC2626]/90 text-white flex items-center justify-center shadow-lg"
                >
                  <Play className="w-5 h-5 ml-0.5 fill-white" />
                </div>
                <p className="font-display text-sm font-bold">
                  {hasAnyYouTubeLink
                    ? 'YouTube Video Önizlemesi Hazırlanıyor'
                    : 'Henüz YouTube Bağlantısı Eklenmedi'}
                </p>
                <p className="text-xs text-white/80 leading-relaxed">
                  {hasAnyYouTubeLink
                    ? 'Dernek yönetimi tarafından öne çıkan video bağlantısı eklendiğinde yayın burada oynatılacaktır.'
                    : 'Dernek yönetimi YouTube kanal veya video bağlantısı paylaştığında önizleme burada görüntülenecektir.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Tanıtım & Story Slider */}
      {currentSlide && (
        <section aria-label="Tanıtım ve Hikayeler" className="bg-white dark:bg-[#191B20] rounded-2xl sm:rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden">
          <div className="relative aspect-[16/7.5] sm:aspect-[16/4.8] max-h-[210px] w-full overflow-hidden">
            <SafeImage
              src={currentSlide.image}
              alt={currentSlide.title}
              className="w-full h-full object-cover"
              fallbackTitle={currentSlide.title}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
              <p className="text-[11px] font-semibold text-[#C4A46B]">{currentSlide.kicker}</p>
              <h3 className="font-display text-base sm:text-lg font-bold mt-0.5 leading-snug">
                {currentSlide.title}
              </h3>
              <p className="text-xs text-white/85 mt-1 line-clamp-2 max-w-2xl leading-relaxed">
                {currentSlide.subtitle}
              </p>
            </div>
          </div>

          <div className="px-4 py-2.5 flex items-center justify-between gap-3 border-t border-[#ECECEF] dark:border-[#2A2D36]">
            <button
              type="button"
              onClick={() => onNavigate(currentSlide.targetTab)}
              className="h-8 inline-flex items-center gap-1.5 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:text-[#681525] cursor-pointer whitespace-nowrap"
            >
              <span>{currentSlide.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="hidden sm:flex items-center gap-1.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`${idx + 1}. slayta git`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeSlideIdx ? 'w-5 bg-[#981F35]' : 'w-1.5 bg-[#ECECEF] dark:bg-[#2A2D36] hover:bg-[#85858B]/40'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Önceki slayt"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                  className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono tabular-nums text-[#85858B] dark:text-[#A1A5B0] px-1">
                  {safeSlideIdx + 1}/{slides.length}
                </span>
                <button
                  type="button"
                  aria-label="Sonraki slayt"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                  className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Hizmetler & Köy Yaşamı Kısayolları */}
      <section aria-labelledby="services-shortcuts-heading">
        <div className="flex items-center justify-between mb-2.5">
          <h3 id="services-shortcuts-heading" className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
            Hizmetler & Günlük Yaşam
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer"
          >
            Tüm Hizmetler
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          <ServiceShortcutCard
            icon={<Megaphone className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />}
            title="Duyurular"
            subtitle={
              unreadCount > 0
                ? `${unreadCount} okunmamış · ${publishedAnnouncements.length} duyuru`
                : `${publishedAnnouncements.length} duyuru · Tümü okundu`
            }
            onClick={() => onNavigate('announcements')}
          />
          <ServiceShortcutCard
            icon={<CalendarHeart className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />}
            title="Rezerve"
            subtitle="Düğün, İş & Gönüllülük"
            onClick={() => onNavigate('services', 'reservations')}
          />
          <ServiceShortcutCard
            icon={<Clock className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />}
            title="Namaz Vakitleri"
            subtitle={`81 İl & İlçe · ${nextPrayer.name} ${nextPrayer.time}`}
            onClick={() => onNavigate('services', 'prayer')}
          />
          <ServiceShortcutCard
            icon={<Bus className="w-4 h-4 text-[#25865B] dark:text-[#4ADE80]" />}
            title="405 & Dolmuşlar"
            subtitle="ABB 405 · Kanal & Tekir Durağı"
            onClick={() => onNavigate('services', 'transport')}
          />
          <ServiceShortcutCard
            icon={<Camera className="w-4 h-4 text-[#202124] dark:text-[#F3F4F6]" />}
            title="Köy Galerisi"
            subtitle="Köyden Fotoğraf Paylaş"
            onClick={() => onNavigate('services', 'gallery')}
          />
          <ServiceShortcutCard
            icon={<Users className="w-4 h-4 text-[#C9364B] dark:text-[#F87171]" />}
            title="Hakkında"
            subtitle="Dernek Bilgisi & Yönetim"
            onClick={() => onNavigate('services', 'about')}
          />
          <ServiceShortcutCard
            icon={<BookOpen className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />}
            title="Sözlük"
            subtitle="Yöresel Kelimeler & Deyimler"
            onClick={() => onNavigate('services', 'dictionary')}
          />
          <ServiceShortcutCard
            icon={<Landmark className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />}
            title="Resmi Kurumlar"
            subtitle="Belediye, Kaymakamlık & Valilik"
            onClick={() => onNavigate('services', 'officials')}
          />
        </div>
      </section>

      {/* 5. Sponsorlu Reklam Alanları (Ana Sponsor En Üstte) */}
      <section aria-labelledby="ad-spaces-heading" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 id="ad-spaces-heading" className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
            Sponsorlu Reklam Alanları
          </h3>
          <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">Detay için reklama dokunun</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sortedSponsors.map((ad) => (
            <button
              key={ad.id}
              type="button"
              onClick={() => onSelectSponsor(ad)}
              className={`group relative overflow-hidden rounded-2xl text-left bg-[#1A1B1F] text-white min-h-[155px] flex flex-col justify-between p-4 transition-all active:scale-[0.99] cursor-pointer ${
                ad.isMainSponsor
                  ? 'border-2 border-[#C4A46B] shadow-md hover:border-[#E8CF9D]'
                  : 'border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/60'
              }`}
            >
              {/* Background Image + Gradient Scrim */}
              <div className="absolute inset-0 pointer-events-none">
                <SafeImage
                  src={ad.backgroundImage || HERO_MOUNTAIN_IMAGE}
                  alt={ad.sponsorName}
                  className="w-full h-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/65 to-black/45" />
              </div>

              <div className="relative z-10 flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {ad.logoImage && (
                    <div className="w-9 h-9 rounded-lg bg-white p-1 shrink-0 overflow-hidden shadow-sm">
                      <SafeImage
                        src={ad.logoImage}
                        alt={`${ad.sponsorName} logosu`}
                        className="w-full h-full object-contain"
                        fallbackTitle={ad.sponsorName[0]}
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ad.isMainSponsor && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C4A46B] text-[#1A1B1F] text-[9px] font-extrabold uppercase tracking-wider shrink-0">
                          <Star className="w-2.5 h-2.5 fill-[#1A1B1F]" />
                          <span>ANA SPONSOR</span>
                        </span>
                      )}
                      <p className="text-[10px] font-semibold text-[#C4A46B] truncate">
                        {ad.slotLabel} · {ad.sector}
                      </p>
                    </div>
                    <p className="font-display text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                      {ad.sponsorName}
                    </p>
                  </div>
                </div>
                <Megaphone className="w-4 h-4 text-[#C4A46B] shrink-0 mt-0.5" />
              </div>

              <div className="relative z-10 space-y-1 my-2">
                <h4 className="font-display text-sm font-bold leading-snug">{ad.headline}</h4>
                <p className="text-[11px] text-white/80 line-clamp-2 leading-relaxed">{ad.description}</p>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                <span className="inline-flex items-center gap-1 text-[11px] text-white/75 truncate">
                  <MapPin className="w-3 h-3 text-[#C4A46B] shrink-0" />
                  <span className="truncate">{ad.location}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#202124] text-[11px] font-semibold shrink-0">
                  <span>{ad.ctaLabel}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6. Compact 2-Column Store Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
              Şıhlı Store’dan Seçkiler
            </h3>
            <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
              Tüm gelirler dernek ve öğrenci burs fonuna aktarılır
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer whitespace-nowrap"
          >
            Store’a Git
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {products.slice(0, 4).map((product) => (
            <div
              key={product.id}
              className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className={`aspect-[4/2.7] w-full overflow-hidden ${product.accentTone}`}>
                  {product.image ? (
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      fallbackTitle={product.name}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-2.5 text-center">
                      <Sparkles className="w-5 h-5 text-[#981F35] mb-1" />
                      <span className="font-display text-xs font-semibold text-[#202124]">
                        {product.category}
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-2.5 sm:p-3">
                  <p className="text-[10px] font-medium text-[#85858B] dark:text-[#A1A5B0] truncate">{product.category}</p>
                  <h4 className="font-display text-xs sm:text-sm font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5 line-clamp-1">
                    {product.name}
                  </h4>
                  <p className="font-mono text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] tabular-nums mt-0.5">
                    {product.price} TL
                  </p>
                </div>
              </div>

              <div className="px-2.5 pb-2.5 sm:px-3 sm:pb-3">
                <button
                  type="button"
                  onClick={() => onNavigate('store')}
                  className="w-full h-8 rounded-lg bg-[#981F35] hover:bg-[#681525] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Hemen Al+
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Desktop 2-Column Split: Topluluktan Kareler + Güncel Duyurular */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-3">
          {featuredPost && (
            <section className="bg-white dark:bg-[#191B20] rounded-2xl sm:rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {featuredPost.authorAvatar && (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
                      <SafeImage
                        src={featuredPost.authorAvatar}
                        alt={featuredPost.authorName}
                        className="w-full h-full object-cover"
                        fallbackTitle={featuredPost.authorName[0]}
                        fallbackSrc={MEMBER_AVATAR_IMAGE}
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6] truncate">
                      Topluluktan Kareler
                    </h3>
                    <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] truncate">
                      {featuredPost.authorName} · {featuredPost.authorLocation} · {featuredPost.createdAt}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenPhotoShare}
                  className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer shrink-0"
                >
                  Fotoğraf Paylaş
                </button>
              </div>

              <p className="text-xs sm:text-sm text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">{featuredPost.content}</p>

              {featuredPost.image && (
                <div className="aspect-[16/8] max-h-[220px] rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36]">
                  <SafeImage
                    src={featuredPost.image}
                    alt={featuredPost.content.slice(0, 48)}
                    className="w-full h-full object-cover"
                    fallbackTitle="Topluluk Paylaşımı"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#ECECEF] dark:border-[#2A2D36]">
                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => onToggleLike(featuredPost.id)}
                    className={`h-8 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                      featuredPost.likedByMe ? 'text-[#981F35] dark:text-[#E56B7F]' : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${featuredPost.likedByMe ? 'fill-[#981F35] dark:fill-[#E56B7F]' : ''}`} />
                    <span className="tabular-nums">{featuredPost.likes} Beğeni</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('services', 'community')}
                    className="h-8 inline-flex items-center gap-1.5 text-xs font-medium text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{featuredPost.comments.length} Yorum</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('services', 'community')}
                  className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:text-[#981F35] dark:hover:text-[#E56B7F] cursor-pointer"
                >
                  Tüm Akış
                </button>
              </div>
            </section>
          )}
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
              Güncel Duyurular
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('announcements')}
              className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer"
            >
              Tümü ({publishedAnnouncements.length})
            </button>
          </div>

          <div className="space-y-2.5">
            {publishedAnnouncements.slice(0, 3).map((item) => {
              const approvedCount = eventApplications.filter(
                (a) => a.eventId === item.id && a.status === 'approved'
              ).length;
              const myApp = eventApplications.find(
                (a) =>
                  a.eventId === item.id &&
                  a.applicantName.toLowerCase() === memberFullName.toLowerCase()
              );
              return (
                <AnnouncementCard
                  key={item.id}
                  item={item}
                  approvedCount={approvedCount}
                  myApplication={myApp}
                  isRead={readAnnouncementIds.includes(item.id)}
                  onSelect={onSelectAnnouncement}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* 8. Değerli Sponsorlarımız */}
      <section className="bg-white dark:bg-[#191B20] rounded-2xl sm:rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
            Değerli Sponsorlarımız
          </h3>
          <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
            Sponsor bilgilerini görüntülemek için karta dokunun
          </span>
        </div>
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {sortedSponsors.map((sponsor) => (
              <button
                key={sponsor.id}
                type="button"
                onClick={() => onSelectSponsor(sponsor)}
                className={`text-left rounded-xl px-3 py-2.5 flex items-center gap-2.5 transition-colors cursor-pointer ${
                  sponsor.isMainSponsor
                    ? 'bg-[#C4A46B]/14 dark:bg-[#C4A46B]/18 border-2 border-[#C4A46B] hover:bg-[#C4A46B]/22'
                    : 'bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF]/60 dark:hover:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36]'
                }`}
              >
                {sponsor.logoImage ? (
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#ECECEF] dark:border-[#2A2D36] p-1 shrink-0 overflow-hidden">
                    <SafeImage
                      src={sponsor.logoImage}
                      alt={sponsor.sponsorName}
                      className="w-full h-full object-contain"
                      fallbackTitle={sponsor.sponsorName[0]}
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-[#981F35]/10 text-[#981F35] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {sponsor.isMainSponsor && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#C4A46B] text-[#1A1B1F] text-[9px] font-extrabold uppercase tracking-wider mb-0.5">
                      <Star className="w-2.5 h-2.5 fill-[#1A1B1F]" />
                      <span>ANA SPONSOR</span>
                    </span>
                  )}
                  <span className="font-display text-xs font-bold text-[#202124] dark:text-[#F3F4F6] block break-words leading-snug">
                    {sponsor.sponsorName}
                  </span>
                  <span className="text-[10px] text-[#85858B] dark:text-[#A1A5B0] block mt-0.5 break-words">
                    {sponsor.sector}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function ServiceShortcutCard({
  icon,
  title,
  subtitle,
  onClick,
  className = '',
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[68px] text-left rounded-2xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/35 p-2.5 sm:p-3 transition-all active:scale-[0.98] cursor-pointer flex flex-col justify-between ${className}`}
    >
      <div className="w-7 h-7 rounded-lg bg-[#F7F7F5] dark:bg-[#111215] flex items-center justify-center mb-1.5">
        {icon}
      </div>
      <div>
        <p className="font-display text-xs font-bold text-[#202124] dark:text-[#F3F4F6] leading-tight">
          {title}
        </p>
        <p className="text-[10px] text-[#85858B] dark:text-[#A1A5B0] mt-0.5 truncate">{subtitle}</p>
      </div>
    </button>
  );
}
