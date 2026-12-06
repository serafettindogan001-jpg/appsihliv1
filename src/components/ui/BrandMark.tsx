import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import sihliLogoAsset from '../../assets/image/sihli-logo.png';
import { resolveLocalAssetUrl } from '../../data/sihliData';

export const ASSOCIATION_LOGO_PATH = sihliLogoAsset;

export function SihliCrestLogo({
  className = 'w-8 h-8',
  variant = 'emblem',
  surface = 'light',
}: {
  className?: string;
  variant?: 'emblem' | 'full';
  surface?: 'light' | 'dark';
}) {
  if (variant === 'full') {
    return (
      <img
        src={ASSOCIATION_LOGO_PATH}
        alt="Şıhlı Yardımlaşma ve Dayanışma Derneği Logosu"
        className={`object-contain ${surface === 'light' ? 'mix-blend-multiply' : 'brightness-110'} ${className}`}
      />
    );
  }

  if (surface === 'dark') {
    // Unframed, background-free vector rendition of the official Şıhlı Crescent-Star-Mountain crest for dark/burgundy surfaces
    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-label="Şıhlı Yardımlaşma ve Dayanışma Derneği Logosu"
      >
        <path
          d="M66.2 14.5A36.5 36.5 0 1 0 82.8 66.2A29.5 29.5 0 1 1 66.2 14.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M73 8L76.4 17.5L86.4 17.8L78.5 23.9L81.3 33.5L73 27.8L64.7 33.5L67.5 23.9L59.6 17.8L69.6 17.5L73 8Z"
          fill="#C4A46B"
        />
        <path
          d="M66 28L40 44M68 30L46 51M70 33L55 56M64 26L36 35"
          stroke="#C4A46B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <path
          d="M27 65C36 53 44 47 50 47C54 47 58 51 62 50C66 49 71 57 76 65C68 72 58 75 49 75C39 75 31 71 27 65Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <path
          d="M44 52L49 48.5L54 52L50 53.5L47 55.5L44 52Z"
          fill="#981F35"
        />
      </svg>
    );
  }

  return (
    <div className={`overflow-hidden flex items-center justify-center shrink-0 ${className}`}>
      <img
        src={ASSOCIATION_LOGO_PATH}
        alt="Şıhlı Yardımlaşma ve Dayanışma Derneği Logosu"
        className="w-full h-full object-cover object-[50%_24%] scale-[1.52] mix-blend-multiply"
      />
    </div>
  );
}

export function MountainSilhouetteOverlay({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M0 180V126L72 82L134 114L224 44L308 106L388 32L472 96L544 58L600 94V180H0Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M0 180V148L98 106L182 140L274 78L364 134L448 84L530 128L600 102V180H0Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
    </svg>
  );
}

export function MourningRibbonIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8.6 11.4C7.2 9.4 7.5 5.4 9.7 3.9C11.1 2.9 12.9 2.9 14.3 3.9C16.5 5.4 16.8 9.4 15.4 11.4L7.2 21L5.2 19.3L12.6 10.6C13.7 9.2 13.7 6.8 12.6 6C12.2 5.7 11.8 5.7 11.4 6C10.3 6.8 10.3 9.2 11.4 10.6L18.8 19.3L16.8 21L8.6 11.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14.5 21V13.2H17.1L17.5 10.1H14.5V8.1C14.5 7.2 14.8 6.6 16.1 6.6H17.6V3.8C17.3 3.75 16.3 3.65 15.2 3.65C12.8 3.65 11.2 5.1 11.2 7.8V10.1H8.6V13.2H11.2V21H14.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function TwitterXIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M18.244 3H21.5L14.39 11.12L22.75 21H16.21L11.08 14.3L5.22 21H1.96L9.56 12.31L1.54 3H8.24L12.87 9.12L18.244 3ZM17.1 19.1H18.9L7.26 4.79H5.33L17.1 19.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.5C6.75 2.5 2.5 6.64 2.5 11.75C2.5 13.68 3.11 15.48 4.15 16.96L3.08 20.92L7.18 19.86C8.61 20.66 10.25 21.1 12 21.1C17.25 21.1 21.5 16.96 21.5 11.85C21.5 6.74 17.25 2.5 12 2.5ZM17.34 15.44C17.11 16.08 16.02 16.65 15.49 16.73C15.01 16.8 14.4 16.83 13.73 16.61C13.32 16.48 12.79 16.3 12.11 16.01C9.27 14.79 7.42 11.94 7.28 11.75C7.14 11.56 6.13 10.23 6.13 8.85C6.13 7.47 6.85 6.79 7.11 6.51C7.37 6.23 7.68 6.16 7.87 6.16C8.06 6.16 8.25 6.16 8.41 6.17C8.58 6.18 8.82 6.11 9.05 6.66C9.29 7.23 9.85 8.61 9.92 8.75C9.99 8.89 10.04 9.06 9.95 9.25C9.86 9.44 9.81 9.56 9.67 9.72C9.53 9.88 9.38 10.08 9.26 10.2C9.12 10.34 8.97 10.49 9.14 10.77C9.31 11.05 9.89 12 10.74 12.75C11.84 13.72 12.77 14.03 13.06 14.17C13.35 14.31 13.52 14.29 13.69 14.1C13.86 13.91 14.42 13.26 14.61 12.97C14.8 12.68 15 12.73 15.26 12.82C15.52 12.91 16.92 13.6 17.2 13.74C17.48 13.88 17.67 13.95 17.74 14.07C17.81 14.19 17.81 14.8 17.34 15.44Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function WeddingRingsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="9.2"
        cy="14.2"
        r="5.2"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <circle
        cx="14.8"
        cy="14.2"
        r="5.2"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M12 3.2L14.3 5.7L12 8.2L9.7 5.7L12 3.2Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CommunityEventIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3.5"
        y="5.2"
        width="17"
        height="15.3"
        rx="3.2"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8 3.2V6.4M16 3.2V6.4M3.5 9.8H20.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M7.2 17L10.3 13.4L12.7 15.8L14.6 13.9L16.8 17H7.2Z"
        fill="currentColor"
        fillOpacity="0.88"
      />
    </svg>
  );
}

export function JobListingIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3.2"
        y="7.2"
        width="17.6"
        height="12.8"
        rx="3"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8.8 7.2V5.4C8.8 4.4 9.6 3.6 10.6 3.6H13.4C14.4 3.6 15.2 4.4 15.2 5.4V7.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M3.5 12.2C6.4 13.5 9.3 14.1 12 14.1C14.7 14.1 17.6 13.5 20.5 12.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect x="10.6" y="11.2" width="2.8" height="2.4" rx="0.8" fill="currentColor" />
    </svg>
  );
}

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSrc?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSrc,
}: SafeImageProps) {
  const resolvedPrimary = resolveLocalAssetUrl(src, fallbackSrc);
  const resolvedFallback = resolveLocalAssetUrl(fallbackSrc);
  const [activeSrc, setActiveSrc] = useState<string | undefined>(resolvedPrimary);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setActiveSrc(resolvedPrimary);
    setHasError(false);
  }, [resolvedPrimary]);

  if (!activeSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ECECEF]/80 dark:bg-[#23262E] text-[#85858B] p-1 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-4 h-4 opacity-60 shrink-0" />
        {fallbackTitle && (
          <span className="text-[11px] font-medium text-[#202124]/70 dark:text-[#D1D5DB] leading-none mt-0.5 line-clamp-1">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (resolvedFallback && activeSrc !== resolvedFallback) {
          setActiveSrc(resolvedFallback);
        } else {
          setHasError(true);
        }
      }}
      className={className}
    />
  );
}
