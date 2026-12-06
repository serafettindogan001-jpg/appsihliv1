import type {
  DailyNotificationConfig,
  DailyPoolMixMode,
  LugatEntry,
  NavTab,
  NotificationPoolItem,
  ServicePanelTab,
} from '../types/sihli.ts';

export const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const MIN_DAILY_SLOTS = 1;
export const MAX_DAILY_SLOTS = 8;
export const DEFAULT_DAILY_COUNT = 5;

export const DEFAULT_DAILY_SLOT_TIMES: string[] = [
  '09:30',
  '12:00',
  '14:30',
  '17:00',
  '19:30',
  '11:00',
  '16:00',
  '20:30',
];

export const DEFAULT_DAILY_NOTIFICATION_TIMES = {
  slot1Time: DEFAULT_DAILY_SLOT_TIMES[0],
  slot2Time: DEFAULT_DAILY_SLOT_TIMES[1],
  slot3Time: DEFAULT_DAILY_SLOT_TIMES[2],
};

export const QUIET_HOURS_START_MINUTES = 21 * 60 + 30; // 21:30
export const QUIET_HOURS_END_MINUTES = 8 * 60 + 30; // 08:30

export interface IstanbulDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dateKey: string;
  dayNumber: number;
  minutesOfDay: number;
}

export interface DailyNotificationSpec {
  id: string;
  slot: number;
  slotTime: string;
  slotMinutes: number;
  scheduledAtMs: number;
  scheduledForIso: string;
  title: string;
  detail: string;
  targetTab: NavTab;
  targetServiceTab?: ServicePanelTab;
  wordTitle?: string;
  source?: 'dictionary' | 'store' | 'pool' | 'builtin';
}

export function getIstanbulDateParts(nowMs: number = Date.now()): IstanbulDateParts {
  const istanbul = new Date(nowMs + ISTANBUL_OFFSET_MS);
  const year = istanbul.getUTCFullYear();
  const month = istanbul.getUTCMonth() + 1;
  const day = istanbul.getUTCDate();
  const hour = istanbul.getUTCHours();
  const minute = istanbul.getUTCMinutes();
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    year,
    month,
    day,
    hour,
    minute,
    dateKey: `${year}-${pad(month)}-${pad(day)}`,
    dayNumber: Math.floor((nowMs + ISTANBUL_OFFSET_MS) / DAY_MS),
    minutesOfDay: hour * 60 + minute,
  };
}

