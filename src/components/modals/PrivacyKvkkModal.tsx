import { ShieldCheck, X } from 'lucide-react';

interface PrivacyKvkkModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyKvkkModal({ open, onClose }: PrivacyKvkkModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kvkk-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[88vh] bg-white dark:bg-[#191B20] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-transparent dark:border-[#2A2D36] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="kvkk-modal-title"
                className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6] break-words leading-snug"
              >
                Gizlilik Politikası ve KVKK Aydınlatma Metni
              </h2>
              <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                6698 Sayılı Kişisel Verilerin Korunması Kanunu Kapsamında
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 text-xs sm:text-sm text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">
          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-[#981F35] dark:text-[#E56B7F]">
              1. Veri Sorumlusu
            </h3>
            <p>
              Bu mobil ve web uygulaması, <strong>Şıhlı Yardımlaşma ve Dayanışma Derneği</strong> tarafından
              üyelerimiz arasındaki iletişimi, duyuru paylaşımını, yardımlaşma faaliyetlerini ve kültürel
              etkinlikleri yürütmek amacıyla sunulmaktadır.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-[#981F35] dark:text-[#E56B7F]">
              2. İşlenen Kişisel Veriler ve Amaçları
            </h3>
            <p>
              Üyelik oluşturma ve dernek hizmetlerinden faydalanma sırasında; ad, soyad, telefon numarası,
              köy ve Adana ikametgah adres bilgileri, profil fotoğrafı, topluluk paylaşımları, etkinlik ve
              sipariş kayıtlarınız işlenmektedir. Bu veriler yalnızca dernek üyelik doğrulaması, taziye/düğün
              duyurularının iletilmesi, sipariş teslimatı ve gönüllülük/yardım başvurularının yönetilmesi
              amacıyla kullanılır; üçüncü taraf reklam şirketlerine satılmaz.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-[#981F35] dark:text-[#E56B7F]">
              3. Topluluk Kuralları, Şikayet Etme ve Kullanıcı Engelleme
            </h3>
            <p>
              Topluluk akışı, köy galerisi ve sözlük alanlarında genel ahlaka aykırı, hakaret içeren,
              yanıltıcı veya spam içerik paylaşılması yasaktır. Üyelerimiz uygunsuz buldukları paylaşım veya
              yorumları <strong>“Şikayet Et / Raporla”</strong> butonu ile dernek yönetimine bildirebilir ve
              rahatsızlık duydukları kullanıcıları <strong>“Kullanıcıyı Engelle”</strong> seçeneği ile kendi
              akışlarından anında gizleyebilirler. Raporlanan içerikler yöneticiler tarafından incelenerek
              kaldırılır.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-[#981F35] dark:text-[#E56B7F]">
              4. Veri Saklama Süresi ve Hesap Silme Hakkı
            </h3>
            <p>
              Kişisel verileriniz üyeliğiniz devam ettiği sürece güvenli bulut veritabanında saklanır. Üyelerimiz
              diledikleri zaman <strong>Profil → Hesabımı Sil</strong> butonunu kullanarak üyelik hesaplarını ve
              kişisel verilerini kalıcı olarak silebilirler. Hesap silme işlemi sonrasında oturumunuz derhal
              sonlandırılır ve üyelik kaydınız sistemden kaldırılır.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-bold text-[#981F35] dark:text-[#E56B7F]">
              5. KVKK Madde 11 Kapsamındaki Haklarınız & İletişim
            </h3>
            <p>
              6698 sayılı KVKK’nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme,
              düzeltilmesini veya silinmesini talep etme haklarına sahipsiniz. Talepleriniz için uygulama içi{' '}
              <strong>Hizmetler → İletişim Formu</strong> veya dernek resmi telefonu üzerinden yönetim kurulumuza
              ulaşabilirsiniz.
            </p>
          </section>
        </div>

        {/* Bottom Action Bar */}
        <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#14161A] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer"
          >
            Okudum, Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
