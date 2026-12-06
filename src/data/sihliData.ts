import type {
  AboutConfig,
  AdBannerItem,
  AidRequestRecord,
  AnnouncementItem,
  AppNotification,
  BankTransferConfig,
  BoardMember,
  BusScheduleRow,
  CommunityPost,
  ContactMessageRecord,
  CultureStory,
  DolmusStopRecord,
  EventApplication,
  GalleryPhoto,
  ImportantPhone,
  JobApplicationRecord,
  LugatEntry,
  MemberRecord,
  OfficialInstitutionRecord,
  OrderRecord,
  PrayerTimeRow,
  PromoSlide,
  SocialMediaConfig,
  StoreProduct,
  SurveyPollRecord,
  VolunteerApplication,
  YouTubeConfig,
} from '../types/sihli';
import { PDF_LUGAT_ENTRIES } from './lugatSeedData';

import heroMountainImg from '../assets/image/hero_sihli_mountains_1796038282290.jpg';
import cultureBannerImg from '../assets/image/banner_sihli_culture_1796038281330.jpg';
import productMugImg from '../assets/image/store_mug_ceramic_1796038281703.jpg';
import productTshirtImg from '../assets/image/store_tshirt_cotton_1796038283784.jpg';
import memberAvatarImg from '../assets/image/avatar_member_portrait_1796038283097.jpg';
import sihliLogoImg from '../assets/image/sihli-logo.png';
import sponsorConstructionBgImg from '../assets/image/sponsor_construction_bg_1796051392397.jpg';
import sponsorConstructionLogoImg from '../assets/image/sponsor_construction_logo_1796051391329.jpg';
import sponsorDairyBgImg from '../assets/image/sponsor_dairy_bg_1796051392909.jpg';
import sponsorDairyLogoImg from '../assets/image/sponsor_dairy_logo_1796051393007.jpg';
import sponsorAgriBgImg from '../assets/image/sponsor_agri_bg_1796051393465.jpg';
import sponsorAgriLogoImg from '../assets/image/sponsor_agri_logo_1796051393201.jpg';

export const SIHLI_LOGO_IMAGE = sihliLogoImg;
export const HERO_MOUNTAIN_IMAGE = heroMountainImg;
export const CULTURE_BANNER_IMAGE = cultureBannerImg;
export const PRODUCT_MUG_IMAGE = productMugImg;
export const PRODUCT_TSHIRT_IMAGE = productTshirtImg;
export const MEMBER_AVATAR_IMAGE = memberAvatarImg;

export const SPONSOR_CONSTRUCTION_BG = sponsorConstructionBgImg;
export const SPONSOR_CONSTRUCTION_LOGO = sponsorConstructionLogoImg;
export const SPONSOR_DAIRY_BG = sponsorDairyBgImg;
export const SPONSOR_DAIRY_LOGO = sponsorDairyLogoImg;
export const SPONSOR_AGRI_BG = sponsorAgriBgImg;
export const SPONSOR_AGRI_LOGO = sponsorAgriLogoImg;

const BUNDLED_ASSET_MAP: Array<[string, string]> = [
  ['avatar_member_portrait', memberAvatarImg],
  ['hero_sihli_mountains', heroMountainImg],
  ['banner_sihli_culture', cultureBannerImg],
  ['store_mug_ceramic', productMugImg],
  ['store_tshirt_cotton', productTshirtImg],
  ['sihli-logo', sihliLogoImg],
  ['sponsor_construction_bg', sponsorConstructionBgImg],
  ['sponsor_construction_logo', sponsorConstructionLogoImg],
  ['sponsor_dairy_bg', sponsorDairyBgImg],
  ['sponsor_dairy_logo', sponsorDairyLogoImg],
  ['sponsor_agri_bg', sponsorAgriBgImg],
  ['sponsor_agri_logo', sponsorAgriLogoImg],
];

export function resolveLocalAssetUrl(
  rawSrc?: string,
  fallbackSrc?: string
): string | undefined {
  if (!rawSrc || !rawSrc.trim()) return fallbackSrc;
  const trimmed = rawSrc.trim();
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  for (const [stem, bundledUrl] of BUNDLED_ASSET_MAP) {
    if (trimmed.includes(stem)) {
      return bundledUrl;
    }
  }
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/images/') ||
    trimmed.startsWith('../assets/')
  ) {
    return fallbackSrc || trimmed;
  }
  return trimmed;
}

export const DEFAULT_YOUTUBE_CONFIG: YouTubeConfig = {
  channelUrl: 'https://youtube.com/@sihli_app?si=1Y5SJOIh3djzRjgL',
  videoUrl: 'https://youtu.be/smpnQo2YMwQ?si=mslHBiUBczBhuMPB',
  title: 'ŞIHLI APP',
  description:
    'Yayla şenlikleri, köy belgeselleri, kültürel buluşmalar ve özel duyuru yayınlarımızı buradan izleyebilirsiniz.',
};

export const DEFAULT_SOCIAL_MEDIA_CONFIG: SocialMediaConfig = {
  instagramUrl: 'https://www.instagram.com/sihlidernegi',
  facebookUrl: 'https://www.facebook.com/sihlidernegi',
  twitterUrl: 'https://x.com/sihlidernegi',
  whatsappPhone: '05363737902',
};

export const ABB_405_OFFICIAL_URL = 'https://www.adana.bel.tr/tr/ulasim/otobus-saatleri';

export const ASSOCIATION_BANK_INFO: BankTransferConfig = {
  bankName: 'Ziraat Bankası · Adana Şubesi',
  accountHolder: 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
  iban: 'TR42 0001 0012 3456 7890 1234 01',
};

export const DEFAULT_10_EVENT_QUESTIONS: string[] = [
  'Etkinliğe hangi mahalle veya şehirden katılım sağlayacaksınız?',
  'Etkinlik alanına dernek servisiyle mi yoksa kendi aracınızla mı ulaşacaksınız?',
  'Yanınızda 18 yaş altı aile bireyi veya misafir bulunacak mı?',
  'Acil durumlarda ulaşılabilecek ikinci bir yakınınızın iletişim bilgisi nedir?',
  'Etkinlik boyunca gönüllü görev veya organizasyon desteği verebilir misiniz?',
  'Herhangi bir gıda alerjiniz veya özel beslenme tercihiniz var mı?',
  'İlk yardım veya sağlık alanında sertifikanız / deneyiminiz bulunuyor mu?',
  'Etkinlik saatleri boyunca tam katılım sağlayabilecek misiniz?',
  'Etkinlik fotoğraf ve video arşivinde yer almanızda sakınca var mı?',
  'Dernek yönetimine iletmek istediğiniz özel bir notunuz veya beklentiniz var mı?',
];

