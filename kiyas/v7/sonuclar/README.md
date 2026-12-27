# V7 ölçümleri

[Önceki kayıt](v7-90bf25a.json) 90bf25a sürümündeki ölçümü korur. [Güncel kayıt](v7.json) yerel sinama-etki-v1.4 ölçümüdür. Ön kayıt, veri üreteci, tohumlar ve karar eşikleri korunmuştur. Yeniden üretim için depo kökünde `python kiyas/v7/kos_v7.py --dogrula` çalıştırın.

Gerçek etki içeren 100 sentetik senaryoda K13.1 ölçüsü 0,94’ten 0,83’e düştü. Alt sınır 0,80. Önceki dağılım 94 desteklendi ve 6 belirsizdi. Güncel dağılım 83 desteklendi, 11 kırılgan ve 6 belirsizdir.

Yeni değerlendirme, tampon bölgede büyük bir artışın dışlanamadığı veya müdahale ve tampon bölgeleri birlikte ele alındığında net azalışın gösterilemediği durumlarda yer değiştirme açıklamasını açık tutar. Bu açıklamanın en güçlü rakip olduğu senaryoların sayısı 4’ten 15’e çıktı. Bu karşılaştırma sahadaki etkiyi ölçmez.
