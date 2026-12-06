import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  LogOut,
  MapPin,
  Moon,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { UserSession } from '../../types/sihli';
import { HERO_MOUNTAIN_IMAGE, MEMBER_AVATAR_IMAGE } from '../../data/sihliData';
import {
  getPhoneNotificationPermission,
  requestPhoneNotificationPermission,
  type PhoneNotificationPermission,
} from '../../utils/phoneNotifications';
import { buildSupportReportWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';
import { MountainSilhouetteOverlay, SafeImage, SihliCrestLogo, WhatsAppIcon } from '../ui/BrandMark';

interface PendingApprovalViewProps {
  session: UserSession;
  supportWhatsappPhone?: string;
  isDark: boolean;
  onToggleDark: () => void;
  onRefreshStatus: () => Promise<'Aktif' | 'Onaylandı' | 'Onay Bekliyor' | null>;
  onLogout: () => void;
}

export function PendingApprovalView({
  session,
  supportWhatsappPhone,
  isDark,
  onToggleDark,
  onRefreshStatus,
  onLogout,
}: PendingApprovalViewProps) {
  const [checking, setChecking] = useState(false);
  const [notifPerm, setNotifPerm] = useState<PhoneNotificationPermission>(() =>
    getPhoneNotificationPermission()
  );

  const handleCheck = async () => {
    setChecking(true);
    try {
      await onRefreshStatus();
    } finally {
      setChecking(false);
    }
  };

  const handleEnableNotifications = async () => {
    const res = await requestPhoneNotificationPermission();
    setNotifPerm(res);
  };

  const whatsappUrl = buildWhatsAppUrl(
    supportWhatsappPhone,
    buildSupportReportWhatsAppMessage({
      fullName: session.fullName,
      phone: session.phone,
      statusLabel: 'Yönetici tarafından onay bekliyor',
    })
  );

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#16181D]/95 backdrop-blur-md border-b border-[#ECECEF] dark:border-[#2A2D36]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden shrink-0 flex items-center justify-center">
              <SihliCrestLogo variant="full" className="w-full h-full object-cover scale-[1.24]" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6] truncate">
                Şıhlı Yardımlaşma ve Dayanışma Derneği
              </p>
              <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] truncate">
                Üyelik Onay Alanı
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Açık tema' : 'Koyu tema'}
              className="w-10 h-10 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#23262E] flex items-center justify-center text-[#5E5E64] dark:text-[#A1A5B0] hover:text-[#981F35] cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-3 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#23262E] text-xs font-semibold text-[#5E5E64] dark:text-[#D1D5DB] hover:text-[#981F35] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Çıkış Yap</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Waiting Area */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-lg space-y-5">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#8E1B30] via-[#751426] to-[#520D1A] text-white p-6 sm:p-7 shadow-md">
            <div className="absolute inset-0 pointer-events-none">
              <SafeImage
                src={HERO_MOUNTAIN_IMAGE}
                alt="Şıhlı dağ manzarası"
                className="w-full h-full object-cover opacity-20 mix-blend-luminosity"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#520D1A] via-[#751426]/75 to-transparent" />
            </div>
            <MountainSilhouetteOverlay className="absolute bottom-0 inset-x-0 h-16 text-[#340710]/70 pointer-events-none" />

            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                <span>Yönetici Tarafından Onay Bekliyor</span>
              </div>

              <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight leading-snug">
                Üyeliğiniz Yönetici Tarafından Onay Bekliyor
              </h1>

              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                Üyelik kaydınız başarıyla oluşturuldu ve dernek yönetimine iletildi. Yönetici onayının ardından duyurulara, köy hizmetlerine, topluluk paylaşımlarına ve mağazaya tam erişim açılacaktır.
              </p>
            </div>
          </div>

          <section className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 shadow-xs space-y-5">
            {/* Applicant Summary */}
            <div className="flex items-center gap-3.5 pb-4 border-b border-[#ECECEF] dark:border-[#2A2D36]">
              <div className="w-14 h-14 rounded-2xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] shrink-0 bg-[#F7F7F5] dark:bg-[#23262E]">
                <SafeImage
                  src={session.avatar || MEMBER_AVATAR_IMAGE}
                  alt={session.fullName}
                  className="w-full h-full object-cover"
                  fallbackTitle={session.fullName[0]}
                  fallbackSrc={MEMBER_AVATAR_IMAGE}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6] truncate">
                  {session.fullName}
                </p>
                <p className="text-xs font-mono text-[#5E5E64] dark:text-[#A1A5B0] flex items-center gap-1.5 mt-0.5">
                  <Phone className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0" />
                  <span>{session.phone}</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 text-[11px] font-semibold shrink-0">
                <Clock className="w-3.5 h-3.5" />
                <span>Onay Bekliyor</span>
              </span>
            </div>

            {/* Notification Permission Reminder for Closed-App Alert */}
            {notifPerm === 'granted' ? (
              <div className="rounded-2xl bg-[#25865B]/10 dark:bg-[#25865B]/20 border border-[#25865B]/30 p-3.5 flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="w-4 h-4 text-[#25865B] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1D6B48] dark:text-[#4ADE80]">
                    Telefon Bildirimleri Açık
                  </p>
                  <p className="text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed mt-0.5">
                    Yönetici kaydınızı onayladığında uygulama arka planda/kapalıyken telefonunuza &ldquo;Üyeliğiniz Onaylandı&rdquo; bildirimi gönderilecektir.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#981F35]/6 dark:bg-[#981F35]/15 border border-[#981F35]/25 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Bell className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                      Onaylanınca Telefonunuza Bildirim Gelsin
                    </p>
                    <p className="text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed mt-0.5">
                      Uygulama kapalıyken bile &ldquo;Üyeliğiniz onaylandı&rdquo; mesajını alabilmek için bildirim izni verin.
                    </p>
                  </div>
                </div>
                {notifPerm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Bildirimleri Aç
                  </button>
                )}
              </div>
            )}

            {/* Status & Address Details */}
            <div className="space-y-2.5 text-xs">
              <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                      Durum: Yönetici tarafından onay bekliyor
                    </p>
                    <p className="text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed mt-0.5">
                      Dernek yöneticisi kaydınızı onayladığında bu ekran otomatik olarak açılacak ve uygulamayı kullanmaya başlayabileceksiniz.
                    </p>
                  </div>
                </div>
              </div>

              {(session.villageAddress || session.neighborhood || session.adanaAddress) && (
                <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-1.5 text-[#5E5E64] dark:text-[#A1A5B0]">
                  {(session.villageAddress || session.neighborhood) && (
                    <p className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#202124] dark:text-[#F3F4F6]">Köy Adresi:</strong>{' '}
                        {session.villageAddress || session.neighborhood}
                      </span>
                    </p>
                  )}
                  {session.adanaAddress && (
                    <p className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#202124] dark:text-[#F3F4F6]">Adana Adresi:</strong>{' '}
                        {session.adanaAddress}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={checking}
                  onClick={handleCheck}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#981F35] hover:bg-[#681525] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer px-4"
                >
                  <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                  <span>{checking ? 'Kontrol Ediliyor...' : 'Onay Durumunu Kontrol Et'}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#23262E] hover:bg-[#ECECEF] dark:hover:bg-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-sm font-semibold transition-colors cursor-pointer px-4"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Giriş Ekranına Dön</span>
                </button>
              </div>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#128C7E] hover:bg-[#0E7065] text-white text-sm font-semibold transition-colors px-4 shadow-xs"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>WhatsApp ile Sorunu Bildir</span>
                </a>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