export const INITIAL_PROMO_SLIDES: PromoSlide[] = [
  {
    id: 'slide-1',
    kicker: 'Geleneksel Buluşma · 14 Haziran',
    title: 'Şıhlı Yayla Şenliği ve Kültür Günü',
    subtitle: 'Tüm hemşehrilerimizin katılımıyla Yayla Meydanı’nda ikramlar, halk oyunları ve yöresel müzik dinletisi.',
    ctaLabel: 'Etkinlik Detayları',
    targetTab: 'announcements',
    image: CULTURE_BANNER_IMAGE,
    published: true,
  },
  {
    id: 'slide-2',
    kicker: 'Şıhlı Resmi Store · Yeni Sezon',
    title: 'Şıhlı Koleksiyonu ile Derneğe Destek',
    subtitle: 'El yapımı taş seramik kupalar ve ağır gramajlı organik pamuk tişörtler şimdi stokta.',
    ctaLabel: 'Store’a Git',
    targetTab: 'store',
    image: PRODUCT_MUG_IMAGE,
    published: true,
  },
  {
    id: 'slide-3',
    kicker: 'Köy Albümü & Kültür',
    title: 'Şıhlı Sözlüğü ve Fotoğraf Galerisi Açıldı',
    subtitle: 'Yöresel kelimelerimizi yaşatın, köyümüzden çektiğiniz fotoğrafları galeriye ekleyin.',
    ctaLabel: 'Hizmetlere Git',
    targetTab: 'services',
    image: HERO_MOUNTAIN_IMAGE,
    published: true,
  },
];

