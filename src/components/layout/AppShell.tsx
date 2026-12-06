import type { ReactNode } from 'react';
import {
  Bell,
  Camera,
  Compass,
  Grid2x2,
  Home,
  LayoutDashboard,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
} from 'lucide-react';
import type { NavTab } from '../../types/sihli';
import { MEMBER_AVATAR_IMAGE } from '../../data/sihliData';
import { formatPersonName } from '../../utils/text';
import { buildSupportReportWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';
import { SafeImage, SihliCrestLogo, WhatsAppIcon } from '../ui/BrandMark';

interface AppShellProps {
  activeTab: NavTab;
  isDark: boolean;
  onToggleDark: () => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenPhotoShare: () => void;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenCart: () => void;
  unreadNotifications: number;
  unreadAnnouncements: number;
  cartCount: number;
  memberName: string;
  memberPhone?: string;
  memberAvatar?: string;
  supportWhatsappPhone?: string;
  isAdmin?: boolean;
  children: ReactNode;
}

const TAB_TITLES: Record<NavTab, string> = {
  home: 'Ana Sayfa',
  reservations: 'Rezervasyon',
  store: 'Store',
  announcements: 'Duyurular',
  services: 'Hizmetler Menüsü',
  profile: 'Profil',
  dashboard: 'Yönetici Paneli',
};

export function AppShell({
  activeTab,
  isDark,
  onToggleDark,
  onSelectTab,
  onOpenPhotoShare,
  onOpenSearch,
  onOpenNotifications,
  onOpenCart,
  unreadNotifications,
  unreadAnnouncements,
  cartCount,
  memberName,
  memberPhone,
  memberAvatar,
  supportWhatsappPhone,
  isAdmin = false,
  children,
}: AppShellProps) {
  if (activeTab === 'dashboard') {
    return <>{children}</>;
  }

  const avatarSrc = memberAvatar || MEMBER_AVATAR_IMAGE;
  const supportWhatsappUrl = buildWhatsAppUrl(
    supportWhatsappPhone,
    buildSupportReportWhatsAppMessage({
      fullName: formatPersonName(memberName),
      phone: memberPhone,
      statusLabel: isAdmin ? 'Yönetici' : 'Aktif Üye',
    })
  );

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] flex flex-col lg:flex-row">

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#191B20] border-r border-[#ECECEF] dark:border-[#2A2D36] px-4 py-6 justify-between z-30">
        <div className="space-y-7">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-3 px-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#981F35] rounded-xl cursor-pointer"
          >
            <SihliCrestLogo surface={isDark ? 'dark' : 'light'} className="w-10 h-10 shrink-0" />
            <span className="font-display text-[13px] font-bold tracking-tight text-[#202124] dark:text-[#F3F4F6] leading-snug">
              Şıhlı Yardımlaşma ve Dayanışma Derneği
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPhotoShare}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold px-4 py-2.5 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>Fotoğraf Paylaş</span>
          </button>

          <nav className="space-y-1" aria-label="Ana gezinme">
            <DesktopNavItem
              icon={<Home className="w-[18px] h-[18px]" />}
              label="Ana Sayfa"
              active={activeTab === 'home'}
              onClick={() => onSelectTab('home')}
            />
            <DesktopNavItem
              icon={<ShoppingBag className="w-[18px] h-[18px]" />}
              label="Store"
              active={activeTab === 'store'}
              count={cartCount > 0 ? cartCount : undefined}
              onClick={() => onSelectTab('store')}
            />
            <DesktopNavItem
              icon={<Compass className="w-[18px] h-[18px]" />}
              label="Hizmetler"
              active={activeTab === 'services'}
              onClick={() => onSelectTab('services')}
            />
            <DesktopNavItem
              icon={<User className="w-[18px] h-[18px]" />}
              label="Profil"
              active={activeTab === 'profile'}
              onClick={() => onSelectTab('profile')}
            />
          </nav>

          <div className="pt-4 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-1">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onSelectTab('dashboard')}
                className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LayoutDashboard className="w-[18px] h-[18px] text-[#981F35] dark:text-[#E56B7F] shrink-0" />
                <span>Yönetici Paneli</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDark}
              className="w-full min-h-[42px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-[#202124]/80 dark:text-[#D1D5DB] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                {isDark ? (
                  <Sun className="w-[17px] h-[17px] text-[#C4A46B]" />
                ) : (
                  <Moon className="w-[17px] h-[17px] text-[#85858B]" />
                )}
                <span>{isDark ? 'Aydınlık Mod' : 'Karanlık Mod'}</span>
              </span>
            </button>

            {supportWhatsappUrl && (
              <a
                href={supportWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-[#128C7E] dark:text-[#4ADE80] hover:bg-[#128C7E]/10 transition-colors"
              >
                <WhatsAppIcon className="w-[17px] h-[17px] shrink-0" />
                <span>Sorunu Bildir (WhatsApp)</span>
              </a>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECECEF] dark:border-[#2A2D36] flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
            <SafeImage
              src={avatarSrc}
              alt={memberName}
              className="w-full h-full object-cover"
              fallbackTitle={memberName[0]}
              fallbackSrc={MEMBER_AVATAR_IMAGE}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] break-words leading-snug">
              {formatPersonName(memberName)}
            </p>
            <p className="text-[11px] font-semibold mt-0.5 text-[#85858B] dark:text-[#A1A5B0]">
              {isAdmin ? (
                <span className="text-[#981F35] dark:text-[#E56B7F]">Yönetici · Tam Yetki</span>
              ) : (
                <span>Normal Üye · Şıhlı</span>
              )}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top App Header */}
        <header className="sticky top-0 z-30 bg-[#F7F7F5]/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-[#ECECEF] dark:border-[#2A2D36]">
          <div className="max-w-6xl mx-auto min-h-[54px] sm:h-14 px-2.5 sm:px-6 py-1 sm:py-0 flex items-center justify-between gap-1.5 sm:gap-4">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelectTab('home')}
                className="flex lg:hidden items-center gap-1.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#981F35] rounded-lg cursor-pointer"
                aria-label="Şıhlı Yardımlaşma ve Dayanışma Derneği Ana Sayfa"
              >
                <SihliCrestLogo surface={isDark ? 'dark' : 'light'} className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
                <span className="font-display text-[11px] sm:text-[12.5px] font-bold tracking-tight text-[#202124] dark:text-[#F3F4F6] leading-[1.18]">
                  Şıhlı Yardımlaşma ve Dayanışma Derneği
                </span>
              </button>
              <div className="hidden lg:flex items-center gap-2.5">
                <h1 className="font-display text-base font-semibold text-[#202124] dark:text-[#F3F4F6]">
                  {TAB_TITLES[activeTab]}
                </h1>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    isAdmin
                      ? 'bg-[#981F35]/10 text-[#981F35] dark:text-[#E56B7F]'
                      : 'bg-[#25865B]/10 text-[#25865B] dark:text-[#4ADE80]'
                  }`}
                >
                  {isAdmin ? 'Yönetici' : 'Normal Üye'}
                </span>
              </div>
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Global arama (Duyuru, paylaşım veya ürün ara)"
                className="h-9 w-8 sm:min-h-[44px] sm:min-w-0 sm:w-auto sm:px-3.5 rounded-xl bg-white/80 dark:bg-[#191B20] hover:bg-white dark:hover:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-center sm:justify-between gap-2.5 text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Search className="w-4 h-4 shrink-0 text-[#202124] dark:text-[#F3F4F6]" />
                  <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">
                    Duyuru, paylaşım veya ürün ara...
                  </span>
                </span>
                <kbd className="hidden md:inline-block font-mono text-[10px] text-[#85858B] dark:text-[#A1A5B0] bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] rounded px-1.5 py-0.5">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                aria-label={isDark ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
                className="h-9 w-8 sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#202124] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#191B20] transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-[17px] h-[17px] sm:w-[19px] sm:h-[19px] text-[#C4A46B]" />
                ) : (
                  <Moon className="w-[17px] h-[17px] sm:w-[19px] sm:h-[19px]" />
                )}
              </button>

              {supportWhatsappUrl && (
                <a
                  href={supportWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp ile Sorunu Bildir"
                  title="WhatsApp ile Sorunu Bildir"
                  className="h-9 w-8 sm:min-h-[44px] sm:w-auto sm:px-3 flex items-center justify-center gap-1.5 rounded-xl text-[#128C7E] dark:text-[#4ADE80] hover:bg-[#128C7E]/10 transition-colors shrink-0"
                >
                  <WhatsAppIcon className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] shrink-0" />
                  <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
                    Sorun Bildir
                  </span>
                </a>
              )}

              {cartCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label={`Sepet (${cartCount} ürün)`}
                  className="relative h-9 w-8 sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#202124] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#191B20] transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-[17px] h-[17px] sm:w-5 sm:h-5" />
                  <span className="absolute top-1 right-0.5 sm:top-1.5 sm:right-1.5 min-w-[15px] h-[15px] sm:min-w-[17px] sm:h-[17px] px-1 rounded-full bg-[#981F35] text-white text-[9px] sm:text-[10px] font-semibold tabular-nums flex items-center justify-center">
                    {cartCount}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label={`Bildirimler (${unreadNotifications} okunmamış)`}
                className="relative h-9 w-8 sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#202124] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#191B20] transition-colors cursor-pointer"
              >
                <Bell className="w-[17px] h-[17px] sm:w-5 sm:h-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1 right-0.5 sm:top-1.5 sm:right-1.5 min-w-[15px] h-[15px] sm:min-w-[17px] sm:h-[17px] px-1 rounded-full bg-[#981F35] text-white text-[9px] sm:text-[10px] font-semibold tabular-nums flex items-center justify-center">
                    {unreadNotifications}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('profile')}
                aria-label="Profilim"
                className="h-9 w-8 sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer"
              >
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border transition-colors ${
                    activeTab === 'profile'
                      ? 'border-[#981F35] ring-2 ring-[#981F35]/20'
                      : 'border-[#ECECEF] dark:border-[#2A2D36]'
                  }`}
                >
                  <SafeImage
                    src={avatarSrc}
                    alt={memberName}
                    className="w-full h-full object-cover"
                    fallbackTitle={memberName[0]}
                    fallbackSrc={MEMBER_AVATAR_IMAGE}
                  />
                </div>
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Alt Navigasyon Barının Altına Kadar Bulanık (Blur) Katman */}
      <div
        aria-hidden="true"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 pointer-events-none h-10 backdrop-blur-md bg-[#F7F7F5]/75 dark:bg-[#111215]/75"
      />

      {/* Refined Porcelain-Frosted Pill Navigation (Mobile - Exactly 5 Items) */}
      <nav
        aria-label="Alt navigasyon"
        className="lg:hidden fixed bottom-[calc(env(safe-area-inset-bottom,0px)+10px)] inset-x-3 z-40 pointer-events-none"
      >
        <div className="pointer-events-auto relative max-w-md mx-auto h-[58px] rounded-[28px] bg-white/95 dark:bg-[#191B20]/95 backdrop-blur-xl text-[#202124] dark:text-[#F3F4F6] border border-[#E5E5EA] dark:border-[#2A2D36] shadow-[0_10px_28px_rgba(32,33,36,0.10),0_2px_6px_rgba(32,33,36,0.04)] px-1.5 flex items-center">
          {/* Left Wing (1-Ana Sayfa, 2-Store) */}
          <div className="flex-1 basis-0 min-w-0 grid grid-cols-2 items-center h-full">
            <MobileDockItem
              icon={<Home className="w-[18px] h-[18px]" />}
              label="Ana Sayfa"
              active={activeTab === 'home'}
              onClick={() => onSelectTab('home')}
            />
            <MobileDockItem
              icon={<ShoppingBag className="w-[18px] h-[18px]" />}
              label="Store"
              active={activeTab === 'store'}
              badgeCount={cartCount}
              onClick={() => onSelectTab('store')}
            />
          </div>

          {/* Center (3-Paylaşım) */}
          <div className="relative shrink-0 w-[60px] h-full flex flex-col items-center justify-end pb-1">
            <button
              type="button"
              onClick={onOpenPhotoShare}
              aria-label="Fotoğraf Paylaş"
              className="group relative -mt-6 w-[48px] h-[48px] rounded-full bg-gradient-to-b from-[#B5243F] to-[#8C192E] hover:from-[#C9364B] hover:to-[#981F35] text-white ring-[3px] ring-[#F7F7F5] dark:ring-[#111215] shadow-[0_6px_16px_rgba(152,31,53,0.34)] flex items-center justify-center transition-transform duration-150 active:scale-95 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#981F35] cursor-pointer"
            >
              <Camera className="w-[19px] h-[19px]" />
            </button>
            <span className="text-[9px] font-bold tracking-tight text-[#981F35] dark:text-[#E56B7F] leading-none mt-1 whitespace-nowrap">
              Paylaş
            </span>
          </div>

          {/* Right Wing (4-Hizmetler, 5-Profil) */}
          <div className="flex-1 basis-0 min-w-0 grid grid-cols-2 items-center h-full">
            <MobileDockItem
              icon={<Grid2x2 className="w-[18px] h-[18px]" />}
              label="Hizmetler"
              active={activeTab === 'services'}
              onClick={() => onSelectTab('services')}
            />
            <MobileDockItem
              icon={<User className="w-[18px] h-[18px]" />}
              label="Profil"
              active={activeTab === 'profile'}
              onClick={() => onSelectTab('profile')}
            />
          </div>
        </div>
      </nav>
    </div>
  );
}

