# Instalator i pokaz UrbanPulse

## Budowa przez EAS

Przygotowany profil `preview` generuje wewnętrzny Android APK. `app.urbanpulse.groupa` jest proponowanym identyfikatorem zespołu. Ustal finalną wartość przed pierwszym podpisaniem lub dystrybucją. Konto i identyfikator projektu EAS są właściwością zespołowego projektu Expo.

1. W integracyjnym checkout uruchom `npx eas-cli@latest login` i `npx eas-cli@latest init` pod kontem zespołu.
2. Skonfiguruj poświadczenia podpisywania w EAS. Następnie uruchom `npx eas-cli@latest build --platform android --profile preview`. Po konfiguracji projektu można również wywołać `npx eas-cli@latest workflow:run .eas/workflows/preview.yml`.
3. Pobierz podpisany APK z zakończonego buildu. Przed pokazem zainstaluj go na fizycznym Androidzie i wyłącz Metro. Uruchom `scrcpy` przez USB.

[Profil APK](https://docs.expo.dev/build-reference/apk/) · [EAS Workflows](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/)

## Scenariusz odbioru

- Online wybierz przystanek, pobierz odjazdy, sprawdź komunikaty i zmień obszar mapy. Potwierdź kod pojazdu, linię i opóźnienie w dymku.
- Na świeżej instalacji z wyłączoną siecią sprawdź wyszukiwanie i warstwę stopów. Po próbie online uruchom ponownie w trybie samolotowym i potwierdź czas zapisanego odczytu, ulubione i historię zgłoszeń. Mapa zachowuje warstwy lokalne przy niedostępnych kaflach.
- Ze zgodą GPS i w zasięgu 150 m dodaj zgłoszenie przystanku. Odśwież listę i uruchom aplikację ponownie, aby sprawdzić trwałość. Zweryfikuj blokadę poza zasięgiem, brak zgody oraz stary pomiar pojazdu.
- Każdy autor pokazuje własny zakres, przepływ danych i stany błędów. Przygotuj rzeczywiste PR, komentarze do konkretnych linii, approve innej osoby i logi testów. Obronę wykonuje zespół zgodnie z punktami Spotkania 2.

Raport opisuje lokalne incydenty. ZTM Gdańsk jest źródłem oficjalnych danych i komunikatów. Dane OpenStreetMap pozostają źródłem podkładu online.