export function getIstanbulDateKeyFromDayNumber(dayNumber: number): string {
  const d = new Date(dayNumber * DAY_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function parseTimeToMinutes(timeStr: string | undefined, fallback: string): {
  time: string;
  hour: number;
  minute: number;
  totalMinutes: number;
} {
  const candidate =
    typeof timeStr === 'string' && /^\d{2}:\d{2}$/.test(timeStr.trim())
      ? timeStr.trim()
      : fallback;
  const [hhRaw, mmRaw] = candidate.split(':');
  const hh = Math.min(23, Math.max(0, Number(hhRaw) || 0));
  const mm = Math.min(59, Math.max(0, Number(mmRaw) || 0));
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    time: `${pad(hh)}:${pad(mm)}`,
    hour: hh,
    minute: mm,
    totalMinutes: hh * 60 + mm,
  };
}

export function isQuietHourTime(timeStr: string | undefined): boolean {
  const { totalMinutes } = parseTimeToMinutes(timeStr, '12:00');
  return totalMinutes >= QUIET_HOURS_START_MINUTES || totalMinutes < QUIET_HOURS_END_MINUTES;
}

export function normalizePoolMixMode(mode: unknown): DailyPoolMixMode {
  if (mode === 'pool_priority' || mode === 'pool_only' || mode === 'balanced') {
    return mode;
  }
  return 'balanced';
}

export function normalizeDailyNotificationConfig(
  raw?: Partial<DailyNotificationConfig> | null,
  fallbackDayNumber?: number
): DailyNotificationConfig {
  const todayDay = fallbackDayNumber ?? getIstanbulDateParts().dayNumber;

  const hasExplicitSlotTimes = Array.isArray(raw?.slotTimes) && raw.slotTimes.length > 0;
  const isUnchangedLegacyTimes =
    !hasExplicitSlotTimes &&
    raw?.dailyCount === undefined &&
    (raw?.slot1Time === '10:00' || !raw?.slot1Time) &&
    (raw?.slot2Time === '14:30' || !raw?.slot2Time) &&
    (raw?.slot3Time === '19:30' || !raw?.slot3Time);

  const slotTimes: string[] = [];
  for (let i = 0; i < MAX_DAILY_SLOTS; i++) {
    const defTime = DEFAULT_DAILY_SLOT_TIMES[i] || '12:00';
    if (hasExplicitSlotTimes) {
      slotTimes.push(parseTimeToMinutes(raw?.slotTimes?.[i], defTime).time);
    } else if (isUnchangedLegacyTimes) {
      slotTimes.push(defTime);
    } else if (i === 0) {
      slotTimes.push(parseTimeToMinutes(raw?.slot1Time, defTime).time);
    } else if (i === 2) {
      slotTimes.push(parseTimeToMinutes(raw?.slot2Time, defTime).time);
    } else if (i === 4) {
      slotTimes.push(parseTimeToMinutes(raw?.slot3Time, defTime).time);
    } else {
      slotTimes.push(defTime);
    }
  }

  const rawCount =
    typeof raw?.dailyCount === 'number' && Number.isFinite(raw.dailyCount)
      ? Math.floor(raw.dailyCount)
      : DEFAULT_DAILY_COUNT;
  const dailyCount = Math.min(MAX_DAILY_SLOTS, Math.max(MIN_DAILY_SLOTS, rawCount));

  return {
    enabled: raw?.enabled !== false,
    startDayNumber:
      typeof raw?.startDayNumber === 'number' && Number.isFinite(raw.startDayNumber)
        ? Math.floor(raw.startDayNumber)
        : todayDay,
    slot1Time: slotTimes[0],
    slot2Time: slotTimes[1],
    slot3Time: slotTimes[2],
    dailyCount,
    slotTimes,
    poolMixMode: normalizePoolMixMode(raw?.poolMixMode),
  };
}

const VALID_POOL_TABS = new Set<NavTab>(['home', 'announcements', 'store', 'services']);

export function normalizeNotificationPool(rawItems: unknown): NotificationPoolItem[] {
  if (!Array.isArray(rawItems)) return [];
  const seenIds = new Set<string>();
  const normalized: NotificationPoolItem[] = [];
  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i] as Partial<NotificationPoolItem> | null | undefined;
    if (!item || typeof item !== 'object') continue;
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, 160) : '';
    const detail = typeof item.detail === 'string' ? item.detail.trim().slice(0, 500) : '';
    if (!title || !detail) continue;
    const rawId =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim().replace(/[^a-zA-Z0-9_-]/g, '-')
        : `pool-${i + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}-${i}` : rawId;
    seenIds.add(id);
    const targetTab: NavTab =
      typeof item.targetTab === 'string' && VALID_POOL_TABS.has(item.targetTab as NavTab)
        ? (item.targetTab as NavTab)
        : 'home';
    normalized.push({
      id,
      title,
      detail,
      targetTab,
      targetServiceTab:
        typeof item.targetServiceTab === 'string' ? item.targetServiceTab : undefined,
      active: item.active !== false,
      createdAt:
        typeof item.createdAt === 'string' && item.createdAt.trim()
          ? item.createdAt
          : new Date().toISOString(),
    });
  }
  return normalized;
}

export function getSequentialWordForDay(
  approvedWords: LugatEntry[],
  dayNumber: number,
  startDayNumber: number
): LugatEntry | null {
  if (!approvedWords.length) return null;
  const offset = dayNumber - startDayNumber;
  const idx = ((offset % approvedWords.length) + approvedWords.length) % approvedWords.length;
  return approvedWords[idx] || approvedWords[0] || null;
}

function seededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Picks a deterministic shuffled item from the active notification pool without
 * repeating any item until every message in the pool has been delivered once.
 */