export const INITIAL_AD_BANNERS: AdBannerItem[] = [
  {
    id: 'ad-1',
    sponsorName: 'Yılmaz İnşaat & Mimarlık',
    sector: 'İnşaat & Taş Mimari',
    logoImage: SPONSOR_CONSTRUCTION_LOGO,
    backgroundImage: SPONSOR_CONSTRUCTION_BG,
    headline: 'Anahtar Teslim Köy Evleri ve Yayla Projeleri',
    description:
      'Şıhlı, Tekir ve Akçatur hattında modern taş ve ahşap mimari danışmanlık hizmetlerinde dernek üyelerine özel %15 indirim ve ücretsiz keşif.',
    contactInfo: '0532 610 44 10',
    location: 'Merkez Mah. Atatürk Blv. No: 18, Seyhan / Adana',
    mapQuery: 'Adana Seyhan Ataturk Bulvari',
    ctaLabel: 'Sponsor Sayfası',
    slotLabel: 'Ana Sponsor Reklamı',
    tone: 'dark',
    isMainSponsor: true,
  },
  {
    id: 'ad-2',
    sponsorName: 'Yayla Doğal Süt & Bal Çiftliği',
    sector: 'Doğal Gıda & Yöresel Ürünler',
    logoImage: SPONSOR_DAIRY_LOGO,
    backgroundImage: SPONSOR_DAIRY_BG,
    headline: 'Şıhlı Yaylası’ndan Doğal Tereyağı ve Çiçek Balı',
    description:
      'Her Cuma Adana merkez, Akçatur ve ilçe adreslerine soğuk zincirle taze gönderim. Dernek üyelerine özel haftalık paketler.',
    contactInfo: '0544 820 19 35',
    location: 'Şıhlı Yayla Mevkii · Tekir Yolu Üzeri',
    mapQuery: 'Akcatekir Pozanti Adana',
    ctaLabel: 'Sponsor Sayfası',
    slotLabel: 'Yerel İşletme Sponsoru',
    tone: 'champagne',
  },
  {
    id: 'ad-3',
    sponsorName: 'Toros Tarım & Sulama Sistemleri',
    sector: 'Tarım Teknolojileri & Bahçe Ekipmanları',
    logoImage: SPONSOR_AGRI_LOGO,
    backgroundImage: SPONSOR_AGRI_BG,
    headline: 'Bağ, Bahçe ve Yayla Arazileri İçin Damla Sulama Çözümleri',
    description:
      'Şıhlı ve Akçatur çevresindeki üreticilerimize güneş enerjili sulama sistemleri ve tarım ekipmanlarında ücretsiz projelendirme.',
    contactInfo: '0535 740 82 15',
    location: 'Akçatur Bulvarı No: 46, Adana',
    mapQuery: 'Adana Seyhan',
    ctaLabel: 'Sponsor Sayfası',
    slotLabel: 'Bölge Destek Sponsoru',
    tone: 'dark',
  },
];

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-cenaze-1',
    category: 'cenaze',
    title: 'Merhum Hacı Hasan Demir Vefat İlanı',
    summary: 'Yukarı Mahalle sakinlerinden Hacı Hasan Demir hakkın rahmetine kavuşmuştur.',
    description:
      'Köyümüz Yukarı Mahalle sakinlerinden merhum İsmail oğlu Hacı Hasan Demir vefat etmiştir. Cenazesi bugün öğle namazına müteakip Şıhlı Merkez Camii’nden kaldırılarak aile kabristanına defnedilecektir.',
    dateLabel: '30 Kasım 2026',
    timeLabel: '13:30',
    location: 'Şıhlı Merkez Mezarlığı',
    burialDate: '30 Kasım 2026',
    burialTime: '13:30 (Öğle Namazı Müteakip)',
    burialPlace: 'Şıhlı Yukarı Mahalle Aile Kabristanı',
    condolenceHouse: 'Şıhlı Kültür Evi Taziye Salonu',
    condolenceLocation: 'Şıhlı Merkez Mahallesi, Camii Yanı No: 2, Develi / Kayseri',
    condolenceMapQuery: 'Develi Sihli Koy Meydani Kayseri',
    mapQuery: 'Develi Sihli Koy Meydani Kayseri',
    contactName: 'Mustafa Demir (Oğlu)',
    contactPhone: '0532 418 74 20',
    approvalStatus: 'approved',
    published: true,
    createdAt: '2 saat önce',
  },
  {
    id: 'ann-dugun-1',
    category: 'dugun',
    title: 'Elif Kaya & Emre Arslan Düğün Daveti',
    summary: 'Kaya ve Arslan ailelerinin mutlu gününe tüm Şıhlı halkı davetlidir.',
    description:
      'Sevgili evlatlarımız Elif ve Emre’nin düğün merasiminde siz değerli hemşehrilerimizi de aramızda görmekten büyük onur duyarız. Yemek ikramı saat 17:00’de başlayacaktır.',
    dateLabel: '6 Aralık 2026',
    timeLabel: '18:30 – 23:00',
    location: 'Şıhlı Sosyal Tesisleri Düğün Salonu',
    mapQuery: 'Sihli Sosyal Tesisleri',
    contactName: 'Ahmet Kaya',
    contactPhone: '0544 309 11 85',
    approvalStatus: 'approved',
    published: true,
    createdAt: 'Dün',
  },
  {
    id: 'ann-dugun-12aralik',
    category: 'dugun',
    title: 'Zeynep Karahan & Mehmet Doğan Düğün Daveti',
    summary: 'Karahan ve Doğan ailelerinin 12 Aralık 2026 düğün merasimine tüm hemşehrilerimiz davetlidir.',
    description:
      '12 Aralık 2026 Cumartesi akşamı Şıhlı Sosyal Tesisleri Düğün Salonunda gerçekleştirilecek düğün merasimimizde sizleri de aramızda görmekten mutluluk duyarız.',
    dateLabel: '12 Aralık 2026',
    timeLabel: '18:30 – 23:00',
    location: 'Şıhlı Sosyal Tesisleri Düğün Salonu',
    mapQuery: 'Sihli Sosyal Tesisleri',
    contactName: 'Hasan Karahan',
    contactPhone: '0535 714 28 90',
    approvalStatus: 'approved',
    published: true,
    createdAt: '2 gün önce',
  },
  {
    id: 'ann-dugun-pending-1',
    category: 'dugun',
    title: 'Merve Şahin & Kemal Yıldız Nişan Merasimi',
    summary: 'Üye tarafından eklenen nişan tarihi yönetici onayı bekliyor.',
    description:
      'Şıhlı Orta Mahalle sakinlerinden Şahin ailesinin nişan cemiyeti için 19 Aralık Cumartesi saat 15:00 tarihi talep edilmektedir.',
    dateLabel: '19 Aralık 2026',
    timeLabel: '15:00 – 19:00',
    location: 'Şıhlı Kültür Konağı Çok Amaçlı Salon',
    contactName: 'Murat Şahin',
    contactPhone: '0533 901 44 27',
    submittedBy: 'Murat Şahin',
    approvalStatus: 'pending',
    published: false,
    createdAt: '1 saat önce',
  },
  {
    id: 'ann-dugun-ahmet',
    category: 'dugun',
    title: 'Yıldırım Ailesi Mevlid ve Sünnet Cemiyeti',
    summary: 'Ahmet Yıldırım tarafından eklenen cemiyet talebi yönetici yanıtı içerir.',
    description:
      'Köy konağı bahçesinde ikindi namazı sonrası mevlid ve yemek ikramı için 27 Aralık Pazar günü salon ve masa tahsisi talep edilmektedir.',
    dateLabel: '27 Aralık 2026',
    timeLabel: '14:30 – 18:30',
    location: 'Şıhlı Kültür Konağı Bahçesi',
    contactName: 'Ahmet Yıldırım',
    contactPhone: '0533 412 67 89',
    submittedBy: 'Ahmet Yıldırım',
    approvalStatus: 'pending',
    published: false,
    createdAt: '2 saat önce',
    replies: [
      {
        id: 'rep-dugun-ahmet-1',
        senderRole: 'admin',
        senderName: 'Mehmet Yılmaz (Yönetici)',
        text: 'Ahmet Bey, 27 Aralık için bahçe müsait görünüyor. Tahmini misafir sayınızı ve masa ihtiyacınızı buradan yazabilir misiniz?',
        createdAt: '45 dk önce',
      },
    ],
  },
  {
    id: 'ann-etkinlik-1',
    category: 'etkinlik',
    title: 'Kapadokya & Erciyes Gençlik Kültür Gezisi',
    summary: '70 kişi ile sınırlı kontenjanlı kültür gezisi için başvuru formu aktif.',
    description:
      'Derneğimiz gençlik ve kültür komisyonu tarafından düzenlenen günübirlik kültür gezimiz 70 kişilik kontenjan ile sınırlıdır. Katılmak isteyen üyelerimizin başvuru formundaki soruları yanıtlaması gerekmektedir; başvurular yönetim kurulu tarafından değerlendirilecektir.',
    dateLabel: '12 Aralık 2026',
    timeLabel: '08:00 – 19:30',
    location: 'Şıhlı Köy Meydanı Hareket Noktası',
    mapQuery: 'Sihli Camlibel',
    contactName: 'Selim Aydın (Etkinlik Sorumlusu)',
    contactPhone: '0535 612 90 44',
    image: HERO_MOUNTAIN_IMAGE,
    capacityType: 'limited',
    capacityLimit: 70,
    eventQuestions: DEFAULT_10_EVENT_QUESTIONS,
    approvalStatus: 'approved',
    published: true,
    createdAt: '2 gün önce',
  },
  {
    id: 'ann-etkinlik-2',
    category: 'etkinlik',
    title: 'Köy Meydanı Fidan Dikimi ve Semaver Buluşması',
    summary: 'Herkese açık sınırsız katılım · 250 çam fidanı toprakla buluşuyor.',
    description:
      'Şıhlı Doğa ve Gençlik Komisyonu olarak gelecek nesillere daha yeşil bir vadi bırakmak amacıyla Çamlıbel yamacında herkese açık fidan dikim etkinliği düzenliyoruz. Etkinlik sonrası meydanda semaver çayı ikramı yapılacaktır.',
    dateLabel: '20 Aralık 2026',
    timeLabel: '10:00 – 14:30',
    location: 'Çamlıbel Mevkii Başlangıç Noktası',
    mapQuery: 'Sihli Camlibel',
    contactName: 'Selim Aydın',
    contactPhone: '0535 612 90 44',
    image: CULTURE_BANNER_IMAGE,
    capacityType: 'unlimited',
    approvalStatus: 'approved',
    published: true,
    createdAt: '3 gün önce',
  },
  {
    id: 'ann-is-1',
    category: 'is',
    title: 'Muhasebe ve Finans Uzmanı',
    companyName: 'Anadolu Taş & Mermer A.Ş.',
    summary: 'Tam zamanlı · Merkez Ofis',
    description:
      'Şirketimizin merkez muhasebe departmanında görevlendirilmek üzere ön muhasebe, e-fatura ve beyanname süreçlerine hakim çalışma arkadaşı aranmaktadır.',
    dateLabel: 'Son Başvuru: 18 Aralık 2026',
    location: 'İlçe Sanayi Bölgesi · Servis İmkanı Mevcut',
    mapQuery: 'Kayseri Develi Organize Sanayi',
    employmentType: 'Tam Zamanlı · Hafta İçi 08:30 – 17:30',
    salaryRange: 'Dolgun Ücret + Yemek + Servis',
    requirements: [
      'Üniversitelerin İktisat, İşletme veya Maliye bölümlerinden mezun',
      'Logo veya Mikro muhasebe yazılımlarında en az 2 yıl deneyim',
      'MS Excel raporlama araçlarına hakimiyet',
      'Şıhlı ve çevre mahallelere sağlanan personel servisi güzergahında ikamet',
    ],
    contactName: 'Metin Kaya (Mali İşler Yöneticisi)',
    contactPhone: '0533 780 15 62',
    approvalStatus: 'approved',
    published: true,
    createdAt: '3 gün önce',
  },
  {
    id: 'ann-is-2',
    category: 'is',
    title: 'Elektrik Bakım Teknisyeni',
    companyName: 'Kuzey Enerji Dağıtım Ltd.',
    summary: 'Vardiyalı · Saha Operasyonu',
    description:
      'Bölgesel enerji nakil hatları ve trafo bakım operasyonlarında görev alacak belgeli teknisyen aranmaktadır.',
    dateLabel: 'Son Başvuru: 22 Aralık 2026',
    location: 'Şıhlı Bölge Şefliği',
    mapQuery: 'Sihli Bolge Sefligi',
    employmentType: 'Tam Zamanlı · Tam Sigorta',
    salaryRange: 'Sektör Ortalaması Üzeri + Prim',
    requirements: [
      'Meslek Lisesi veya MYO Elektrik bölümü mezunu',
      'EKAT belgesine ve B sınıfı sürücü belgesine sahip',
      'Saha koşullarında ekip çalışmasına yatkın',
    ],
    contactName: 'Hakan Özdemir (Teknik Müdür)',
    contactPhone: '0530 214 66 90',
    approvalStatus: 'approved',
    published: true,
    createdAt: '4 gün önce',
  },
  {
    id: 'ann-is-pending-1',
    category: 'is',
    title: 'Ağır Vasıta Şoförü (SRC Belgeli)',
    companyName: 'Yılmaz Lojistik & Nakliyat',
    summary: 'Üye tarafından gönderildi · Yönetici onayı bekliyor',
    description:
      'Kayseri – Ankara – İstanbul hattında kapalı kasa tır taşımacılığı yapacak, SRC-4 ve psikoteknik belgesine sahip deneyimli şoför alınacaktır. Aylık prim ve konaklama desteği sağlanır.',
    dateLabel: '30 Kasım 2026',
    location: 'Develi Lojistik Garajı / Kayseri',
    mapQuery: 'Develi Kayseri',
    employmentType: 'Tam Zamanlı',
    contactName: 'Kemal Yılmaz',
    contactPhone: '0536 412 88 05',
    submittedBy: 'Ayşe Karadağ',
    approvalStatus: 'pending',
    published: false,
    createdAt: '35 dk önce',
  },
];

