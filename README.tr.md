# Denge · Mağaza dağıtım planı

[Uygulama](https://denge-mehmet-ozlu.candyladybird1024.chatgpt.site) · [Sunucu](https://denge-mehmet-ozlu.candyladybird1024.chatgpt.site/api/health) · [52 haftalık sonuçlar](benchmark.json)

500 mağaza ve sekiz ürün çeşidi için 104 haftalık sentetik satış verisi ürettim. LightGBM modeli 416.000 örnekle eğitildi. Python’dan çıkardığım ağaçları sunucuda JavaScript ile çalıştırıyorum. Modelin eğitimde görmediği 52 haftada tahmin üretip her mağaza için stok ve kapasiteyi denetliyorum.

## Karar yöntemi

Önce asgari teşhiri sağla. Aynı şehir ve SKU içinde öngörülen fazlalıkları açık mağazalara aktar. Kalan depo miktarını en yüksek tahmini açığa göre dağıt. Gerçekleşen talep yalnızca değerlendirmede kullanılır. Ortak depo havuzu ve mağaza kapasitesi altında her ek birim bir eksik birimi kapatır. Transferler için küresel optimum garantisi yoktur.

## Sonuçlar ve sınırlar

Eşit dağıtımla 1.390.196, Denge ile 454.451 birim talep karşılanamadı. Bu %67,31 fark hem tahmini hem de transferi içerir. Gerçek tasarrufu göstermez. Haftalar bağımsızdır. Lojistik maliyetleri ve depoda ürün bazlı stok sınırları modellenmedi.

## Doğrulama

Node 22 ile worker dizinini oluşturup `npm run build` ve `node api-test.mjs` çalıştırın. Servis özetleri D1 veritabanına yazılır. Gerçek kişi veya şirket verisi göndermeyin. [API ve yeniden eğitim](README.md).
## Alıştırma · 30 dakikada dağıtım motoru

1. İlk 5 dakikada aşağıdaki örneği kâğıtta çöz. Hangi sınırın önce devreye girdiğini yaz.
2. Sonraki 15 dakikada yalnızca exercise.mjs dosyasındaki allocate(shops, budget) fonksiyonunu doldur. Harici paket kullanma.
3. Node 22 ile `node --test practice.test.mjs` çalıştır. Testler başlangıçta bilinçli olarak kırmızıdır. Bir uç durum testi de sen ekle.
4. Son 10 dakikada çözümünü anlat. Hangi değişkenler sabit? Hangi durumda sıralama sonucu toplam sevkiyatı değiştirmez? Mağaza başına taşıma maliyeti eklense karar nasıl değişir?

Girdi her mağaza için id, stock, demand ve capacity alanlarını içerir. Hepsi güvenli, negatif olmayan tam sayı olmalı. Mağaza kimlikleri benzersiz ve pozitif olmalı. Mevcut stok kapasiteyi aşamaz. Bütçe negatif olmayan güvenli bir tam sayıdır. Bu koşullar bozulursa RangeError fırlat.

Çıktı giriş sırasına göre ek sevkiyat miktarlarıdır. Girdiyi değiştirme. Ne talebi ne kapasiteyi aşacak ek sevkiyat yap. Önce karşılanabilir açığı en büyük mağazaya gönder. Eşitlikte küçük kimlikle başla. Bütçenin tamamını kullanmak zorunlu değil.

Örnek olarak bir mağazada stok 1, talep 7, kapasite 3 olsun. İkinci mağazada stok 0, talep 5, kapasite 7 olsun. Altı ürünün varsa hangi mağaza kaç adet alır?

Çözümünü tamamladıktan sonra solution.mjs dosyasını aç. Sıralı çözümle kendi yaklaşımının zaman ve bellek karmaşıklığını karşılaştır.