export function getShuffledPoolItem(
  activePool: NotificationPoolItem[],
  globalPoolTurnIndex: number,
  baseSeed: number
): NotificationPoolItem | null {
  const len = activePool.length;
  if (len === 0) return null;
  if (len === 1) return activePool[0];
  const turn = Math.max(0, Math.floor(globalPoolTurnIndex));
  const cycle = Math.floor(turn / len);
  const posInCycle = turn % len;
  const indices = Array.from({ length: len }, (_, i) => i);
  const rng = seededRandom(baseSeed * 2654435761 + cycle * 1597334677 + len * 97);
  for (let i = len - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return activePool[indices[posInCycle]] || activePool[0];
}

interface BuiltInTemplate {
  title: string;
  detail: string;
  targetTab: NavTab;
  targetServiceTab?: ServicePanelTab;
  source: 'dictionary' | 'store' | 'builtin';
}

const ROTATING_BUILTIN_PROMPTS: BuiltInTemplate[] = [
  {
    title: 'Sen de bir sözcük eklemeye ne dersin?',
    detail:
      'Şıhlı Yöresel Sözlüğü’ne bildiğin bir köy kelimesini veya deyimi ekleyerek kültürümüzü yaşatmaya katkı sağla.',
    targetTab: 'services',
    targetServiceTab: 'dictionary',
    source: 'dictionary',
  },
  {
    title: 'Köyümüzün Kültür & Hikaye Arşivi',
    detail:
      'Şıhlı’nın sözlü tarihi, türküleri ve sesli köy hatıralarını Kültür Köşesi’nden hemen dinleyebilirsiniz.',
    targetTab: 'services',
    targetServiceTab: 'culture',
    source: 'builtin',
  },
  {
    title: '405 Otobüs, Dolmuş ve Namaz Vakitleri',
    detail:
      'Güncel Adana–Pozantı ulaşım saatlerine ve Şıhlı günlük namaz vakitlerine Hizmetler menüsünden ulaşabilirsiniz.',
    targetTab: 'services',
    targetServiceTab: 'transport',
    source: 'builtin',
  },
  {
    title: 'Şıhlı Fotoğraf Galerisi & Topluluk',
    detail:
      'Yaylamızdan ve köy meydanımızdan paylaşılan en güncel fotoğraflara göz atın, siz de anılarınızı ekleyin.',
    targetTab: 'services',
    targetServiceTab: 'gallery',
    source: 'builtin',
  },
  {
    title: 'Dernek Duyuru & Etkinlik Takvimi',
    detail:
      'Köyümüz ve Adana merkezdeki güncel duyurular, buluşmalar ve dayanışma haberleri için Duyurular sekmesini inceleyin.',
    targetTab: 'announcements',
    source: 'builtin',
  },
  {
    title: 'Gönüllülük ve Dayanışma Ağı',
    detail:
      'Dernek faaliyetlerimize gönüllü destek verebilir veya dayanışma ağımız üzerinden hemşehrilerimize ulaşabilirsiniz.',
    targetTab: 'services',
    targetServiceTab: 'volunteer',
    source: 'builtin',
  },
];

const STORE_BUILTIN_PROMPT: BuiltInTemplate = {
  title: 'Satış sayfamıza hiç baktınız mı?',
  detail:
    'Derneğimizin Store satış sayfasındaki yöresel ve destek ürünlerini hemen inceleyebilirsiniz.',
  targetTab: 'store',
  source: 'store',
};

export function buildDailyNotificationsForDay(
  approvedWords: LugatEntry[],
  dayNumber: number,
  rawConfig: DailyNotificationConfig,
  poolItems: NotificationPoolItem[] = []
): DailyNotificationSpec[] {
  const config = normalizeDailyNotificationConfig(rawConfig, dayNumber);
  const dateKey = getIstanbulDateKeyFromDayNumber(dayNumber);
  const istanbulMidnightUtcMs = dayNumber * DAY_MS - ISTANBUL_OFFSET_MS;

  const count = config.dailyCount ?? DEFAULT_DAILY_COUNT;
  const times = (config.slotTimes || DEFAULT_DAILY_SLOT_TIMES).slice(0, count);
  const mode = normalizePoolMixMode(config.poolMixMode);
  const activePool = poolItems.filter(
    (item) => item && item.active !== false && item.title.trim() && item.detail.trim()
  );

  const word = getSequentialWordForDay(approvedWords, dayNumber, config.startDayNumber);
  const wordDetail = word
    ? `“${word.word}” — ${word.meaning}${word.example ? ` (${word.example})` : ''}`
    : 'Şıhlı Yöresel Sözlüğü’nden bugünün yöresel kelimesini hemen inceleyin.';

  const offsetDays = Math.max(0, dayNumber - config.startDayNumber);

  // Decide which slots on a day are reserved for pool items vs fixed built-ins
  const isPoolSlotIndex = (slotIdx: number): boolean => {
    if (activePool.length === 0) return false;
    if (mode === 'pool_only') return true;
    if (mode === 'pool_priority') {
      return count === 1 ? true : slotIdx > 0;
    }
    // balanced mode: slot 0 = Word of day, last slot (when count >= 3) = Store, middle slots = Pool
    if (count === 1) return false;
    if (count === 2) return slotIdx === 1;
    return slotIdx > 0 && slotIdx < count - 1;
  };

  let poolSlotsPerDay = 0;
  for (let i = 0; i < count; i++) {
    if (isPoolSlotIndex(i)) poolSlotsPerDay++;
  }

  let poolPosToday = 0;
  let builtInFallbackPos = 0;

  const specs: DailyNotificationSpec[] = [];
  for (let slotIdx = 0; slotIdx < count; slotIdx++) {
    const parsedTime = parseTimeToMinutes(times[slotIdx], DEFAULT_DAILY_SLOT_TIMES[slotIdx] || '12:00');
    const slotMs = istanbulMidnightUtcMs + parsedTime.totalMinutes * 60000;
    const slotNum = slotIdx + 1;

    if (isPoolSlotIndex(slotIdx)) {
      const globalTurn = offsetDays * poolSlotsPerDay + poolPosToday;
      poolPosToday++;
      const picked = getShuffledPoolItem(activePool, globalTurn, config.startDayNumber);
      if (picked) {
        specs.push({
          id: `not-daily-${dateKey}-${slotNum}`,
          slot: slotNum,
          slotTime: parsedTime.time,
          slotMinutes: parsedTime.totalMinutes,
          scheduledAtMs: slotMs,
          scheduledForIso: new Date(slotMs).toISOString(),
          title: picked.title,
          detail: picked.detail,
          targetTab: picked.targetTab || 'home',
          targetServiceTab: picked.targetServiceTab,
          source: 'pool',
        });
        continue;
      }
    }

    if (slotIdx === 0 && mode !== 'pool_only') {
      specs.push({
        id: `not-daily-${dateKey}-${slotNum}`,
        slot: slotNum,
        slotTime: parsedTime.time,
        slotMinutes: parsedTime.totalMinutes,
        scheduledAtMs: slotMs,
        scheduledForIso: new Date(slotMs).toISOString(),
        title: 'Bu kelimeyi biliyor muydunuz?',
        detail: wordDetail,
        targetTab: 'services',
        targetServiceTab: 'dictionary',
        wordTitle: word?.word,
        source: 'dictionary',
      });
      continue;
    }

    if (slotIdx === count - 1 && count >= 3 && mode === 'balanced') {
      specs.push({
        id: `not-daily-${dateKey}-${slotNum}`,
        slot: slotNum,
        slotTime: parsedTime.time,
        slotMinutes: parsedTime.totalMinutes,
        scheduledAtMs: slotMs,
        scheduledForIso: new Date(slotMs).toISOString(),
        title: STORE_BUILTIN_PROMPT.title,
        detail: STORE_BUILTIN_PROMPT.detail,
        targetTab: STORE_BUILTIN_PROMPT.targetTab,
        source: 'store',
      });
      continue;
    }

    const promptIdx =
      (offsetDays + builtInFallbackPos) % ROTATING_BUILTIN_PROMPTS.length;
    builtInFallbackPos++;
    const tpl = ROTATING_BUILTIN_PROMPTS[promptIdx] || ROTATING_BUILTIN_PROMPTS[0];
    specs.push({
      id: `not-daily-${dateKey}-${slotNum}`,
      slot: slotNum,
      slotTime: parsedTime.time,
      slotMinutes: parsedTime.totalMinutes,
      scheduledAtMs: slotMs,
      scheduledForIso: new Date(slotMs).toISOString(),
      title: tpl.title,
      detail: tpl.detail,
      targetTab: tpl.targetTab,
      targetServiceTab: tpl.targetServiceTab,
      source: tpl.source,
    });
  }

  return specs;
}

export function buildUpcomingDailyNotifications(
  lugatEntries: LugatEntry[],
  config: DailyNotificationConfig,
  daysAhead: number = 7,
  nowMs: number = Date.now(),
  poolItems: NotificationPoolItem[] = []
): DailyNotificationSpec[] {
  if (!config.enabled) return [];
  const approvedWords = lugatEntries.filter(
    (entry) => !entry.approvalStatus || entry.approvalStatus === 'approved'
  );
  const { dayNumber } = getIstanbulDateParts(nowMs);
  const upcoming: DailyNotificationSpec[] = [];

  for (let d = 0; d <= daysAhead; d++) {
    const specs = buildDailyNotificationsForDay(approvedWords, dayNumber + d, config, poolItems);
    for (const item of specs) {
      if (item.scheduledAtMs > nowMs + 5000) {
        upcoming.push(item);
      }
    }
  }
  return upcoming;
}

export function parseBulkNotificationLines(
  rawText: string,
  options: {
    defaultTitle?: string;
    defaultTargetTab?: NavTab;
  } = {}
): NotificationPoolItem[] {
  const defaultTitle =
    (options.defaultTitle || '').trim() || 'Şıhlı Yardımlaşma ve Dayanışma Derneği';
  const defaultTargetTab: NavTab = options.defaultTargetTab || 'home';
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const nowIso = new Date().toISOString();
  const baseTs = Date.now();
  const parsed: NotificationPoolItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    // Strip optional leading numbering like "1. " or "12) " if user pasted a numbered list
    const cleaned = lines[i].replace(/^\d{1,3}[.)]\s+/, '').trim();
    if (!cleaned) continue;

    let title = defaultTitle;
    let detail = cleaned;
    let targetTab: NavTab = defaultTargetTab;

    if (cleaned.includes('\t')) {
      const parts = cleaned.split('\t').map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        title = parts[0];
        detail = parts[1];
      }
    } else if (cleaned.includes('|')) {
      const parts = cleaned.split('|').map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        title = parts[0];
        detail = parts[1];
        const tabRaw = (parts[2] || '').toLowerCase();
        if (tabRaw.includes('duyuru')) targetTab = 'announcements';
        else if (tabRaw.includes('store') || tabRaw.includes('mağaza') || tabRaw.includes('satış')) {
          targetTab = 'store';
        } else if (tabRaw.includes('hizmet') || tabRaw.includes('sözlük')) {
          targetTab = 'services';
        }
      }
    } else if (cleaned.includes('::')) {
      const idx = cleaned.indexOf('::');
      const left = cleaned.slice(0, idx).trim();
      const right = cleaned.slice(idx + 2).trim();
      if (left && right) {
        title = left;
        detail = right;
      }
    } else if (cleaned.includes(' - ')) {
      const idx = cleaned.indexOf(' - ');
      const left = cleaned.slice(0, idx).trim();
      const right = cleaned.slice(idx + 3).trim();
      if (left && right && left.length <= 65) {
        title = left;
        detail = right;
      }
    }

    parsed.push({
      id: `pool-${baseTs}-${i}`,
      title: title.slice(0, 160),
      detail: detail.slice(0, 500),
      targetTab,
      active: true,
      createdAt: nowIso,
    });
  }

  return parsed;
}
