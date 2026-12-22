# Tingla — jonli radio

Reklamasiz jonli radio pleyer: 51 ta stansiya, qidiruv, sevimlilar, uyqu taymeri va telefon qulf ekranidan boshqaruv.

Musiqa va metama'lumotlar [SomaFM](https://somafm.com) dan olinadi (tinglovchilar qo‘llab-quvvatlaydigan, reklamasiz radio).

## Imkoniyatlar

- **Stansiyalar katalogi** — tinglovchilar soni bo‘yicha saralangan, qidiruv va janr filtrlari bilan
- **Sevimlilar** — brauzerda saqlanadi
- **Hozir efirda / so‘nggi treklar** — har 15 soniyada yangilanadi
- **Avtomatik qayta ulanish** — aloqa uzilsa 5 martagacha (1s → 16s) urinadi, internet qaytganda davom etadi
- **To‘xtatish trafikni ham to‘xtatadi** — pauza paytida stream yuklanib turmaydi
- **Uyqu taymeri** — 15/30/60/90 daqiqa
- **Ulashish** — `?station=<id>` havolasi bilan
- **Media Session** — qulf ekran, quloqchin tugmalari, keyingi/oldingi stansiya
- **Klaviatura** — `Space` ijro/to‘xtatish, `M` ovoz, `N`/`P` stansiya
- **PWA manifest** — telefonga o‘rnatish uchun

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # node:test unit testlar
npm run lint
npm run build
```

## Tuzilishi

| Fayl | Vazifasi |
| --- | --- |
| `src/pages/Muzik.jsx` | Pleyer sahifasi va ijro holati |
| `src/components/StationBrowser.jsx` | Stansiyalar ro‘yxati, qidiruv, filtrlar |
| `src/hooks/usePoll.js` | Davriy so‘rovlar (eski javoblarni tashlab yuboradi) |
| `src/radioApi.js` | SomaFM ma'lumotlarini parse qilish |
| `src/playerAudio.js` | Audio boshqaruvi va yordamchi funksiyalar |
| `src/storage.js` | `localStorage` sozlamalari |

`index.html` dagi `no-referrer` siyosati kerak: SomaFM `localhost` referrer bilan kelgan stream so‘rovlariga 403 qaytaradi.