export const INITIAL_EVENT_APPLICATIONS: EventApplication[] = [
  {
    id: 'eapp-1',
    eventId: 'ann-etkinlik-1',
    eventTitle: 'Kapadokya & Erciyes Gençlik Kültür Gezisi',
    applicantName: 'Ayşe Karadağ',
    applicantPhone: '0542 419 88 10',
    answers: [
      { question: DEFAULT_10_EVENT_QUESTIONS[0], answer: 'Çeşme Başı Mahallesi' },
      { question: DEFAULT_10_EVENT_QUESTIONS[1], answer: 'Dernek servisi ile katılacağım' },
      { question: DEFAULT_10_EVENT_QUESTIONS[2], answer: 'Hayır, tek katılıyorum' },
      { question: DEFAULT_10_EVENT_QUESTIONS[3], answer: 'Hasan Karadağ · 0532 110 22 33' },
      { question: DEFAULT_10_EVENT_QUESTIONS[4], answer: 'Evet, organizasyon ekibine destek verebilirim' },
      { question: DEFAULT_10_EVENT_QUESTIONS[5], answer: 'Yok' },
      { question: DEFAULT_10_EVENT_QUESTIONS[6], answer: 'Temel ilk yardım sertifikam var' },
      { question: DEFAULT_10_EVENT_QUESTIONS[7], answer: 'Evet, tam gün katılacağım' },
      { question: DEFAULT_10_EVENT_QUESTIONS[8], answer: 'Sakınca yok' },
      { question: DEFAULT_10_EVENT_QUESTIONS[9], answer: 'Sabah kalkış saati çok uygun, teşekkürler' },
    ],
    status: 'approved',
    submittedAt: 'Dün',
  },
  {
    id: 'eapp-2',
    eventId: 'ann-etkinlik-1',
    eventTitle: 'Kapadokya & Erciyes Gençlik Kültür Gezisi',
    applicantName: 'Murat Şahin',
    applicantPhone: '0533 901 44 27',
    answers: [
      { question: DEFAULT_10_EVENT_QUESTIONS[0], answer: 'Orta Mahalle' },
      { question: DEFAULT_10_EVENT_QUESTIONS[1], answer: 'Dernek servisi' },
      { question: DEFAULT_10_EVENT_QUESTIONS[2], answer: 'Evet, 1 çocuğum ile' },
      { question: DEFAULT_10_EVENT_QUESTIONS[3], answer: 'Ali Şahin · 0535 440 99 11' },
      { question: DEFAULT_10_EVENT_QUESTIONS[4], answer: 'Fotoğraf çekiminde yardımcı olabilirim' },
      { question: DEFAULT_10_EVENT_QUESTIONS[5], answer: 'Yok' },
      { question: DEFAULT_10_EVENT_QUESTIONS[6], answer: 'Hayır' },
      { question: DEFAULT_10_EVENT_QUESTIONS[7], answer: 'Evet' },
      { question: DEFAULT_10_EVENT_QUESTIONS[8], answer: 'Onaylıyorum' },
      { question: DEFAULT_10_EVENT_QUESTIONS[9], answer: 'Yok' },
    ],
    status: 'pending',
    submittedAt: '3 saat önce',
  },
  {
    id: 'eapp-3',
    eventId: 'ann-etkinlik-1',
    eventTitle: 'Kapadokya & Erciyes Gençlik Kültür Gezisi',
    applicantName: 'Zehra Aksoy',
    applicantPhone: '0545 312 67 09',
    answers: [
      { question: DEFAULT_10_EVENT_QUESTIONS[0], answer: 'Yayla Yolu' },
      { question: DEFAULT_10_EVENT_QUESTIONS[1], answer: 'Kendi aracım ile geleceğim' },
      { question: DEFAULT_10_EVENT_QUESTIONS[2], answer: 'Hayır' },
      { question: DEFAULT_10_EVENT_QUESTIONS[3], answer: 'Mehmet Aksoy · 0532 800 12 12' },
      { question: DEFAULT_10_EVENT_QUESTIONS[4], answer: 'Evet' },
      { question: DEFAULT_10_EVENT_QUESTIONS[5], answer: 'Glutensiz besleniyorum' },
      { question: DEFAULT_10_EVENT_QUESTIONS[6], answer: 'Hemşireyim' },
      { question: DEFAULT_10_EVENT_QUESTIONS[7], answer: 'Evet' },
      { question: DEFAULT_10_EVENT_QUESTIONS[8], answer: 'Uygun' },
      { question: DEFAULT_10_EVENT_QUESTIONS[9], answer: 'Sağlık ekibine destek olabilirim' },
    ],
    status: 'pending',
    submittedAt: '40 dk önce',
  },
];

export const INITIAL_VOLUNTEER_AREAS: string[] = [
  'Gençlik & Etkinlik Koordinasyonu',
  'Taziye & Cenaze Hizmetleri',
  'Sağlık & Yaşlı Ziyareti',
  'Eğitim & Öğrenci Burs Komisyonu',
  'Köy Çevre & Fidan Dikimi',
];

