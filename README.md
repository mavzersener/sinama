# Sınama — uygulamalı suç analizi

Sınama, bir araştırma sorusundan başlayıp veriyi incelemek, alternatif açıklamaları değerlendirmek ve sonucu belirsizlikleriyle raporlamak için bilgisayarınızda çalışan bir uygulamadır.

**İlk deneme için** Atölye → Eğitim örneği yolunu izleyin. Güneydere'nin sentetik hırsızlık kayıtlarını iki eşit dönemde karşılaştırın. Mahalle seçimini değiştirerek ilçe toplamı ile mahallelerin nasıl farklılaştığını inceleyin. Kendi dosyanızı yüklemeniz gerekmez.

![Güneydere örneğinde dönem karşılaştırması](uygulama/web/public/rehber/ders3.png)

## 24 bölümde üç düzey

| Düzey | Bölümler | Örnek çalışma |
|---|---|---|
| Temel | 1–6 | Tek tıkla dönem değişimini görme ve grafiği yorumlama |
| Taktik | 7–16 | Zaman aralıklarını, tekrarları ve mekânsal yoğunluğu inceleme |
| İleri | 17–24 | Belirsizliği, alternatif açıklamaları ve müdahale etkisini sınama |

Kitap sekmesinde ders notları, uygulamalar, kendini sınama soruları ve geri bildirim alanları bulunur. İlerleme ve görüşler tarayıcıda saklanır. Tam kitap taslakları bu dağıtıma dahil değildir. Yerel okuma dosyaları kuruluysa ilgili bölümde açılır.

## Kurulum

Python 3.12 ve Node.js 24 ile proje kökünde aşağıdaki komutları çalıştırın.

```sh
python -m pip install -r uygulama/gereksinimler.txt
npm --prefix uygulama/web ci
npm --prefix uygulama/web run build
npm --prefix uygulama/atolye ci
npm --prefix uygulama/atolye run build
python -m uygulama --port 8824 --dil-modeli yok
```

Tarayıcıda `http://127.0.0.1:8824/atolye/?ekran=egitim` adresini açın. Windows'ta ayrı bir eğitim klasörüyle başlatmak için son komut yerine `python Egitimi_Ac.py` kullanabilirsiniz.

## Çalışma alanları

- **Rehberli** giriş sayfasında Soru → Plan → Hüküm adımlarını izleyin.
- **Veri bankası** bölümünde Excel veya CSV seçin. Tarih ve sayım sütunlarını kontrol edip iki dönem belirleyin. İlgili dersi aç düğmesi sizi seçtiğiniz düzeyin örnek bölümüne götürür.
- **Akış editörü** için Akışa bağla düğmesini kullanın. Run mevcut akışın tamamını çalıştırır. Sonuç paneli önizleme ile sunucu hesabını ayrı gösterir.
- **Araç testleri** 85 aracın kataloğunu ve varsa son yerel test kaydını gösterir. Yeni kurulumda gerçek verilerle çalıştırılmış bir rapor bulunmaz. Bir aracın yanıt vermesi bulgunun saha geçerliliğini kanıtlamaz.

## Veri ve gizlilik

Depo herkese açıktır. Gerçek Excel ve CSV dosyalarını, kişisel bilgileri, oturum kayıtlarını ve raporları buraya eklemeyin. Eğitim örnekleri sentetiktir. Yerel verileri proje klasörünün dışında tutun. Bir kayıt artışını yorumlarken bildirim ve veri kapsamındaki değişiklikleri de inceleyin.

## Düzen

```text
sinama/
  cekirdek/   deterministik suç analizi yöntemleri ve bilim katmanı (stdlib; suc_analizi mirası)
  uygulama/   tek FastAPI arka ucu; web/ Rehberli, atolye/ Atölye (DataFlow mirası)
  kiyas/      Bilimsel Muhakeme Kıyası (BMK) ve yöntem keşifleri (kesif/)
  betikler/   depo araçları (veri bekçisi, paketleme, eşdeğerlik, dondurma)
  tests/      testler (test verisi yalnız sentetik ve yalnız */sentetik/ altında)
  KARARLAR/   ADR'ler ve aşama kapanış dosyaları
```

## Geliştirme

```bash
git config core.hooksPath .githooks
```

```bash
python -X utf8 -m unittest discover -s tests
(cd cekirdek && python -X utf8 -m unittest discover -s tests)
(cd uygulama/web && npx playwright install chromium)
npm --prefix uygulama/web run e2e
npm --prefix uygulama/atolye run e2e
```

Kancalar her klonda bir kez etkinleştirilir. Commit öncesi veri bekçisi ve testler,
push öncesi itilecek tüm commit'lerin bekçi taraması çalışır.
