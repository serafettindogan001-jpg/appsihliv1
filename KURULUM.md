# ŞIHLI — Sıfırdan Android APK Kurulumu

Bu depo, **GitHub Actions** veya yerel bilgisayar üzerinden sıfırdan hata vermeden **Android APK** derleyecek şekilde tüm kurulum dosyalarıyla birlikte hazırlanmıştır.

---

## 1. GitHub Üzerinden Otomatik APK Alma (Önerilen)

1. Depodaki tüm dosyaları (`.github/`, `scripts/`, `src/assets/image/`, `kurulum-apk.sh`, `kurulum-apk.bat`, `.gitattributes`, `.npmrc`, `package.json`, `capacitor.config.json`) GitHub deponuza yükleyin.
2. Kod gönderdiğinizde (veya GitHub üzerinde **Actions → ŞIHLI - Android APK Kurulumu → Run workflow** butonuna tıkladığınızda) kurulum otomatik başlar.
3. İşlem tamamlandığında sayfadaki **Artifacts → sihli-apk** bağlantısından `SIHLI.apk` dosyasını indirip Android telefonunuza kurabilirsiniz.

---

## 2. Bilgisayarda Tek Adımda APK Alma

Bilgisayarınızda **Node.js (v20+)**, **Java JDK 17** ve **Android SDK (API 34)** kuruluysa ana dizindeki kurulum dosyasını çalıştırmanız yeterlidir:

- **Windows:** `kurulum-apk.bat` dosyasına çift tıklayın.
- **macOS / Linux:** Terminalde çalıştırın:
  ```bash
  chmod +x kurulum-apk.sh && ./kurulum-apk.sh
  ```

---

## 3. Dahil Edilen Sistem ve Özellikler

- **Türkçe Karakter Uyumlu Excel (.xlsx):** Yönetici panelindeki tüm "Excel'e Aktar" ve "Raporlar" butonları doğrudan gerçek OOXML `.xlsx` formatında dosya üretir; `ğ, ü, ş, ı, İ, ö, ç` harfleri bozulmaz, telefon numaralarının başındaki `0` korunur. Android APK üzerinde doğrudan İndirilenler klasörüne kaydedilip paylaşım/açma menüsü açılır.
- **Görsel Paketi (`src/assets/image/`):** Uygulamadaki tüm görseller, logo, sponsor görselleri, bildirim rozeti ve launcher ikonları tek klasörde toplanmıştır.
- **Tam Ekran Olmayan Android Görünümü:** Üst saat/pil çubuğu aydınlık/karanlık moda göre yüksek kontrastlı çalışır, alt navigasyon tuşları görünür kalır.
- **Kilit Ekranı Bildirimleri:** Zamanlanmış veya anlık bildirimler telefona düşer ve bildirime dokunulunca ilgili uygulama ekranına yönlendirir.