export const INITIAL_VOLUNTEERS: VolunteerApplication[] = [
  {
    id: 'vol-1',
    fullName: 'Selim Aydın',
    phone: '0535 612 90 44',
    neighborhood: 'Yukarı Mahalle',
    skillArea: 'Gençlik & Etkinlik Koordinasyonu',
    note: 'Hafta sonu fidan dikimi ve gezi koordinasyonunda aktif görev alabilirim.',
    status: 'Onaylandı',
    dateLabel: '25 Kasım 2026',
  },
  {
    id: 'vol-2',
    fullName: 'Zehra Aksoy',
    phone: '0545 312 67 09',
    neighborhood: 'Yayla Yolu',
    skillArea: 'Sağlık & Yaşlı Ziyareti',
    note: 'Köyümüzdeki yaşlılarımızın sağlık taraması ve ilaç takibi konusunda gönüllü olmak istiyorum.',
    status: 'Bekliyor',
    dateLabel: '29 Kasım 2026',
  },
  {
    id: 'vol-3',
    fullName: 'Emre Arslan',
    phone: '0541 280 55 18',
    neighborhood: 'Orta Mahalle',
    skillArea: 'Taziye & Cenaze Hizmetleri',
    note: 'Taziye ve cenaze günlerinde servis ve düzen organizasyonuna katılabilirim.',
    status: 'Bekliyor',
    dateLabel: '30 Kasım 2026',
  },
];

export const INITIAL_JOB_APPLICATIONS: JobApplicationRecord[] = [
  {
    id: 'japp-1',
    jobId: 'ann-is-1',
    jobTitle: 'Muhasebe ve Finans Uzmanı',
    companyName: 'Anadolu Taş & Mermer A.Ş.',
    applicantName: 'Zehra Aksoy',
    applicantPhone: '0545 312 67 09',
    note: 'İşletme mezunuyum, 3 yıl Logo Tiger ve e-fatura deneyimim var.',
    status: 'Değerlendiriliyor',
    dateLabel: '29 Kasım 2026',
  },
  {
    id: 'japp-2',
    jobId: 'ann-is-2',
    jobTitle: 'Elektrik Bakım Teknisyeni',
    companyName: 'Kuzey Enerji Dağıtım Ltd.',
    applicantName: 'Murat Şahin',
    applicantPhone: '0533 901 44 27',
    note: 'MYO Elektrik mezunuyum, EKAT belgem ve B sınıfı ehliyetim mevcut.',
    status: 'Onaylandı',
    dateLabel: '28 Kasım 2026',
  },
];

export const INITIAL_CONTACT_MESSAGES: ContactMessageRecord[] = [
  {
    id: 'cnt-ahmet-1',
    senderName: 'Ahmet Yıldırım',
    senderPhone: '0533 412 67 89',
    subject: 'Yayla Yolu Su Deposu & Köy Konağı Randevusu',
    message: 'Orta Mahalledeki ailemiz için Aralık sonu cemiyet hazırlığında kültür konağı masa-sandalye desteği alabilir miyiz?',
    status: 'Yanıtlandı',
    dateLabel: '30 Kasım 2026',
    replies: [
      {
        id: 'rep-cnt-ahmet-1',
        senderRole: 'admin',
        senderName: 'Mehmet Yılmaz (Yönetici)',
        text: 'Merhaba Ahmet Bey, elbette destek sağlarız. Kaç adet masa-sandalye ve hangi saat aralığı için planladığınızı buradan yanıtlayabilirsiniz.',
        createdAt: '35 dk önce',
      },
    ],
  },
  {
    id: 'cnt-1',
    senderName: 'Ayşe Karadağ',
    senderPhone: '0542 419 88 10',
    subject: 'Üye Kayıt & Aidat Bilgisi',
    message: 'Üniversite burs fonu için düzenli aylık katkı talimatı hakkında bilgi almak istiyorum.',
    status: 'Yanıtlandı',
    dateLabel: '28 Kasım 2026',
  },
  {
    id: 'cnt-2',
    senderName: 'Burak Tan',
    senderPhone: '0538 712 40 99',
    subject: 'Köy Konağı Etkinlik Salonu',
    message: 'Aralık ayı sonu aile buluşması için salon müsaitlik durumunu öğrenebilir miyim?',
    status: 'Yeni',
    dateLabel: '30 Kasım 2026',
  },
];

export const INITIAL_AID_REQUESTS: AidRequestRecord[] = [
  {
    id: 'aid-ahmet-1',
    applicantName: 'Ahmet Yıldırım',
    applicantPhone: '0533 412 67 89',
    category: 'Eğitim & Öğrenci Bursu',
    title: 'Yeğenim İçin Kışlık Kırtasiye & Sınav Kaynak Desteği',
    detail: 'Orta Mahalleden lise son sınıf öğrencisi yeğenim için deneme seti ve kırtasiye desteği talebinde bulunuyorum.',
    status: 'İnceleniyor',
    dateLabel: '30 Kasım 2026',
    replies: [
      {
        id: 'rep-aid-ahmet-1',
        senderRole: 'admin',
        senderName: 'Ayşe Karadağ (Burs Komisyonu)',
        text: 'Talebiniz komisyonumuza ulaştı Ahmet Bey. Öğrencinin alan bilgisini (Sayısal/Eşit Ağırlık) buradan paylaşırsanız uygun seti hazırlayalım.',
        createdAt: '1 saat önce',
      },
    ],
  },
  {
    id: 'aid-1',
    applicantName: 'Fatma Öztürk',
    applicantPhone: '0539 614 22 70',
    category: 'Eğitim & Öğrenci Bursu',
    title: 'Üniversite Öğrencisi Dönemlik Kitap & Kırtasiye Desteği',
    detail: 'Çukurova Üniversitesi Mühendislik 2. sınıf öğrencimiz için dönemlik ders materyali desteği talep ediyoruz.',
    status: 'Onaylandı',
    dateLabel: '27 Kasım 2026',
  },
  {
    id: 'aid-2',
    applicantName: 'Emre Arslan',
    applicantPhone: '0541 280 55 18',
    category: 'Sağlık & İlaç Desteği',
    title: 'Fizik Tedavi Ulaşım Desteği',
    detail: 'Yukarı Mahallede yaşayan yaşlı aile bireyimizin haftalık hastane ulaşımı için destek rica ediyoruz.',
    status: 'İnceleniyor',
    dateLabel: '30 Kasım 2026',
  },
];

export const INITIAL_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    authorName: 'Mehmet Yılmaz',
    authorLocation: 'Yukarı Mahalle',
    authorAvatar: MEMBER_AVATAR_IMAGE,
    isOwn: true,
    content:
      'Sabahın ilk ışıklarıyla Şıhlı vadisinin görünümü. Sonbahar sisi dağların üzerinden çekilirken köyümüz bambaşka bir huzura bürünüyor.',
    image: HERO_MOUNTAIN_IMAGE,
    createdAt: '45 dk önce',
    likes: 38,
    likedByMe: false,
    comments: [
      {
        id: 'c-1',
        authorName: 'Zeynep Karahan',
        text: 'Memleket hasretimizi bir nebze olsun dindirdi, emeğinize sağlık.',
        timeAgo: '20 dk önce',
      },
      {
        id: 'c-2',
        authorName: 'İbrahim Çetin',
        text: 'Maşallah, yayla yolu da tertemiz görünüyor.',
        timeAgo: '12 dk önce',
      },
    ],
  },
  {
    id: 'post-2',
    authorName: 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
    authorLocation: 'Dernek Merkezi',
    content:
      'Hafta sonu dernek konağımızda büyüklerimizle çay sohbeti ve köy arşivi fotoğraflarını tasnif çalışmamız gerçekleşti. Katılan tüm gönüllülerimize teşekkür ederiz.',
    image: CULTURE_BANNER_IMAGE,
    createdAt: '5 saat önce',
    likes: 64,
    likedByMe: true,
    comments: [
      {
        id: 'c-3',
        authorName: 'Ali Rıza Şahin',
        text: 'Çok kıymetli bir çalışma, dijital arşivi merakla bekliyoruz.',
        timeAgo: '3 saat önce',
      },
    ],
  },
];

