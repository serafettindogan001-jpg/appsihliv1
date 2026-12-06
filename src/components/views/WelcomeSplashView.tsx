import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SIHLI_LOGO_IMAGE } from '../../data/sihliData';

interface WelcomeSplashViewProps {
  onContinue: () => void;
}

export function WelcomeSplashView({ onContinue }: WelcomeSplashViewProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 2400;

    const tick = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed >= duration) {
        window.clearInterval(tick);
        onContinue();
      }
    }, 60);

    return () => window.clearInterval(tick);
  }, [onContinue]);

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] flex flex-col items-center justify-between px-6 py-10 relative">
      <div />

      <div className="w-full max-w-sm flex flex-col items-center text-center space-y-6">
        {/* Tam Oturan Dernek Kapak Logosu */}
        <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-[36px] bg-white shadow-lg border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden flex items-center justify-center p-2">
          <img
            src={SIHLI_LOGO_IMAGE}
            alt="Şıhlı Yardımlaşma ve Dayanışma Derneği Logosu"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#981F35] dark:text-[#E56B7F]">
            Hoş Geldiniz
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-[#202124] dark:text-[#F3F4F6]">
            Şıhlı Yardımlaşma ve Dayanışma Derneği
          </h1>
          <p className="text-sm text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed">
            Toroslar’ın yaylasından sıla ve gurbete uzanan gönül köprümüze hoş geldiniz. Duyurular, paylaşımlar ve dernek hizmetleri her an yanınızda.
          </p>
        </div>

        <div className="w-full max-w-[220px] space-y-2 pt-2">
          <div className="w-full h-1.5 rounded-full bg-[#ECECEF] dark:bg-[#2A2D36] overflow-hidden">
            <div
              className="h-full bg-[#981F35] dark:bg-[#E56B7F] transition-all duration-75 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
            Giriş ekranına yönlendiriliyorsunuz...
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="min-h-[44px] px-6 rounded-2xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
      >
        <span>Giriş Paneline Geç</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
