import { Briefcase, ExternalLink, MapPin, Phone, Star, X } from 'lucide-react';
import type { AdBannerItem } from '../../types/sihli';
import { HERO_MOUNTAIN_IMAGE } from '../../data/sihliData';
import { SafeImage } from '../ui/BrandMark';

interface SponsorDetailModalProps {
  sponsor: AdBannerItem | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function SponsorDetailModal({ sponsor, onClose, onNotify }: SponsorDetailModalProps) {
  if (!sponsor) return null;

  const phoneClean = sponsor.contactInfo.replace(/\s+/g, '');
  const mapTarget = sponsor.mapQuery || sponsor.location;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sponsor-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-[#191B20] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden ${
          sponsor.isMainSponsor
            ? 'border-2 border-[#C4A46B]'
            : 'border border-transparent dark:border-[#2A2D36]'
        }`}
      >
        {/* Background Cover Image */}
        <div className="relative h-44 sm:h-52 w-full bg-[#202124] shrink-0">
          <SafeImage
            src={sponsor.backgroundImage || HERO_MOUNTAIN_IMAGE}
            alt={sponsor.sponsorName}
            className="w-full h-full object-cover"
            fallbackTitle={sponsor.sponsorName}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15" />

          {sponsor.isMainSponsor && (
            <span className="absolute top-3.5 left-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C4A46B] text-[#1A1B1F] text-[10px] font-extrabold uppercase tracking-wider shadow-md">
              <Star className="w-3 h-3 fill-[#1A1B1F]" />
              <span>ANA SPONSOR</span>
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3.5 left-5 right-5 flex items-end gap-3.5">
            {sponsor.logoImage && (
              <div className="w-16 h-16 rounded-2xl bg-white p-1.5 shadow-lg shrink-0 flex items-center justify-center overflow-hidden">
                <SafeImage
                  src={sponsor.logoImage}
                  alt={`${sponsor.sponsorName} logosu`}
                  className="w-full h-full object-contain"
                  fallbackTitle={sponsor.sponsorName[0]}
                />
              </div>
            )}
            <div className="min-w-0 text-white pb-0.5">
              <p className="text-[11px] font-semibold text-[#C4A46B] break-words">
                {sponsor.isMainSponsor ? 'Ana Sponsor' : sponsor.slotLabel}
              </p>
              <h2
                id="sponsor-detail-title"
                className="font-display text-lg sm:text-xl font-bold leading-snug break-words"
              >
                {sponsor.sponsorName}
              </h2>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Hizmet Sektörü</span>
            </div>
            <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">{sponsor.sector}</p>
            <p className="text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0] pt-1">{sponsor.headline}</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-[#85858B] dark:text-[#A1A5B0] uppercase tracking-wider">
              Sponsor Hakkında
            </h3>
            <p className="text-sm text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">{sponsor.description}</p>
          </div>

          <div className="border-t border-[#ECECEF] dark:border-[#2A2D36] pt-4 space-y-3">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
              <div className="text-sm flex-1">
                <span className="text-xs text-[#85858B] dark:text-[#A1A5B0] block">İletişim Bilgisi</span>
                <a
                  href={`tel:${phoneClean}`}
                  className="font-mono font-bold text-[#202124] dark:text-[#F3F4F6] hover:text-[#981F35] dark:hover:text-[#E56B7F] tabular-nums"
                >
                  {sponsor.contactInfo}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
              <div className="text-sm flex-1">
                <span className="text-xs text-[#85858B] dark:text-[#A1A5B0] block">Konumu</span>
                <span className="font-medium text-[#202124] dark:text-[#F3F4F6] block">{sponsor.location}</span>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(mapTarget)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline mt-1"
                >
                  <span>Haritada Konumu Gör</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(sponsor.contactInfo).catch(() => {});
              }
              onNotify(`${sponsor.sponsorName} iletişim numarası kopyalandı.`);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
          >
            Numarayı Kopyala
          </button>
          <a
            href={`tel:${phoneClean}`}
            className="flex-1 min-h-[42px] rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Phone className="w-4 h-4" />
            <span>Hemen Ara</span>
          </a>
        </div>
      </div>
    </div>
  );
}