export const INITIAL_GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: 'gal-1',
    title: 'Sabah Sisinde Şıhlı Vadisi',
    album: 'Yayla & Doğa',
    photographer: 'Mehmet Yılmaz',
    dateLabel: 'Kasım 2026',
    image: HERO_MOUNTAIN_IMAGE,
    caption: 'Yukarı mahalleden gün doğumu ve karşı yayla sırtları.',
  },
  {
    id: 'gal-2',
    title: 'Taş Avluda Çay Sohbeti',
    album: 'Köy Meydanı',
    photographer: 'Dernek Arşivi',
    dateLabel: 'Ekim 2026',
    image: CULTURE_BANNER_IMAGE,
    caption: 'Büyüklerimizle hafta sonu meydan buluşması ve semaver keyfi.',
  },
  {
    id: 'gal-3',
    title: 'Dernek Hatıra Kupası Çekimi',
    album: 'Etkinlikler',
    photographer: 'Gençlik Kolu',
    dateLabel: 'Eylül 2026',
    image: PRODUCT_MUG_IMAGE,
    caption: 'Yayla şenliği standımız için hazırlanan özel seri taş kupalar.',
  },
  {
    id: 'gal-4',
    title: 'Miras Koleksiyonu Hazırlığı',
    album: 'Etkinlikler',
    photographer: 'Dernek Arşivi',
    dateLabel: 'Ağustos 2026',
    image: PRODUCT_TSHIRT_IMAGE,
    caption: 'Gençlik bursu yararına hazırlanan işlemeli organik tekstil serisi.',
  },
];

export const INITIAL_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-1',
    name: 'Şıhlı Dağ Silüetli Taş Kupa',
    category: 'Kupa Bardak',
    price: 340,
    description: 'Mat kırık beyaz stoneware seramik gövde, fırınlanmış bordo Şıhlı dağ amblemi. 330 ml hacim.',
    image: PRODUCT_MUG_IMAGE,
    accentTone: 'bg-[#F0EFEA]',
    inStock: true,
  },
  {
    id: 'prod-2',
    name: 'Şıhlı Miras Organik Tişört',
    category: 'Tişört',
    price: 680,
    description: '240 gsm ağır gramaj %100 organik penye pamuk, göğüste zarif nakış işlemeli arma.',
    image: PRODUCT_TSHIRT_IMAGE,
    accentTone: 'bg-[#EAE7E1]',
    inStock: true,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 'prod-3',
    name: 'Bordo-Şampanya Yün Atkı',
    category: 'Atkı',
    price: 490,
    description: 'Kışlık ince dokuma akrilik-yün karışımı, bordo zemin üzerine şampanya altın kenar şeritli özel seri.',
    accentTone: 'bg-[#981F35]/8',
    inStock: true,
  },
  {
    id: 'prod-4',
    name: 'Pirinç Kaplama Köy Anahtarlık',
    category: 'Anahtarlık',
    price: 195,
    description: 'Lazer kazıma Şıhlı koordinatları ve dağ motifi işlenmiş dayanıklı metal anahtarlık.',
    accentTone: 'bg-[#C4A46B]/15',
    inStock: true,
  },
];

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'ORD-2409',
    customerName: 'Mehmet Yılmaz',
    customerPhone: '0532 555 12 34',
    itemsSummary: '1× Şıhlı Dağ Silüetli Taş Kupa, 1× Pirinç Anahtarlık',
    totalAmount: 535,
    paymentMethod: 'Havale / EFT',
    paymentVerified: true,
    transferReference: 'Mehmet Yılmaz · Dekont #99412',
    deliveryLocation: 'Akçatur Cad. No: 8, Seyhan / Adana',
    status: 'Teslimata İletildi',
    date: '28 Kasım 2026',
  },
  {
    id: 'ORD-2410',
    customerName: 'Fatma Öztürk',
    customerPhone: '0539 614 22 70',
    itemsSummary: '2× Şıhlı Miras Organik Tişört (L)',
    totalAmount: 1360,
    paymentMethod: 'Havale / EFT',
    paymentVerified: false,
    transferReference: 'Fatma Öztürk · Ziraat FAST',
    deliveryLocation: 'Şıhlı Köyü, Yukarı Mahalle No: 24',
    status: 'Havale/EFT Onayı Bekliyor',
    date: '29 Kasım 2026',
  },
  {
    id: 'ORD-2411',
    customerName: 'Burak Tan',
    customerPhone: '0538 712 40 99',
    itemsSummary: '1× Bordo-Şampanya Yün Atkı',
    totalAmount: 490,
    paymentMethod: 'Elden Nakit Ödeme',
    paymentVerified: true,
    deliveryLocation: 'Dernek Merkezi Elden Teslim (Kültür Konağı)',
    status: 'Onaylandı & Hazırlanıyor',
    date: '30 Kasım 2026',
  },
];

