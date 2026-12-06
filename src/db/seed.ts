import { and, eq, inArray } from 'drizzle-orm';
import { PDF_LUGAT_ENTRIES } from '../data/lugatSeedData.ts';
import { computeAuthKey, computePasswordHash, computePhoneKey } from './crypto.ts';
import { db, isSqlConfigured } from './index.ts';
import {
  announcements,
  collectionItems,
  lugatEntries,
  members,
  notifications,
  orders,
  posts,
  products,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;
let seededCheckedInProcess = false;

const DEFAULT_10_QUESTIONS = [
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

export function getInitialSeedData() {
  const seedAnnouncements = [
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
            createdTimestamp: 1796030000000,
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
            createdTimestamp: 1796020000000,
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
            createdTimestamp: 1796015000000,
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
            createdTimestamp: 1796033000000,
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
            createdTimestamp: 1796029000000,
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
            image: '/src/assets/image/hero_sihli_mountains_1796038282290.jpg',
            capacityType: 'limited',
            capacityLimit: 70,
            eventQuestions: DEFAULT_10_QUESTIONS,
            approvalStatus: 'approved',
            published: true,
            createdAt: '2 gün önce',
            createdTimestamp: 1796010000000,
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
            image: '/src/assets/image/banner_sihli_culture_1796038281330.jpg',
            capacityType: 'unlimited',
            approvalStatus: 'approved',
            published: true,
            createdAt: '3 gün önce',
            createdTimestamp: 1796000000000,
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
            createdTimestamp: 1795990000000,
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
            createdTimestamp: 1795980000000,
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
            createdTimestamp: 1796034000000,
          },
        ];

        const seedPosts = [
          {
            id: 'post-1',
            authorName: 'Mehmet Yılmaz',
            authorLocation: 'Yukarı Mahalle',
            authorAvatar: '/src/assets/image/avatar_member_portrait_1796038283097.jpg',
            content:
              'Sabahın ilk ışıklarıyla Şıhlı vadisinin görünümü. Sonbahar sisi dağların üzerinden çekilirken köyümüz bambaşka bir huzura bürünüyor.',
            image: '/src/assets/image/hero_sihli_mountains_1796038282290.jpg',
            createdAtLabel: '45 dk önce',
            likes: 38,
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
            approvalStatus: 'approved',
          },
          {
            id: 'post-2',
            authorName: 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
            authorLocation: 'Dernek Merkezi',
            authorAvatar: null,
            content:
              'Hafta sonu dernek konağımızda büyüklerimizle çay sohbeti ve köy arşivi fotoğraflarını tasnif çalışmamız gerçekleşti. Katılan tüm gönüllülerimize teşekkür ederiz.',
            image: '/src/assets/image/banner_sihli_culture_1796038281330.jpg',
            createdAtLabel: '5 saat önce',
            likes: 64,
            comments: [
              {
                id: 'c-3',
                authorName: 'Ali Rıza Şahin',
                text: 'Çok kıymetli bir çalışma, dijital arşivi merakla bekliyoruz.',
                timeAgo: '3 saat önce',
              },
            ],
            approvalStatus: 'approved',
          },
        ];

        const seedProducts = [
          {
            id: 'prod-1',
            name: 'Şıhlı Dağ Silüetli Taş Kupa',
            category: 'Kupa Bardak',
            price: 340,
            description:
              'Mat kırık beyaz stoneware seramik gövde, fırınlanmış bordo Şıhlı dağ amblemi. 330 ml hacim.',
            image: '/src/assets/image/store_mug_ceramic_1796038281703.jpg',
            accentTone: 'bg-[#F0EFEA]',
            inStock: true,
            sizes: null,
            isPublic: true,
          },
          {
            id: 'prod-2',
            name: 'Şıhlı Miras Organik Tişört',
            category: 'Tişört',
            price: 680,
            description:
              '240 gsm ağır gramaj %100 organik penye pamuk, göğüste zarif nakış işlemeli arma.',
            image: '/src/assets/image/store_tshirt_cotton_1796038283784.jpg',
            accentTone: 'bg-[#EAE7E1]',
            inStock: true,
            sizes: ['S', 'M', 'L', 'XL', 'XXL'],
            isPublic: true,
          },
          {
            id: 'prod-3',
            name: 'Bordo-Şampanya Yün Atkı',
            category: 'Atkı',
            price: 490,
            description:
              'Kışlık ince dokuma akrilik-yün karışımı, bordo zemin üzerine şampanya altın kenar şeritli özel seri.',
            image: null,
            accentTone: 'bg-[#981F35]/8',
            inStock: true,
            sizes: null,
            isPublic: true,
          },
          {
            id: 'prod-4',
            name: 'Pirinç Kaplama Köy Anahtarlık',
            category: 'Anahtarlık',
            price: 195,
            description:
              'Lazer kazıma Şıhlı koordinatları ve dağ motifi işlenmiş dayanıklı metal anahtarlık.',
            image: null,
            accentTone: 'bg-[#C4A46B]/15',
            inStock: true,
            sizes: null,
            isPublic: true,
          },
        ];

        const seedOrders = [
          {
            id: 'ORD-2409',
            customerName: 'Mehmet Yılmaz',
            customerPhone: '0532 555 12 34',
            ownerAuthKey: computeAuthKey('0532 555 12 34', '123456'),
            itemsSummary: '1× Şıhlı Dağ Silüetli Taş Kupa, 1× Pirinç Anahtarlık',
            totalAmount: 535,
            paymentMethod: 'Havale / EFT',
            paymentVerified: true,
            transferReference: 'Mehmet Yılmaz · Dekont #99412',
            deliveryLocation: 'Akçatur Cad. No: 8, Seyhan / Adana',
            status: 'Teslimata İletildi',
            dateLabel: '28 Kasım 2026',
          },
          {
            id: 'ORD-2410',
            customerName: 'Fatma Öztürk',
            customerPhone: '0539 614 22 70',
            ownerAuthKey: null,
            itemsSummary: '2× Şıhlı Miras Organik Tişört (L)',
            totalAmount: 1360,
            paymentMethod: 'Havale / EFT',
            paymentVerified: false,
            transferReference: 'Fatma Öztürk · Ziraat FAST',
            deliveryLocation: 'Şıhlı Köyü, Yukarı Mahalle No: 24',
            status: 'Havale/EFT Onayı Bekliyor',
            dateLabel: '29 Kasım 2026',
          },
          {
            id: 'ORD-2411',
            customerName: 'Burak Tan',
            customerPhone: '0538 712 40 99',
            ownerAuthKey: null,
            itemsSummary: '1× Bordo-Şampanya Yün Atkı',
            totalAmount: 490,
            paymentMethod: 'Elden Nakit Ödeme',
            paymentVerified: true,
            transferReference: null,
            deliveryLocation: 'Dernek Merkezi Elden Teslim (Kültür Konağı)',
            status: 'Onaylandı & Hazırlanıyor',
            dateLabel: '30 Kasım 2026',
          },
        ];

        const seedNotifications = [
          {
            id: 'not-1',
            title: 'Yeni Taziye Duyurusu',
            detail: 'Hacı Hasan Demir’in defin ve taziye konumu yayınlandı.',
            timeLabel: '2 sa önce',
            read: false,
            targetTab: 'announcements',
            recipientMemberId: null,
            recipientPhone: null,
            isBroadcast: true,
          },
          {
            id: 'not-2',
            title: 'Siparişiniz Kargoya Verildi',
            detail: 'ORD-2409 numaralı siparişiniz kargo şubesine teslim edildi.',
            timeLabel: '1 gün önce',
            read: false,
            targetTab: 'profile',
            recipientMemberId: null,
            recipientPhone: '0532 555 12 34',
            isBroadcast: false,
          },
          {
            id: 'not-3',
            title: 'Onay Bekleyen İşlemler Var',
            detail:
              'Yönetici panelinden bekleyen üyelik, düğün, iş ilanı ve etkinlik başvurularını inceleyin.',
            timeLabel: 'Bugün',
            read: true,
            targetTab: 'dashboard',
            recipientMemberId: null,
            recipientPhone: null,
            isBroadcast: false,
          },
        ];

        const seedMembers = [
          {
            id: 'mem-1',
            fullName: 'Mehmet Yılmaz',
            firstName: 'Mehmet',
            lastName: 'Yılmaz',
            phone: '0532 555 12 34',
            neighborhood: 'Yukarı Mahalle',
            villageAddress: 'Şıhlı Köyü, Yukarı Mahalle No: 12',
            adanaAddress: 'Akçatur Cad. No: 8, Seyhan / Adana',
            role: 'Yönetici',
            status: 'Aktif',
            joinedDate: '12 Ocak 2024',
            avatar: '/src/assets/image/avatar_member_portrait_1796038283097.jpg',
          },
          {
            id: 'mem-ahmet',
            fullName: 'Ahmet Yıldırım',
            firstName: 'Ahmet',
            lastName: 'Yıldırım',
            phone: '0533 412 67 89',
            neighborhood: 'Orta Mahalle',
            villageAddress: 'Şıhlı Köyü, Orta Mahalle No: 22',
            adanaAddress: 'Turgut Özal Blv. No: 45, Çukurova / Adana',
            role: 'Üye',
            status: 'Aktif',
            joinedDate: '15 Nisan 2025',
            avatar: null,
          },
          {
            id: 'mem-2',
            fullName: 'Ayşe Karadağ',
            firstName: 'Ayşe',
            lastName: 'Karadağ',
            phone: '0542 419 88 10',
            neighborhood: 'Çeşme Başı',
            villageAddress: 'Şıhlı Köyü, Çeşme Başı Mevkii No: 5',
            adanaAddress: 'Ziyapaşa Mah. Atatürk Cad. No: 42, Seyhan / Adana',
            role: 'Üye',
            status: 'Aktif',
            joinedDate: '19 Mart 2025',
            avatar: null,
          },
          {
            id: 'mem-3',
            fullName: 'Murat Şahin',
            firstName: 'Murat',
            lastName: 'Şahin',
            phone: '0533 901 44 27',
            neighborhood: 'Orta Mahalle',
            villageAddress: 'Şıhlı Köyü, Orta Mahalle No: 18',
            adanaAddress: 'Gürselpaşa Mah. 75210 Sk. No: 14, Seyhan / Adana',
            role: 'Üye',
            status: 'Onay Bekliyor',
            joinedDate: '29 Kasım 2026',
            avatar: null,
          },
          {
            id: 'mem-4',
            fullName: 'Zehra Aksoy',
            firstName: 'Zehra',
            lastName: 'Aksoy',
            phone: '0545 312 67 09',
            neighborhood: 'Yayla Yolu',
            villageAddress: 'Şıhlı Köyü, Yayla Yolu No: 9',
            adanaAddress: 'Huzurevleri Mah. Türkmenbaşı Blv. No: 31, Çukurova / Adana',
            role: 'Üye',
            status: 'Onay Bekliyor',
            joinedDate: '30 Kasım 2026',
            avatar: null,
          },
        ];

        const collectionSeeds: Array<{
          collection: string;
          docId: string;
          approvalStatus?: string;
          isPublic: boolean;
          data: Record<string, unknown>;
        }> = [
          {
            collection: 'promoSlides',
            docId: 'slide-1',
            isPublic: true,
            data: {
              id: 'slide-1',
              kicker: 'Geleneksel Buluşma · 14 Haziran',
              title: 'Şıhlı Yayla Şenliği ve Kültür Günü',
              subtitle:
                'Tüm hemşehrilerimizin katılımıyla Yayla Meydanı’nda ikramlar, halk oyunları ve yöresel müzik dinletisi.',
              ctaLabel: 'Etkinlik Detayları',
              targetTab: 'announcements',
              image: '/src/assets/image/banner_sihli_culture_1796038281330.jpg',
              published: true,
            },
          },
          {
            collection: 'promoSlides',
            docId: 'slide-2',
            isPublic: true,
            data: {
              id: 'slide-2',
              kicker: 'Şıhlı Resmi Store · Yeni Sezon',
              title: 'Şıhlı Koleksiyonu ile Derneğe Destek',
              subtitle:
                'El yapımı taş seramik kupalar ve ağır gramajlı organik pamuk tişörtler şimdi stokta.',
              ctaLabel: 'Store’a Git',
              targetTab: 'store',
              image: '/src/assets/image/store_mug_ceramic_1796038281703.jpg',
              published: true,
            },
          },
          {
            collection: 'promoSlides',
            docId: 'slide-3',
            isPublic: true,
            data: {
              id: 'slide-3',
              kicker: 'Köy Albümü & Kültür',
              title: 'Şıhlı Sözlüğü ve Fotoğraf Galerisi Açıldı',
              subtitle:
                'Yöresel kelimelerimizi yaşatın, köyümüzden çektiğiniz fotoğrafları galeriye ekleyin.',
              ctaLabel: 'Hizmetlere Git',
              targetTab: 'services',
              image: '/src/assets/image/hero_sihli_mountains_1796038282290.jpg',
              published: true,
            },
          },
          {
            collection: 'adBanners',
            docId: 'ad-1',
            isPublic: true,
            data: {
              id: 'ad-1',
              sponsorName: 'Yılmaz İnşaat & Mimarlık',
              sector: 'İnşaat & Taş Mimari',
              logoImage: '/src/assets/image/sponsor_construction_logo_1796051391329.jpg',
              backgroundImage: '/src/assets/image/sponsor_construction_bg_1796051392397.jpg',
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
          },
          {
            collection: 'adBanners',
            docId: 'ad-2',
            isPublic: true,
            data: {
              id: 'ad-2',
              sponsorName: 'Yayla Doğal Süt & Bal Çiftliği',
              sector: 'Doğal Gıda & Yöresel Ürünler',
              logoImage: '/src/assets/image/sponsor_dairy_logo_1796051393007.jpg',
              backgroundImage: '/src/assets/image/sponsor_dairy_bg_1796051392909.jpg',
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
          },
          {
            collection: 'adBanners',
            docId: 'ad-3',
            isPublic: true,
            data: {
              id: 'ad-3',
              sponsorName: 'Toros Tarım & Sulama Sistemleri',
              sector: 'Tarım Teknolojileri & Bahçe Ekipmanları',
              logoImage: '/src/assets/image/sponsor_agri_logo_1796051393201.jpg',
              backgroundImage: '/src/assets/image/sponsor_agri_bg_1796051393465.jpg',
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
          },
          ...[
            ['bus-405-1', 'Adana → Pozantı', 'Adana Kalkış', '06:30', 'Pozantı Varış', '08:15'],
            ['bus-405-2', 'Adana → Pozantı', 'Adana Kalkış', '10:30', 'Pozantı Varış', '12:15'],
            ['bus-405-3', 'Adana → Pozantı', 'Adana Kalkış', '14:30', 'Pozantı Varış', '16:15'],
            ['bus-405-4', 'Adana → Pozantı', 'Adana Kalkış', '18:00', 'Pozantı Varış', '19:45'],
            ['bus-405-5', 'Pozantı → Adana', 'Pozantı Kalkış', '07:30', 'Adana Varış', '09:15'],
            ['bus-405-6', 'Pozantı → Adana', 'Pozantı Kalkış', '11:30', 'Adana Varış', '13:15'],
            ['bus-405-7', 'Pozantı → Adana', 'Pozantı Kalkış', '15:30', 'Adana Varış', '17:15'],
            ['bus-405-8', 'Pozantı → Adana', 'Pozantı Kalkış', '19:00', 'Adana Varış', '20:45'],
          ].map(([id, direction, depLoc, depTime, arrLoc, arrTime]) => ({
            collection: 'busSchedules',
            docId: id,
            isPublic: true,
            data: {
              id,
              lineCode: '405',
              direction,
              departureLocation: depLoc,
              departureTime: depTime,
              arrivalLocation: arrLoc,
              arrivalTime: arrTime,
            },
          })),
          {
            collection: 'dolmusStops',
            docId: 'dolmus-1',
            isPublic: true,
            data: {
              id: 'dolmus-1',
              stopName: 'Kanal Durağı (Akçatur Dolmuşları)',
              driverName: 'Mehmet Karahan',
              phone: '0532 410 62 18',
              routeNote: 'Akçatur Kanal Durağı → Merkez · 15 dk arayla',
            },
          },
          {
            collection: 'dolmusStops',
            docId: 'dolmus-2',
            isPublic: true,
            data: {
              id: 'dolmus-2',
              stopName: 'Tekir Durağı (Akçatur Dolmuşları)',
              driverName: 'Hüseyin Demirtaş',
              phone: '0544 715 39 04',
              routeNote: 'Akçatekir / Tekir Durağı → Akçatur & Şıhlı Hattı',
            },
          },
          ...[
            ['bm-1', 'Mehmet Yılmaz', 'Yönetim Kurulu Başkanı', '2024 – 2027'],
            ['bm-2', 'Ahmet Kaya', 'Başkan Yardımcısı', '2024 – 2027'],
            ['bm-3', 'Selim Aydın', 'Genel Sekreter & Gençlik Kolu', '2024 – 2027'],
            ['bm-4', 'Ayşe Karadağ', 'Sosyal Yardım ve Burs Sorumlusu', '2024 – 2027'],
          ].map(([id, name, title, term]) => ({
            collection: 'boardMembers',
            docId: id,
            isPublic: true,
            data: { id, name, title, term },
          })),
          ...[
            ['phone-1', 'Dernek Merkezi', 'Şıhlı Kültür Konağı', '0212 555 48 10'],
            ['phone-2', 'Köy Muhtarlığı', 'Hasan Hüseyin Aksoy', '0532 390 12 45'],
            ['phone-3', 'Sağlık Evi', 'Merkez Mahalle', '0342 411 22 08'],
            ['phone-4', 'Merkez Camii', 'İmam Hatip', '0544 218 77 30'],
          ].map(([id, unit, contact, phone]) => ({
            collection: 'importantPhones',
            docId: id,
            isPublic: true,
            data: { id, unit, contact, phone },
          })),
          {
            collection: 'cultureStories',
            docId: 'cul-1',
            isPublic: true,
            data: {
              id: 'cul-1',
              title: 'Şıhlı Yayla Türküsü (Bozlak Ezgisi)',
              type: 'Yöresel Ezgi · Bağlama Dinletisi',
              duration: '03:18',
              excerpt:
                'Yüzyıllardır yayla göçlerinde söylenen, gurbet ve sıla özlemini anlatan anonim ezgi.',
              hasAudio: true,
              notes: [
                'Gönül arzular da yüksek yaylayı',
                'Sis bürümüş Çamlıbel’in başını',
                'Selam söyle Şıhlı’mın pınarına',
                'Köklerden gelen miras yaşar bağrında.',
              ],
            },
          },
          {
            collection: 'cultureStories',
            docId: 'cul-2',
            isPublic: true,
            data: {
              id: 'cul-2',
              title: 'Taş Fırın ve İmece Ekmeği Geleneği',
              type: 'Kültürel Miras Yazısı',
              duration: 'Okuma · 2 dk',
              excerpt:
                'Köyümüzde komşuların bir araya gelerek kışlık yufka ve taş fırın ekmeği hazırlama imecesi.',
              hasAudio: false,
              notes: [
                'Her sonbahar mahalle kadınlarının bir avluda toplanmasıyla başlayan imece geleneği, dayanışmanın en sıcak örneğidir.',
                'Odun ateşinde pişen ekmekler önce yaşlılara ve ihtiyaç sahiplerine pay edilir.',
              ],
            },
          },
          ...[
            [
              'gal-1',
              'Sabah Sisinde Şıhlı Vadisi',
              'Yayla & Doğa',
              'Mehmet Yılmaz',
              'Kasım 2026',
              '/src/assets/image/hero_sihli_mountains_1796038282290.jpg',
              'Yukarı mahalleden gün doğumu ve karşı yayla sırtları.',
            ],
            [
              'gal-2',
              'Taş Avluda Çay Sohbeti',
              'Köy Meydanı',
              'Dernek Arşivi',
              'Ekim 2026',
              '/src/assets/image/banner_sihli_culture_1796038281330.jpg',
              'Büyüklerimizle hafta sonu meydan buluşması ve semaver keyfi.',
            ],
            [
              'gal-3',
              'Dernek Hatıra Kupası Çekimi',
              'Etkinlikler',
              'Gençlik Kolu',
              'Eylül 2026',
              '/src/assets/image/store_mug_ceramic_1796038281703.jpg',
              'Yayla şenliği standımız için hazırlanan özel seri taş kupalar.',
            ],
            [
              'gal-4',
              'Miras Koleksiyonu Hazırlığı',
              'Etkinlikler',
              'Dernek Arşivi',
              'Ağustos 2026',
              '/src/assets/image/store_tshirt_cotton_1796038283784.jpg',
              'Gençlik bursu yararına hazırlanan işlemeli organik tekstil serisi.',
            ],
          ].map(([id, title, album, photographer, dateLabel, image, caption]) => ({
            collection: 'galleryPhotos',
            docId: id,
            approvalStatus: 'approved',
            isPublic: true,
            data: {
              id,
              title,
              album,
              photographer,
              dateLabel,
              image,
              caption,
              approvalStatus: 'approved',
            },
          })),
          {
            collection: 'appSettings',
            docId: 'aboutConfig',
            isPublic: true,
            data: {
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
            },
          },
          {
            collection: 'appSettings',
            docId: 'youtubeConfig',
            isPublic: true,
            data: {
              channelUrl: 'https://youtube.com/@sihli_app?si=1Y5SJOIh3djzRjgL',
              videoUrl: 'https://youtu.be/smpnQo2YMwQ?si=mslHBiUBczBhuMPB',
              title: 'ŞIHLI APP',
              description:
                'Yayla şenlikleri, köy belgeselleri, kültürel buluşmalar ve özel duyuru yayınlarımızı buradan izleyebilirsiniz.',
            },
          },
          {
            collection: 'appSettings',
            docId: 'socialMedia',
            isPublic: true,
            data: {
              instagramUrl: 'https://www.instagram.com/sihlidernegi',
              facebookUrl: 'https://www.facebook.com/sihlidernegi',
              twitterUrl: 'https://x.com/sihlidernegi',
              whatsappPhone: '05363737902',
            },
          },
          {
            collection: 'appSettings',
            docId: 'bankTransferInfo',
            isPublic: true,
            data: {
              bankName: 'Ziraat Bankası · Adana Şubesi',
              accountHolder: 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
              iban: 'TR42 0001 0012 3456 7890 1234 01',
            },
          },
          {
            collection: 'appSettings',
            docId: 'volunteerAreas',
            isPublic: true,
            data: {
              areas: [
                'Gençlik & Etkinlik Koordinasyonu',
                'Taziye & Cenaze Hizmetleri',
                'Sağlık & Yaşlı Ziyareti',
                'Eğitim & Öğrenci Burs Komisyonu',
                'Köy Çevre & Fidan Dikimi',
              ],
            },
          },
          {
            collection: 'officialInstitutions',
            docId: 'off-pozanti-belediyesi',
            isPublic: true,
            data: {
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
          },
          {
            collection: 'officialInstitutions',
            docId: 'off-pozanti-kaymakamligi',
            isPublic: true,
            data: {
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
          },
          {
            collection: 'officialInstitutions',
            docId: 'off-adana-buyuksehir',
            isPublic: true,
            data: {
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
          },
          {
            collection: 'officialInstitutions',
            docId: 'off-adana-valiligi',
            isPublic: true,
            data: {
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
          },
          {
            collection: 'surveys',
            docId: 'survey-1',
            isPublic: true,
            data: {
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
          },
        ];

  return {
    seedAnnouncements,
    seedPosts,
    seedProducts,
    seedOrders,
    seedNotifications,
    seedMembers,
    collectionSeeds,
  };
}

export async function ensureSeededDatabase(): Promise<void> {
  if (!isSqlConfigured) {
    seededCheckedInProcess = true;
    return;
  }
  if (seededCheckedInProcess) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existingState = await db
        .select()
        .from(collectionItems)
        .where(
          and(
            eq(collectionItems.collection, 'appSettings'),
            eq(collectionItems.docId, 'seedState')
          )
        );

      const stateData = existingState[0]?.data as
        | {
            lugatPdfV3Seeded?: boolean;
            initialSeeded?: boolean;
            dec12WeddingSeeded?: boolean;
            officialInstitutionsV1Seeded?: boolean;
            officialLogosV1Seeded?: boolean;
            sihliRestoreFullNameV1Seeded?: boolean;
          }
        | undefined;

      if (
        stateData?.initialSeeded &&
        stateData?.lugatPdfV3Seeded &&
        stateData?.dec12WeddingSeeded &&
        stateData?.officialInstitutionsV1Seeded &&
        stateData?.officialLogosV1Seeded &&
        stateData?.sihliRestoreFullNameV1Seeded
      ) {
        seededCheckedInProcess = true;
        return;
      }

      if (!stateData?.lugatPdfV3Seeded) {
        const legacyIds = Array.from({ length: 15 }, (_, idx) => `lug-${idx + 1}`);
        await db.delete(lugatEntries).where(inArray(lugatEntries.id, legacyIds));

        for (let i = 0; i < PDF_LUGAT_ENTRIES.length; i++) {
          const entry = PDF_LUGAT_ENTRIES[i];
          const id = entry.id || `lug-pdf-${i + 1}`;
          await db
            .insert(lugatEntries)
            .values({
              id,
              sortOrder: i + 1,
              word: entry.word,
              meaning: entry.meaning,
              example: entry.example,
              contributor: entry.contributor || 'Yönetici',
              approvalStatus: entry.approvalStatus || 'approved',
            })
            .onConflictDoUpdate({
              target: lugatEntries.id,
              set: {
                sortOrder: i + 1,
                word: entry.word,
                meaning: entry.meaning,
                example: entry.example,
                contributor: entry.contributor || 'Yönetici',
                approvalStatus: entry.approvalStatus || 'approved',
              },
            });
        }
      }

      if (stateData?.initialSeeded && !stateData?.dec12WeddingSeeded) {
        const { seedAnnouncements } = getInitialSeedData();
        const dec12Wedding = seedAnnouncements.find((a) => a.id === 'ann-dugun-12aralik');
        if (dec12Wedding) {
          await db
            .insert(announcements)
            .values({
              id: dec12Wedding.id,
              category: dec12Wedding.category,
              title: dec12Wedding.title,
              summary: dec12Wedding.summary,
              description: dec12Wedding.description,
              dateLabel: dec12Wedding.dateLabel,
              timeLabel: dec12Wedding.timeLabel || null,
              location: dec12Wedding.location,
              approvalStatus: dec12Wedding.approvalStatus,
              published: dec12Wedding.published,
              submittedBy: dec12Wedding.submittedBy || null,
              createdAtLabel: dec12Wedding.createdAt,
              createdTimestamp: dec12Wedding.createdTimestamp,
              data: dec12Wedding,
            })
            .onConflictDoNothing();
        }
      }

      if (stateData?.initialSeeded && !stateData?.officialInstitutionsV1Seeded) {
        const { collectionSeeds } = getInitialSeedData();
        for (const item of collectionSeeds) {
          if (item.collection === 'officialInstitutions' || item.collection === 'surveys') {
            await db.insert(collectionItems).values(item).onConflictDoNothing();
          }
        }
        const [existingAd1] = await db
          .select()
          .from(collectionItems)
          .where(
            and(
              eq(collectionItems.collection, 'adBanners'),
              eq(collectionItems.docId, 'ad-1')
            )
          );
        if (existingAd1 && existingAd1.data && existingAd1.data.isMainSponsor === undefined) {
          await db
            .update(collectionItems)
            .set({
              data: { ...existingAd1.data, isMainSponsor: true },
              updatedAt: new Date(),
            })
            .where(eq(collectionItems.id, existingAd1.id));
        }
      }

      if (stateData?.initialSeeded && !stateData?.officialLogosV1Seeded) {
        const { collectionSeeds } = getInitialSeedData();
        const logoTargets = collectionSeeds.filter(
          (item) => item.collection === 'officialInstitutions'
        );
        for (const item of logoTargets) {
          const logoUrl =
            typeof item.data?.logoImage === 'string' ? item.data.logoImage : '';
          if (!logoUrl) continue;
          const [existingInst] = await db
            .select()
            .from(collectionItems)
            .where(
              and(
                eq(collectionItems.collection, 'officialInstitutions'),
                eq(collectionItems.docId, item.docId)
              )
            );
          if (!existingInst) {
            await db.insert(collectionItems).values(item).onConflictDoNothing();
          } else if (
            !existingInst.data?.logoImage ||
            String(existingInst.data.logoImage).trim() === ''
          ) {
            await db
              .update(collectionItems)
              .set({
                data: { ...existingInst.data, logoImage: logoUrl },
                updatedAt: new Date(),
              })
              .where(eq(collectionItems.id, existingInst.id));
          }
        }
      }

      if (stateData?.initialSeeded && !stateData?.sihliRestoreFullNameV1Seeded) {
        const shortNames = new Set(['ŞIHLI', 'Şıhlı', 'Şıhlı Derneği', 'Şıhlı Dernek']);
        const fullName = 'Şıhlı Yardımlaşma ve Dayanışma Derneği';
        const [existingAbout] = await db
          .select()
          .from(collectionItems)
          .where(
            and(
              eq(collectionItems.collection, 'appSettings'),
              eq(collectionItems.docId, 'aboutConfig')
            )
          );
        if (existingAbout && existingAbout.data && shortNames.has(String(existingAbout.data.title || ''))) {
          await db
            .update(collectionItems)
            .set({
              data: { ...existingAbout.data, title: fullName },
              updatedAt: new Date(),
            })
            .where(eq(collectionItems.id, existingAbout.id));
        }

        const [existingBank] = await db
          .select()
          .from(collectionItems)
          .where(
            and(
              eq(collectionItems.collection, 'appSettings'),
              eq(collectionItems.docId, 'bankTransferInfo')
            )
          );
        if (
          existingBank &&
          existingBank.data &&
          shortNames.has(String(existingBank.data.accountHolder || ''))
        ) {
          await db
            .update(collectionItems)
            .set({
              data: { ...existingBank.data, accountHolder: fullName },
              updatedAt: new Date(),
            })
            .where(eq(collectionItems.id, existingBank.id));
        }

        const [existingPost2] = await db.select().from(posts).where(eq(posts.id, 'post-2'));
        if (existingPost2 && shortNames.has(existingPost2.authorName)) {
          await db
            .update(posts)
            .set({ authorName: fullName, authorLocation: 'Dernek Merkezi' })
            .where(eq(posts.id, 'post-2'));
        }
      }

      if (!stateData?.initialSeeded) {
        const {
          seedAnnouncements,
          seedPosts,
          seedProducts,
          seedOrders,
          seedNotifications,
          seedMembers,
          collectionSeeds,
        } = getInitialSeedData();

        for (const ann of seedAnnouncements) {
          await db
            .insert(announcements)
            .values({
              id: ann.id,
              category: ann.category,
              title: ann.title,
              summary: ann.summary,
              description: ann.description,
              dateLabel: ann.dateLabel,
              timeLabel: ann.timeLabel || null,
              location: ann.location,
              approvalStatus: ann.approvalStatus,
              published: ann.published,
              submittedBy: ann.submittedBy || null,
              createdAtLabel: ann.createdAt,
              createdTimestamp: ann.createdTimestamp,
              data: ann,
            })
            .onConflictDoNothing();
        }

        for (const p of seedPosts) {
          await db.insert(posts).values(p).onConflictDoNothing();
        }

        for (const prod of seedProducts) {
          await db.insert(products).values(prod).onConflictDoNothing();
        }

        for (const ord of seedOrders) {
          await db.insert(orders).values(ord).onConflictDoNothing();
        }

        for (const notif of seedNotifications) {
          await db.insert(notifications).values(notif).onConflictDoNothing();
        }

        for (const mem of seedMembers) {
          await db
            .insert(members)
            .values({
              ...mem,
              phoneKey: computePhoneKey(mem.phone),
              authKey: computeAuthKey(mem.phone, '123456'),
              passwordHash: computePasswordHash(mem.phone, '123456'),
              readAnnouncementIds: [],
            })
            .onConflictDoNothing();
        }

        for (const item of collectionSeeds) {
          await db
            .insert(collectionItems)
            .values(item)
            .onConflictDoNothing();
        }
      }

      await db
        .insert(collectionItems)
        .values({
          collection: 'appSettings',
          docId: 'seedState',
          isPublic: false,
          data: {
            initialSeeded: true,
            lugatPdfV3Seeded: true,
            dec12WeddingSeeded: true,
            officialInstitutionsV1Seeded: true,
            officialLogosV1Seeded: true,
            sihliRestoreFullNameV1Seeded: true,
            seededAt: new Date().toISOString(),
          },
        })
        .onConflictDoUpdate({
          target: [collectionItems.collection, collectionItems.docId],
          set: {
            data: {
              initialSeeded: true,
              lugatPdfV3Seeded: true,
              dec12WeddingSeeded: true,
              officialInstitutionsV1Seeded: true,
              officialLogosV1Seeded: true,
              sihliRestoreFullNameV1Seeded: true,
              seededAt: new Date().toISOString(),
            },
            updatedAt: new Date(),
          },
        });

      seededCheckedInProcess = true;
    } catch (error) {
      console.error('Database seeding failed:', error);
      throw new Error('Başlangıç verileri yüklenemedi.', { cause: error });
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
}
