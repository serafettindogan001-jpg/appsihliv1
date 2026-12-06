import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bell,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  HandHeart,
  KeyRound,
  LogOut,
  MapPin,
  Moon,
  Package,
  ShieldCheck,
  Smartphone,
  Sun,
  Ticket,
  Trash2,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import type { EventApplication, OrderRecord, VolunteerApplication } from '../../types/sihli';
import { MEMBER_AVATAR_IMAGE } from '../../data/sihliData';
import { formatPersonName } from '../../utils/text';
import { usePWAInstall } from '../../utils/mobileSystem';
import {
  dispatchPhoneNotification,
  getPhoneNotificationPermission,
  requestPhoneNotificationPermission,
  type PhoneNotificationPermission,
} from '../../utils/phoneNotifications';
import { SafeImage, WhatsAppIcon } from '../ui/BrandMark';
import { PrivacyKvkkModal } from '../modals/PrivacyKvkkModal';
import { buildSupportReportWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';

interface ProfileViewProps {
  memberName: string;
  memberPhone: string;
  memberNeighborhood: string;
  memberVillageAddress?: string;
  memberAdanaAddress?: string;
  memberStatus: 'Aktif' | 'Onaylandı' | 'Onay Bekliyor';
  memberAvatar?: string;
  supportWhatsappPhone?: string;
  isAdmin: boolean;
  isDark: boolean;
  onToggleDark: () => void;
  notificationsEnabled?: boolean;
  onToggleNotificationsEnabled?: () => void;
  orders: OrderRecord[];
  eventApplications: EventApplication[];
  volunteers?: VolunteerApplication[];
  blockedUsers: string[];
  onUnblockUser: (authorName: string) => void;
  onUpdateProfile: (
    name: string,
    phone: string,
    villageAddress: string,
    adanaAddress: string
  ) => void;
  onUpdatePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }> | { ok: boolean; message: string };
  onDeleteAccount: () => void;
  onUpdateAvatar: (avatarUrl: string) => void;
  onLogout: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileView({
  memberName,
  memberPhone,
  memberNeighborhood,
  memberVillageAddress,
  memberAdanaAddress,
  memberStatus,
  memberAvatar,
  supportWhatsappPhone,
  isAdmin,
  isDark,
  onToggleDark,
  notificationsEnabled = true,
  onToggleNotificationsEnabled,
  orders,
  eventApplications,
  volunteers = [],
  blockedUsers,
  onUnblockUser,
  onUpdateProfile,
  onUpdatePassword,
  onDeleteAccount,
  onUpdateAvatar,
  onLogout,
  onNotify,
}: ProfileViewProps) {
  const [name, setName] = useState(memberName);
  const [phone, setPhone] = useState(memberPhone);
  const [villageAddress, setVillageAddress] = useState(
    memberVillageAddress || memberNeighborhood
  );
  const [adanaAddress, setAdanaAddress] = useState(
    memberAdanaAddress || 'Seyhan / Adana'
  );
  const [notifPerm, setNotifPerm] = useState<PhoneNotificationPermission>(() =>
    getPhoneNotificationPermission()
  );
  const [showIOSInstallGuide, setShowIOSInstallGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [isEditingInfo, setIsEditingInfo] = useState(false);

  // Password update state
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Privacy & Account deletion state
  const [kvkkOpen, setKvkkOpen] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);

  const handleStartEdit = () => {
    setName(memberName);
    setPhone(memberPhone);
    setVillageAddress(memberVillageAddress || memberNeighborhood);
    setAdanaAddress(memberAdanaAddress || 'Seyhan / Adana');
    setIsEditingInfo(true);
  };

  const handleCancelEdit = () => {
    setName(memberName);
    setPhone(memberPhone);
    setVillageAddress(memberVillageAddress || memberNeighborhood);
    setAdanaAddress(memberAdanaAddress || 'Seyhan / Adana');
    setIsEditingInfo(false);
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      onNotify('Lütfen geçerli bir ad soyad girin.');
      return;
    }
    onUpdateProfile(
      formatPersonName(name),
      phone.trim(),
      villageAddress.trim(),
      adanaAddress.trim()
    );
    setIsEditingInfo(false);
    onNotify('Profil ve ikametgah bilgileriniz güncellendi.');
  };

  const handleSavePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!currentPassword.trim()) {
      setPasswordFeedback({ type: 'error', text: 'Mevcut şifrenizi girmelisiniz.' });
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordFeedback({ type: 'error', text: 'Yeni şifreniz en az 6 karakter olmalıdır.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({ type: 'error', text: 'Yeni şifreler birbiriyle eşleşmiyor.' });
      return;
    }
    const result = await onUpdatePassword(currentPassword.trim(), newPassword.trim());
    if (!result.ok) {
      setPasswordFeedback({ type: 'error', text: result.message });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setIsEditingPassword(false);
    onNotify(result.message);
  };

  const handleAvatarUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateAvatar(reader.result);
        onNotify('Profil fotoğrafınız güncellendi.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Top Member Summary */}
      <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <label className="relative w-16 h-16 rounded-2xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] shrink-0 cursor-pointer group">
            <SafeImage
              src={memberAvatar || MEMBER_AVATAR_IMAGE}
              alt={memberName}
              className="w-full h-full object-cover"
              fallbackTitle={memberName[0]}
              fallbackSrc={MEMBER_AVATAR_IMAGE}
            />
            <span className="absolute inset-x-0 bottom-0 h-5 bg-black/60 text-white text-[10px] font-semibold flex items-center justify-center gap-1 group-hover:bg-[#981F35] transition-colors">
              <Camera className="w-3 h-3" />
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              aria-label="Profil fotoğrafını değiştir"
              className="sr-only"
            />
          </label>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#202124] dark:text-[#F3F4F6] break-words leading-snug">
                {formatPersonName(memberName)}
              </h2>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  isAdmin
                    ? 'bg-[#981F35] text-white'
                    : 'bg-[#25865B]/12 text-[#25865B] dark:text-[#4ADE80]'
                }`}
              >
                {isAdmin ? 'Dernek Yöneticisi · Tam Yetki' : 'Normal Üye · Standart Erişim'}
              </span>
            </div>
            <p
              className={`text-xs font-semibold mt-1 flex items-center gap-1.5 ${
                memberStatus === 'Aktif' || memberStatus === 'Onaylandı'
                  ? 'text-[#25865B] dark:text-[#4ADE80]'
                  : 'text-[#981F35] dark:text-[#E56B7F]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {memberStatus === 'Aktif' || memberStatus === 'Onaylandı'
                  ? 'Onaylı Üyelik'
                  : 'Yönetici Onayı Bekliyor'}
              </span>
            </p>
            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-1 break-words leading-relaxed">
              {villageAddress} · <span className="font-mono tabular-nums">{memberPhone}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
          <span>Çıkış Yap</span>
        </button>
      </section>

      {/* Personal Info & Orders Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#981F35] dark:text-[#E56B7F]" />
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Kişisel & İkametgah Bilgileri
              </h3>
            </div>
            {!isEditingInfo && (
              <button
                type="button"
                onClick={handleStartEdit}
                className="min-h-[36px] px-3 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] hover:bg-[#981F35] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Bilgilerimi Düzenle</span>
              </button>
            )}
          </div>

          {!isEditingInfo ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0]">Ad Soyad</p>
                <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] mt-0.5 break-words">
                  {formatPersonName(memberName)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0]">Telefon Numarası</p>
                <p className="text-sm font-mono font-semibold tabular-nums text-[#202124] dark:text-[#F3F4F6] mt-0.5 break-words">
                  {memberPhone}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0]">Köy İkametgahı</p>
                <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] mt-0.5">
                  {memberVillageAddress || memberNeighborhood}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0]">Adana İkametgahı</p>
                <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] mt-0.5">
                  {memberAdanaAddress || 'Seyhan / Adana'}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Telefon Numarası
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm font-mono tabular-nums text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Köy İkametgahı
                </label>
                <input
                  type="text"
                  required
                  value={villageAddress}
                  onChange={(e) => setVillageAddress(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Adana İkametgahı
                </label>
                <input
                  type="text"
                  required
                  value={adanaAddress}
                  onChange={(e) => setAdanaAddress(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Güncelle
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="min-h-[44px] px-4 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                >
                  İptal
                </button>
              </div>
            </form>
          )}

          {/* Şifre Güncelleme Bölümü */}
          <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                <div>
                  <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Şifre Güvenliği
                  </p>
                  <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                    Hesap giriş şifrenizi güncelleyin
                  </p>
                </div>
              </div>
              {!isEditingPassword && (
                <button
                  type="button"
                  onClick={() => {
                    setPasswordFeedback(null);
                    setIsEditingPassword(true);
                  }}
                  className="min-h-[34px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer shrink-0"
                >
                  Şifre Güncelle
                </button>
              )}
            </div>

            {isEditingPassword && (
              <form
                onSubmit={handleSavePassword}
                className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Yeni Şifre Belirle
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPasswords ? 'Gizle' : 'Göster'}</span>
                  </button>
                </div>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Mevcut şifreniz"
                  className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                />
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Yeni şifreniz (en az 6 karakter)"
                  className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                />
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Yeni şifre tekrar"
                  className="w-full min-h-[40px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                />
                {passwordFeedback && (
                  <p
                    className={`text-[11px] font-medium ${
                      passwordFeedback.type === 'error'
                        ? 'text-[#C9364B] dark:text-[#FB7185]'
                        : 'text-[#25865B] dark:text-[#4ADE80]'
                    }`}
                  >
                    {passwordFeedback.text}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="submit"
                    className="flex-1 min-h-[38px] rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
                  >
                    Şifreyi Güncelle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingPassword(false);
                      setPasswordFeedback(null);
                    }}
                    className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-xs font-semibold text-[#85858B] cursor-pointer"
                  >
                    İptal
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Görünüm & Bildirim Tercihleri */}
          <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2.5">
            <div className="flex items-center justify-between min-h-[44px] rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] px-3.5 py-2">
              <div className="flex items-center gap-2.5">
                {isDark ? (
                  <Moon className="w-4 h-4 text-[#C4A46B]" />
                ) : (
                  <Sun className="w-4 h-4 text-[#981F35]" />
                )}
                <div>
                  <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                    Karanlık Mod
                  </p>
                  <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                    {isDark ? 'Karanlık tema aktif' : 'Aydınlık tema aktif'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleDark}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#981F35] text-white'
                    : 'bg-white border border-[#ECECEF] text-[#202124]'
                }`}
              >
                {isDark ? 'Aydınlık Yap' : 'Karanlık Yap'}
              </button>
            </div>

            <p className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] flex items-center gap-1.5 pt-1">
              <Bell className="w-3.5 h-3.5 text-[#85858B]" />
              <span>Bildirim Tercihleri</span>
            </p>
            <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
              <span className="text-sm text-[#202124] dark:text-[#D1D5DB]">
                Cenaze ve acil duyuru bildirimleri
              </span>
              <input
                type="checkbox"
                checked={pushEnabled}
                onChange={(e) => setPushEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#981F35]"
              />
            </label>
            <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
              <span className="text-sm text-[#202124] dark:text-[#D1D5DB]">
                Etkinlik ve mağaza SMS özeti
              </span>
              <input
                type="checkbox"
                checked={smsEnabled}
                onChange={(e) => setSmsEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#981F35]"
              />
            </label>
          </div>

          {/* Engellenen Kullanıcılar */}
          {blockedUsers.length > 0 && (
            <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2.5">
              <div className="flex items-center gap-2">
                <UserX className="w-4 h-4 text-[#C9364B]" />
                <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Engellenen Kullanıcılar ({blockedUsers.length})
                </p>
              </div>
              <div className="space-y-1.5">
                {blockedUsers.map((author) => (
                  <div
                    key={author}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] px-3 py-2"
                  >
                    <span className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] truncate">
                      {author}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUnblockUser(author)}
                      className="min-h-[30px] px-2.5 rounded-lg bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[11px] font-semibold text-[#25865B] dark:text-[#4ADE80] cursor-pointer shrink-0"
                    >
                      Engeli Kaldır
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Telefon Bildirimleri & Uygulama Kurulumu */}
          <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2.5">
            <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                  <Bell className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                  <span>Telefon & Kilit Ekranı Bildirimleri</span>
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-semibold ${
                      !notificationsEnabled
                        ? 'text-[#85858B] dark:text-[#A1A5B0]'
                        : notifPerm === 'granted'
                        ? 'text-[#25865B] dark:text-[#4ADE80]'
                        : notifPerm === 'denied'
                        ? 'text-[#C9364B]'
                        : 'text-[#85858B] dark:text-[#A1A5B0]'
                    }`}
                  >
                    {!notificationsEnabled
                      ? 'Kapalı'
                      : notifPerm === 'granted'
                      ? 'Açık · Aktif'
                      : notifPerm === 'denied'
                      ? 'Engelli'
                      : notifPerm === 'unsupported'
                      ? 'Tarayıcı Kısıtlı'
                      : 'Açık'}
                  </span>
                  {onToggleNotificationsEnabled && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notificationsEnabled}
                      aria-label="Bildirimleri Aç veya Kapat"
                      onClick={onToggleNotificationsEnabled}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        notificationsEnabled
                          ? 'bg-[#25865B]'
                          : 'bg-[#D1D5DB] dark:bg-[#2A2D36]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onToggleNotificationsEnabled && (
                  <button
                    type="button"
                    onClick={onToggleNotificationsEnabled}
                    className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      notificationsEnabled
                        ? 'bg-[#25865B]/10 border-[#25865B]/30 text-[#25865B] dark:text-[#4ADE80]'
                        : 'bg-white dark:bg-[#191B20] border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0]'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{notificationsEnabled ? 'Bildirimler: Açık' : 'Bildirimler: Kapalı'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    if (!notificationsEnabled && onToggleNotificationsEnabled) {
                      onToggleNotificationsEnabled();
                    }
                    const perm = await requestPhoneNotificationPermission();
                    setNotifPerm(perm);
                    if (perm === 'granted') {
                      await dispatchPhoneNotification({
                        id: `perm-ok-${Date.now()}`,
                        title: 'Şıhlı Yardımlaşma ve Dayanışma Derneği Bildirimleri Aktif',
                        body: 'Duyuru, taziye ve form yanıtları artık telefon bildirim ekranınıza gelecek.',
                        targetTab: 'home',
                      });
                      onNotify('Telefon ve kilit ekranı bildirimleri aktifleştirildi.');
                    } else if (perm === 'denied') {
                      onNotify('Bildirim izni tarayıcı/telefon ayarlarından engellenmiş.');
                    } else {
                      onNotify('Bildirim izni beklemede.');
                    }
                  }}
                  className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>
                    {notifPerm === 'granted'
                      ? 'Test Bildirimi Gönder'
                      : 'Kilit Ekranı Bildirimlerini Aç'}
                  </span>
                </button>
                {!isInstalled && (isInstallable || isIOS) && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (isInstallable) {
                        const ok = await install();
                        if (ok) onNotify('Uygulama ana ekranınıza kuruldu.');
                      } else if (isIOS) {
                        setShowIOSInstallGuide(true);
                      }
                    }}
                    className="min-h-[38px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:border-[#981F35] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                    <span>Ana Ekrana Kur</span>
                  </button>
                )}
              </div>
              {showIOSInstallGuide && (
                <div className="rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] p-3 text-[11px] text-[#5E5E64] dark:text-[#A1A5B0] space-y-1">
                  <p className="font-bold text-[#202124] dark:text-[#F3F4F6]">iPhone / iPad Kurulumu</p>
                  <p>1. Safari alt çubuğundaki Paylaş simgesine dokunun.</p>
                  <p>2. Aşağı kaydırıp &ldquo;Ana Ekrana Ekle&rdquo; seçeneğini seçin.</p>
                  <button
                    type="button"
                    onClick={() => setShowIOSInstallGuide(false)}
                    className="text-[#981F35] dark:text-[#E56B7F] font-semibold cursor-pointer pt-1"
                  >
                    Kapat
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* WhatsApp Sorun Bildir, Gizlilik Politikası, KVKK & Hesap Silme */}
          <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2.5">
            {(() => {
              const supportWaUrl = buildWhatsAppUrl(
                supportWhatsappPhone,
                buildSupportReportWhatsAppMessage({
                  fullName: formatPersonName(memberName),
                  phone: memberPhone,
                  statusLabel: memberStatus,
                })
              );
              if (!supportWaUrl) return null;
              return (
                <a
                  href={supportWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#128C7E] hover:bg-[#0E7065] text-white text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>WhatsApp ile Sorunu Bildir</span>
                  </span>
                  <span className="text-[11px] text-white/90">Mesaj Gönder</span>
                </a>
              );
            })()}

            <button
              type="button"
              onClick={() => setKvkkOpen(true)}
              className="w-full min-h-[42px] px-3.5 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] hover:border-[#981F35]/40 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                <span>Gizlilik Politikası ve KVKK Aydınlatma Metni</span>
              </span>
              <span className="text-[11px] text-[#981F35] dark:text-[#E56B7F]">Görüntüle</span>
            </button>

            {!isAdmin && (
              <>
                {!confirmDeleteAccount ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(true)}
                    className="w-full min-h-[42px] px-3.5 rounded-2xl border border-[#C9364B]/30 text-[#C9364B] hover:bg-[#C9364B]/8 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Hesabımı Kalıcı Olarak Sil</span>
                  </button>
                ) : (
                  <div className="rounded-2xl bg-[#C9364B]/8 dark:bg-[#C9364B]/15 border border-[#C9364B]/30 p-3.5 space-y-2.5">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#C9364B] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#202124] dark:text-[#F3F4F6] space-y-0.5">
                        <p className="font-bold text-[#C9364B]">
                          Hesabınızı silmek istediğinize emin misiniz?
                        </p>
                        <p className="text-[11px] text-[#5E5E64] dark:text-[#A1A5B0]">
                          Üyelik kaydınız ve profil bilgileriniz sistemden kalıcı olarak silinecek ve oturumunuz kapatılacaktır.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteAccount(false);
                          onDeleteAccount();
                        }}
                        className="flex-1 min-h-[38px] rounded-xl bg-[#C9364B] hover:bg-[#A6283B] text-white text-xs font-semibold cursor-pointer"
                      >
                        Evet, Hesabımı Sil
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAccount(false)}
                        className="min-h-[38px] px-3.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Siparişlerim & Etkinlik Başvurularım */}
        <div className="lg:col-span-6 space-y-5">
          <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-[#25865B] dark:text-[#4ADE80]" />
                <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Etkinlik Başvurularım
                </h3>
              </div>
              <span className="text-xs text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                {
                  eventApplications.filter(
                    (a) => a.applicantName.toLowerCase() === memberName.toLowerCase()
                  ).length
                }{' '}
                başvuru
              </span>
            </div>

            {eventApplications.filter(
              (a) => a.applicantName.toLowerCase() === memberName.toLowerCase()
            ).length === 0 ? (
              <p className="text-sm text-[#85858B] dark:text-[#A1A5B0] py-2">
                Henüz sınırlı kontenjanlı bir etkinlik başvurunuz bulunmuyor.
              </p>
            ) : (
              <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                {eventApplications
                  .filter((a) => a.applicantName.toLowerCase() === memberName.toLowerCase())
                  .map((app) => (
                    <div key={app.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] break-words leading-snug">
                          {app.eventTitle}
                        </p>
                        <span
                          className={`text-xs font-semibold flex items-center gap-1 shrink-0 ${
                            app.status === 'approved'
                              ? 'text-[#25865B] dark:text-[#4ADE80]'
                              : app.status === 'rejected'
                              ? 'text-[#C9364B] dark:text-[#FB7185]'
                              : 'text-[#981F35] dark:text-[#E56B7F]'
                          }`}
                        >
                          {app.status === 'approved' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : app.status === 'rejected' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {app.status === 'approved'
                              ? 'Kabul Edildi'
                              : app.status === 'rejected'
                              ? 'Reddedildi'
                              : 'Değerlendiriliyor'}
                          </span>
                        </span>
                      </div>
                      <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                        {app.answers.length} soru yanıtlandı · {app.submittedAt}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </section>

          {(() => {
            const normDigits = (v: string) => v.replace(/\D/g, '');
            const myDigits = normDigits(memberPhone);
            const myVolunteers = isAdmin
              ? volunteers
              : volunteers.filter(
                  (v) =>
                    (myDigits && v.phone && normDigits(v.phone) === myDigits) ||
                    v.fullName.trim().toLowerCase() === memberName.trim().toLowerCase()
                );
            return (
              <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HandHeart className="w-5 h-5 text-[#25865B] dark:text-[#4ADE80]" />
                    <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Gönüllülük Başvurularım
                    </h3>
                  </div>
                  <span className="text-xs text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                    {myVolunteers.length} başvuru
                  </span>
                </div>

                {myVolunteers.length === 0 ? (
                  <p className="text-sm text-[#85858B] dark:text-[#A1A5B0] py-2">
                    Henüz gönderilmiş gönüllülük başvurunuz bulunmuyor.
                  </p>
                ) : (
                  <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {myVolunteers.map((v) => (
                      <div key={v.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] break-words leading-snug">
                            {v.skillArea}
                          </p>
                          <span
                            className={`text-xs font-semibold flex items-center gap-1 shrink-0 ${
                              v.status === 'Onaylandı'
                                ? 'text-[#25865B] dark:text-[#4ADE80]'
                                : v.status === 'Reddedildi'
                                ? 'text-[#C9364B] dark:text-[#FB7185]'
                                : 'text-[#981F35] dark:text-[#E56B7F]'
                            }`}
                          >
                            {v.status === 'Onaylandı' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : v.status === 'Reddedildi' ? (
                              <XCircle className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            <span>{v.status}</span>
                          </span>
                        </div>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] leading-relaxed">
                          {v.note}
                        </p>
                        <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                          {v.dateLabel}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })()}

          {(() => {
            const normDigits = (v: string) => v.replace(/\D/g, '');
            const myDigits = normDigits(memberPhone);
            const visibleOrders = isAdmin
              ? orders
              : orders.filter(
                  (o) =>
                    (myDigits && o.customerPhone && normDigits(o.customerPhone) === myDigits) ||
                    o.customerName.trim().toLowerCase() === memberName.trim().toLowerCase()
                );
            return (
              <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="w-5 h-5 text-[#981F35] dark:text-[#E56B7F]" />
                    <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Siparişlerim
                    </h3>
                  </div>
                  <span className="text-xs text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                    {visibleOrders.length} sipariş
                  </span>
                </div>

                {visibleOrders.length === 0 ? (
                  <p className="text-sm text-[#85858B] dark:text-[#A1A5B0] py-4">
                    Henüz verilmiş bir siparişiniz bulunmuyor.
                  </p>
                ) : (
                  <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                    {visibleOrders.map((ord) => (
                      <div key={ord.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                            {ord.id} · {ord.date}
                          </span>
                          <span
                            className={`text-xs font-semibold flex items-center gap-1 ${
                              ord.status === 'Teslim Edildi'
                                ? 'text-[#25865B] dark:text-[#4ADE80]'
                                : ord.status === 'İptal Edildi'
                                ? 'text-[#C9364B] dark:text-[#FB7185]'
                                : ord.status === 'Havale/EFT Onayı Bekliyor'
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#981F35] dark:text-[#E56B7F]'
                            }`}
                          >
                            {ord.status === 'İptal Edildi' ? (
                              <XCircle className="w-3.5 h-3.5" />
                            ) : ord.status === 'Havale/EFT Onayı Bekliyor' ? (
                              <Clock className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>{ord.status}</span>
                          </span>
                        </div>
                        <p className="text-sm text-[#202124]/90 dark:text-[#E5E7EB]">
                          {ord.itemsSummary}
                        </p>
                        <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                          <span className="break-words">{ord.deliveryLocation}</span>
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <span className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                            {ord.paymentMethod}
                            {ord.transferReference ? ` · ${ord.transferReference}` : ''}
                          </span>
                          <p className="font-mono text-xs font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                            Toplam: {ord.totalAmount} TL
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })()}
        </div>
      </div>

      <PrivacyKvkkModal open={kvkkOpen} onClose={() => setKvkkOpen(false)} />
    </div>
  );
}