export const INITIAL_MEMBERS: MemberRecord[] = [
  {
    id: 'mem-1',
    fullName: 'Mehmet Yılmaz',
    firstName: 'Mehmet',
    lastName: 'Yılmaz',
    phone: '0532 555 12 34',
    password: '123456',
    neighborhood: 'Yukarı Mahalle',
    villageAddress: 'Şıhlı Köyü, Yukarı Mahalle No: 12',
    adanaAddress: 'Akçatur Cad. No: 8, Seyhan / Adana',
    role: 'Yönetici',
    status: 'Aktif',
    joinedDate: '12 Ocak 2024',
    avatar: MEMBER_AVATAR_IMAGE,
  },
  {
    id: 'mem-ahmet',
    fullName: 'Ahmet Yıldırım',
    firstName: 'Ahmet',
    lastName: 'Yıldırım',
    phone: '0533 412 67 89',
    password: '123456',
    neighborhood: 'Orta Mahalle',
    villageAddress: 'Şıhlı Köyü, Orta Mahalle No: 22',
    adanaAddress: 'Turgut Özal Blv. No: 45, Çukurova / Adana',
    role: 'Üye',
    status: 'Aktif',
    joinedDate: '15 Nisan 2025',
  },
  {
    id: 'mem-2',
    fullName: 'Ayşe Karadağ',
    firstName: 'Ayşe',
    lastName: 'Karadağ',
    phone: '0542 419 88 10',
    password: '123456',
    neighborhood: 'Çeşme Başı',
    villageAddress: 'Şıhlı Köyü, Çeşme Başı Mevkii No: 5',
    adanaAddress: 'Ziyapaşa Mah. Atatürk Cad. No: 42, Seyhan / Adana',
    role: 'Üye',
    status: 'Aktif',
    joinedDate: '19 Mart 2025',
  },
  {
    id: 'mem-3',
    fullName: 'Murat Şahin',
    firstName: 'Murat',
    lastName: 'Şahin',
    phone: '0533 901 44 27',
    password: '123456',
    neighborhood: 'Orta Mahalle',
    villageAddress: 'Şıhlı Köyü, Orta Mahalle No: 18',
    adanaAddress: 'Gürselpaşa Mah. 75210 Sk. No: 14, Seyhan / Adana',
    role: 'Üye',
    status: 'Onay Bekliyor',
    joinedDate: '29 Kasım 2026',
  },
  {
    id: 'mem-4',
    fullName: 'Zehra Aksoy',
    firstName: 'Zehra',
    lastName: 'Aksoy',
    phone: '0545 312 67 09',
    password: '123456',
    neighborhood: 'Yayla Yolu',
    villageAddress: 'Şıhlı Köyü, Yayla Yolu No: 9',
    adanaAddress: 'Huzurevleri Mah. Türkmenbaşı Blv. No: 31, Çukurova / Adana',
    role: 'Üye',
    status: 'Onay Bekliyor',
    joinedDate: '30 Kasım 2026',
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'not-1',
    title: 'Yeni Taziye Duyurusu',
    detail: 'Hacı Hasan Demir’in defin ve taziye konumu yayınlandı.',
    timeLabel: '2 sa önce',
    read: false,
    targetTab: 'announcements',
  },
  {
    id: 'not-2',
    title: 'Siparişiniz Kargoya Verildi',
    detail: 'ORD-2409 numaralı siparişiniz kargo şubesine teslim edildi.',
    timeLabel: '1 gün önce',
    read: false,
    targetTab: 'profile',
  },
  {
    id: 'not-3',
    title: 'Onay Bekleyen İşlemler Var',
    detail: 'Yönetici panelinden bekleyen üyelik, düğün, iş ilanı ve etkinlik başvurularını inceleyin.',
    timeLabel: 'Bugün',
    read: true,
    targetTab: 'dashboard',
  },
];

export const PRAYER_TIMES: PrayerTimeRow[] = [
  { name: 'İmsak', time: '06:04' },
  { name: 'Güneş', time: '07:32' },
  { name: 'Öğle', time: '12:44', isNext: true },
  { name: 'İkindi', time: '15:23' },
  { name: 'Akşam', time: '17:44' },
  { name: 'Yatsı', time: '19:07' },
];

export const INITIAL_BUS_SCHEDULES: BusScheduleRow[] = [
  {
    id: 'bus-405-1',
    lineCode: '405',
    direction: 'Adana → Pozantı',
    departureLocation: 'Adana Kalkış',
    departureTime: '06:30',
    arrivalLocation: 'Pozantı Varış',
    arrivalTime: '08:15',
  },
  {
    id: 'bus-405-2',
    lineCode: '405',
    direction: 'Adana → Pozantı',
    departureLocation: 'Adana Kalkış',
    departureTime: '10:30',
    arrivalLocation: 'Pozantı Varış',
    arrivalTime: '12:15',
  },
  {
    id: 'bus-405-3',
    lineCode: '405',
    direction: 'Adana → Pozantı',
    departureLocation: 'Adana Kalkış',
    departureTime: '14:30',
    arrivalLocation: 'Pozantı Varış',
    arrivalTime: '16:15',
  },
  {
    id: 'bus-405-4',
    lineCode: '405',
    direction: 'Adana → Pozantı',
    departureLocation: 'Adana Kalkış',
    departureTime: '18:00',
    arrivalLocation: 'Pozantı Varış',
    arrivalTime: '19:45',
  },
  {
    id: 'bus-405-5',
    lineCode: '405',
    direction: 'Pozantı → Adana',
    departureLocation: 'Pozantı Kalkış',
    departureTime: '07:30',
    arrivalLocation: 'Adana Varış',
    arrivalTime: '09:15',
  },
  {
    id: 'bus-405-6',
    lineCode: '405',
    direction: 'Pozantı → Adana',
    departureLocation: 'Pozantı Kalkış',
    departureTime: '11:30',
    arrivalLocation: 'Adana Varış',
    arrivalTime: '13:15',
  },
  {
    id: 'bus-405-7',
    lineCode: '405',
    direction: 'Pozantı → Adana',
    departureLocation: 'Pozantı Kalkış',
    departureTime: '15:30',
    arrivalLocation: 'Adana Varış',
    arrivalTime: '17:15',
  },
  {
    id: 'bus-405-8',
    lineCode: '405',
    direction: 'Pozantı → Adana',
    departureLocation: 'Pozantı Kalkış',
    departureTime: '19:00',
    arrivalLocation: 'Adana Varış',
    arrivalTime: '20:45',
  },
];

export const INITIAL_DOLMUS_STOPS: DolmusStopRecord[] = [
  {
    id: 'dolmus-1',
    stopName: 'Kanal Durağı (Akçatur Dolmuşları)',
    driverName: 'Mehmet Karahan',
    phone: '0532 410 62 18',
    routeNote: 'Akçatur Kanal Durağı → Merkez · 15 dk arayla',
  },
  {
    id: 'dolmus-2',
    stopName: 'Tekir Durağı (Akçatur Dolmuşları)',
    driverName: 'Hüseyin Demirtaş',
    phone: '0544 715 39 04',
    routeNote: 'Akçatekir / Tekir Durağı → Akçatur & Şıhlı Hattı',
  },
];

export const INITIAL_LUGAT: LugatEntry[] = PDF_LUGAT_ENTRIES;

export const INITIAL_ABOUT_CONFIG: AboutConfig = {
  foundedLabel: 'Kuruluş · 2014',
  title: 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
  description:
    'Köklerden gelen mirasımızı korumak, hemşehrilerimiz arasındaki bağları güçlendirmek, ihtiyaç sahibi ailelere ve üniversite öğrencilerimize destek sağlamak amacıyla 2014 yılında kurulmuştur.',
  address: 'Şıhlı Merkez Mahallesi, Kültür Konağı No: 4',
  phone: '0212 555 48 10',
  sections: [
    {
      id: 'about-sec-1',
      title: 'Misyonumuz',
      description:
        'Şıhlı kültürünü, doğasını ve dayanışma geleneğini dijital çağın imkanlarıyla gelecek nesillere aktarmak.',
    },
    {
      id: 'about-sec-2',
      title: 'Faaliyet Alanları',
      description:
        'Eğitim bursları, taziye ve düğün organizasyonları, fidan dikimi, kültür arşivi ve yerel esnaf desteği.',
    },
  ],
};