function DesktopNavItem({
  icon,
  label,
  active,
  count,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
        active
          ? 'bg-[#981F35]/8 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] font-semibold'
          : 'text-[#202124]/80 dark:text-[#D1D5DB] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] hover:text-[#202124] dark:hover:text-white'
      }`}
    >
      <span className="flex items-center gap-3 min-w-0">
        <span className={active ? 'text-[#981F35] dark:text-[#E56B7F]' : 'text-[#85858B] dark:text-[#A1A5B0]'}>
          {icon}
        </span>
        <span>{label}</span>
      </span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-xs font-mono tabular-nums text-[#981F35] dark:text-[#E56B7F] font-semibold">
          {count}
        </span>
      )}
    </button>
  );
}

function MobileDockItem({
  icon,
  label,
  active,
  badgeCount,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  badgeCount?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group relative w-full h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-all duration-150 active:scale-95 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#981F35] cursor-pointer ${
        active
          ? 'bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F]'
          : 'text-[#686A72] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E]'
      }`}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute top-1 w-1 h-1 rounded-full bg-[#981F35] dark:bg-[#E56B7F]"
        />
      )}

      <span className="relative flex items-center justify-center mt-0.5">
        {icon}
        {typeof badgeCount === 'number' && badgeCount > 0 && (
          <span className="absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-[#981F35] text-white ring-1 ring-white dark:ring-[#191B20] text-[8px] font-bold tabular-nums flex items-center justify-center">
            {badgeCount}
          </span>
        )}
      </span>

      <span
        className={`text-[9px] leading-none tracking-tight whitespace-nowrap ${
          active ? 'font-bold text-[#981F35] dark:text-[#E56B7F]' : 'font-medium text-[#686A72] dark:text-[#A1A5B0]'
        }`}
      >
        {label}
      </span>
    </button>
  );
}
