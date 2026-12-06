import type {
  AdBannerItem,
  AnnouncementCategory,
  AnnouncementItem,
  OfficialInstitutionRecord,
} from '../types/sihli';

export function formatPersonName(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const first = word.charAt(0).toLocaleUpperCase('tr-TR');
      const rest = word.slice(1).toLocaleLowerCase('tr-TR');
      return `${first}${rest}`;
    })
    .join(' ');
}

export function getAnnouncementCategoryLabel(category: AnnouncementCategory): string {
  switch (category) {
    case 'cenaze':
      return 'Cenaze Duyurusu';
    case 'dugun':
      return 'Düğün & Nişan';
    case 'etkinlik':
      return 'Etkinlik';
    case 'is':
      return 'İş İlanı';
    default:
      return 'Duyuru';
  }
}

const REFERENCE_BASE_MS = 1_796_050_000_000;

export function getAnnouncementRecencyScore(item: AnnouncementItem): number {
  if (typeof item.createdTimestamp === 'number' && Number.isFinite(item.createdTimestamp)) {
    return item.createdTimestamp;
  }

  const label = (item.createdAt || '').trim().toLowerCase();
  if (!label) return 0;
  if (label === 'şimdi' || label === 'az önce') return REFERENCE_BASE_MS;

  const minMatch = label.match(/(\d+)\s*(?:dk|dakika)/);
  if (minMatch) return REFERENCE_BASE_MS - Number(minMatch[1]) * 60_000;

  const hourMatch = label.match(/(\d+)\s*saat/);
  if (hourMatch) return REFERENCE_BASE_MS - Number(hourMatch[1]) * 3_600_000;

  if (label === 'dün') return REFERENCE_BASE_MS - 86_400_000;

  const dayMatch = label.match(/(\d+)\s*gün/);
  if (dayMatch) return REFERENCE_BASE_MS - Number(dayMatch[1]) * 86_400_000;

  return 0;
}

export function sortAnnouncementsNewestFirst(items: AnnouncementItem[]): AnnouncementItem[] {
  return [...items].sort((a, b) => getAnnouncementRecencyScore(b) - getAnnouncementRecencyScore(a));
}

export function sortSponsorsMainFirst(banners: AdBannerItem[]): AdBannerItem[] {
  return [...banners].sort((a, b) => {
    const aMain = a.isMainSponsor ? 1 : 0;
    const bMain = b.isMainSponsor ? 1 : 0;
    return bMain - aMain;
  });
}

export function sortOfficialInstitutions(
  items: OfficialInstitutionRecord[]
): OfficialInstitutionRecord[] {
  return [...items].sort((a, b) => {
    const orderA = typeof a.order === 'number' ? a.order : 9999;
    const orderB = typeof b.order === 'number' ? b.order : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name, 'tr-TR');
  });
}