export const BOARD_MEMBERS: BoardMember[] = [
  { name: 'Mehmet Yılmaz', title: 'Yönetim Kurulu Başkanı', term: '2024 – 2027' },
  { name: 'Ahmet Kaya', title: 'Başkan Yardımcısı', term: '2024 – 2027' },
  { name: 'Selim Aydın', title: 'Genel Sekreter & Gençlik Kolu', term: '2024 – 2027' },
  { name: 'Ayşe Karadağ', title: 'Sosyal Yardım ve Burs Sorumlusu', term: '2024 – 2027' },
];

export const IMPORTANT_PHONES: ImportantPhone[] = [
  { id: 'phone-1', unit: 'Dernek Merkezi', contact: 'Şıhlı Kültür Konağı', phone: '0212 555 48 10' },
  { id: 'phone-2', unit: 'Köy Muhtarlığı', contact: 'Hasan Hüseyin Aksoy', phone: '0532 390 12 45' },
  { id: 'phone-3', unit: 'Sağlık Evi', contact: 'Merkez Mahalle', phone: '0342 411 22 08' },
  { id: 'phone-4', unit: 'Merkez Camii', contact: 'İmam Hatip', phone: '0544 218 77 30' },
];

export const CULTURE_STORIES: CultureStory[] = [
  {
    id: 'cul-1',
    title: 'Şıhlı Yayla Türküsü (Bozlak Ezgisi)',
    type: 'Yöresel Ezgi · Bağlama Dinletisi',
    duration: '03:18',
    excerpt: 'Yüzyıllardır yayla göçlerinde söylenen, gurbet ve sıla özlemini anlatan anonim ezgi.',
    hasAudio: true,
    notes: [
      'Gönül arzular da yüksek yaylayı',
      'Sis bürümüş Çamlıbel’in başını',
      'Selam söyle Şıhlı’mın pınarına',
      'Köklerden gelen miras yaşar bağrında.',
    ],
  },
  {
    id: 'cul-2',
    title: 'Taş Fırın ve İmece Ekmeği Geleneği',
    type: 'Kültürel Miras Yazısı',
    duration: 'Okuma · 2 dk',
    excerpt: 'Köyümüzde komşuların bir araya gelerek kışlık yufka ve taş fırın ekmeği hazırlama imecesi.',
    hasAudio: false,
    notes: [
      'Her sonbahar mahalle kadınlarının bir avluda toplanmasıyla başlayan imece geleneği, dayanışmanın en sıcak örneğidir.',
      'Odun ateşinde pişen ekmekler önce yaşlılara ve ihtiyaç sahiplerine pay edilir.',
    ],
  },
];

export const INITIAL_OFFICIAL_INSTITUTIONS: OfficialInstitutionRecord[] = [
  {
    id: 'off-pozanti-belediyesi',
    name: 'Pozantı Belediyesi',
    description:
      'Şıhlı Köyü ve Pozantı ilçesi sınırları içindeki belediye hizmetleri, yol bakım, temizlik ve sosyal destek başvuruları için yetkili yerel yönetim kurumu.',
    officialName: 'Belediye Başkanlığı Sekreterliği',
    officialTitle: 'Halkla İlişkiler ve Başvuru Masası',
    location: 'Kurtuluş Mah. Atatürk Cad. No: 12, Pozantı / Adana',
    mapQuery: 'Pozanti Belediyesi Adana',
    phone: '0322 581 30 15',
    logoImage: '/assets/officials/pozanti_belediyesi.png',
    order: 1,
  },
  {
    id: 'off-pozanti-kaymakamligi',
    name: 'Pozantı Kaymakamlığı',
    description:
      'İlçe mülki idare amirliği, Sosyal Yardımlaşma ve Dayanışma Vakfı ve köy muhtarlıkları koordinasyon birimi.',
    officialName: 'Kaymakamlık Özel Kalem',
    officialTitle: 'İlçe İdare ve Sosyal Destek Birimi',
    location: 'Zafer Mah. Hükümet Konağı, Pozantı / Adana',
    mapQuery: 'Pozanti Kaymakamligi Adana',
    phone: '0322 581 30 01',
    logoImage: '/assets/officials/pozanti_kaymakamligi.png',
    order: 2,
  },
  {
    id: 'off-adana-buyuksehir',
    name: 'Adana Büyükşehir Belediyesi',
    description:
      'Adana il geneli ulaşım (405 otobüs hattı), ASKİ altyapı hizmetleri, kırsal kalkınma ve büyükşehir koordinasyon merkezi.',
    officialName: 'Kırsal Hizmetler ve Ulaşım Masası',
    officialTitle: 'Büyükşehir Çözüm Merkezi (ALO 153)',
    location: 'Reşatbey Mah. Atatürk Cad. No: 1, Seyhan / Adana',
    mapQuery: 'Adana Buyuksehir Belediyesi',
    phone: '0322 455 35 00',
    logoImage: '/assets/officials/adana_buyuksehir.png',
    order: 3,
  },
  {
    id: 'off-adana-valiligi',
    name: 'Adana Valiliği',
    description:
      'Adana il geneli kamu kurumları koordinasyonu, açık kapı vatandaş başvuru merkezi ve acil durum yönetim birimi.',
    officialName: 'Açık Kapı Başvuru Birimi',
    officialTitle: 'İl İdare ve Vatandaş İlişkileri',
    location: 'Döşeme Mah. Mehmet Nuri Sabuncu Blv., Seyhan / Adana',
    mapQuery: 'Adana Valiligi',
    phone: '0322 458 84 00',
    logoImage: '/assets/officials/adana_valiligi.png',
    order: 4,
  },
];

export const INITIAL_SURVEYS: SurveyPollRecord[] = [
  {
    id: 'survey-1',
    title: 'Bu yılki Şıhlı Yayla Şenliği hangi gün düzenlensin?',
    description:
      'Dernek üyelerimizin katılımıyla şenlik takvimini birlikte belirliyoruz. Oylama açıkken seçiminizi değiştirebilirsiniz.',
    options: [
      { id: 'opt-1', text: 'Haziran 2. Hafta Sonu (Cumartesi - Pazar)', votes: 14 },
      { id: 'opt-2', text: 'Temmuz İlk Haftası Yayla Buluşması', votes: 9 },
      { id: 'opt-3', text: 'Ağustos Bayram Tatili Dönemi', votes: 6 },
    ],
    voterKeys: [],
    voterChoices: {},
    status: 'active',
    createdAt: 'Bugün',
    createdTimestamp: 1796000000000,
    isPublic: true,
  },
];

export const DASHBOARD_WEEKLY_SERIES = [
  { label: 'Pzt', members: 18, posts: 12 },
  { label: 'Sal', members: 24, posts: 19 },
  { label: 'Çar', members: 21, posts: 15 },
  { label: 'Per', members: 32, posts: 26 },
  { label: 'Cum', members: 44, posts: 34 },
  { label: 'Cmt', members: 51, posts: 42 },
  { label: 'Paz', members: 39, posts: 29 },
];
