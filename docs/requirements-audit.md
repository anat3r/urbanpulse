# UrbanPulse — audyt wymagań i weryfikacja

Audyt bazowy obejmuje `feature/map` (`2b973ba`). Weryfikacja kodu końcowego obejmuje integrację od niezmienionego `main` (`dd11492`) przez wszystkie wcześniejsze gałęzie i etap A. Stan „lokalnie potwierdzone” opisuje wykonane testy na komputerze. Aktualizacja z 9 grudnia 2026: wszystkie gałęzie są scalone do `main` przez Pull Requesty, a aplikację uruchomiono na iPhonie w Expo Go.

| Wymaganie | Źródło | Stan przed | Stan końcowy | Potwierdzenie |
|---|---|---|---|---|
| Katalog przystanków i odjazdy | A, zasoby danych | Częściowo. Baza przystanków wymagała pierwszego połączenia, odjazdy tylko online | Potwierdzone lokalnie. Baza startowa i ostatni odczyt odjazdów działają bez sieci | Host SQLite z wyłączonym fetch załadował 2753 rekordy. Cache odjazdów przechowuje czoło czasu i odtwarza encje |
| Pozycje live, linia, kod i opóźnienie | A, zasoby danych | Brak | Potwierdzone lokalnie. Polling aktywnego widoku, rozróżnienie danych zapisanych i świeżych | Endpoint GPS HTTP 200, 370 poprawnie znormalizowanych pozycji w próbie. Testy duplikatów, błędnych i pustych danych |
| Filtrowanie pojazdów w widocznym obszarze | A, specyfika domenowa i § 2 | Brak. Bounding Box obejmował słupki | Potwierdzone lokalnie | SQL `BETWEEN`, `EXPLAIN QUERY PLAN` używa `idx_vehicles_bounds`. Marker wysyła zdarzenie przez mostek |
| Komunikaty o utrudnieniach | A, zasoby danych | Brak | Potwierdzone lokalnie | BSK HTTP 200 zwrócił prawidłowy pusty wynik w dniu próby. Przypadek z treścią, liniami i przedziałem dat pokrywają testy z udokumentowanym kształtem BSK v2 |
| Trzy rodzaje zgłoszeń | A, opis | Brak | Potwierdzone lokalnie dla zapisu lokalnego | Formularz, klasyfikacja, historia konta i SQLite. Próba hosta zapisała i odczytała encję przez adaptery projektu |
| Geofencing 150 m | A, specyfika domenowa | Brak | Reguła potwierdzona. Pomiar telefonu do sprawdzenia | Jest akceptuje 150 m, odrzuca 150,1 m, brak pozycji i niedokładność. Pojazd ze starym pomiarem jest odrzucany |
| Czysta architektura, DIP i TypeScript | § 1, kryterium 1 | Zrealizowane | Potwierdzone lokalnie | 92 pliki przeszły analizę AST pod kątem `any` i importów domeny. Typizacja i logika w konstruktorach use case. Ekrany biorą adaptery z kontenera DI |
| SQLite WAL, indeksy, relacje, inicjalizacja | § 2, Data & Security | Częściowo | Potwierdzone na hostowym SQLite. Urządzenie do sprawdzenia | Asynchroniczne otwieranie, migracje addytywne, kolejka zapisów, test WAL/FK i transakcji. Przechowywane są dane lokalne i ostatnie migawki |
| Bezpieczeństwo kont i odpowiedzi REST | Data & Security | Częściowo | Potwierdzone lokalnie | Zachowany bcryptjs z rejestracją generatora Expo Crypto. Nowe klienty walidują odpowiedzi, ISO UTC, wartości puste i limit czasu |
| Optimistic UI, listy i nawigacja | § 3, UI & State | Częściowo | Potwierdzone lokalnie | Zustand pokazuje zmianę przed zapisem i cofa tylko nieudaną. Testy rollbacku zgłoszeń i ulubionych (dodawanie, usuwanie, notatka, kolejka zapisów, zmiana użytkownika). Wiersze list są memoizowane. Expo Router |
| Lokalizacja i mapa | § 4, Hardware & DevOps | Częściowo | Mapa i prośba o lokalizację sprawdzone na iPhonie w Expo Go. Android do sprawdzenia | Mapa pyta o zgodę przy pierwszym otwarciu. Introspekcja Expo potwierdziła konfigurację Android i komunikat iOS. Chromium z zablokowanymi kaflami sprawdził render, obszar, kliknięcie raportu i stary marker |
| Animacja z native driver | § 5, UI & State | Zrealizowane | Zachowane | Wyróżnienie opóźnienia w komponencie `DelayHighlight` nadal korzysta z `useNativeDriver: true` |
| Tests Jest, mocki, sztuczny zegar | § 6, QA | 14 testów w 6 zestawach | Potwierdzone, 55 testów w 16 zestawach | Zegar obejmuje geofencing, wygaśnięcie pojazdu/komunikatu, odjazdy wokół północy i odświeżanie przystanków. Mocki obejmują awarię dysku, sieci, cache i współbieżność |
| Profil APK i automatyzacja | § 7, Hardware & DevOps | Częściowo | Konfiguracja potwierdzona lokalnie | `expo config --type introspect`, ręczny EAS job z profilem preview, sprawdzony YAML, eksport Hermes dla Android i iOS |
| Standalone APK bez Metro, scrcpy, tryb samolotowy | § 7, Spotkanie 2 | Weryfikacja zewnętrzna | Otwarte | Brak Android SDK/ADB/scrcpy, Docker Engine niedostępny, brak skonfigurowanego zespołowego EAS. Żaden APK nie został zbudowany |
| Git, role, szablon i ochrona main | Git, Spotkanie 1 | Częściowo | Potwierdzone w GitHub | Gałęzie tematyczne i Pull Requesty. Reguła dla `main` wymaga PR i jednego zatwierdzenia oraz blokuje force push i usunięcie gałęzi |
| Prawdziwe Code Review i udział członków | Git, Spotkanie 2 | Weryfikacja zewnętrzna | Częściowo | Scalone PR mają Approve innej osoby. Pytania i odpowiedzi w liniach kodu są w PR #37–#39.
| Obrona indywidualna | Spotkanie 2 | Weryfikacja zewnętrzna | Otwarte | Zespół prezentuje demo (5 min), audyt repo (5 min), znajomość własnego kodu (10 min) |
| Outbox z B, grywalizacja z C | Warianty B i C | Nie dotyczy | Nie dotyczy | Wybrany wariant A |

## Polecenia i wyniki

- `npm ci --offline --no-audit --no-fund` zainstalowało 1341 pakietów z istniejącego lockfile. Środowisko zgłosiło deprecjacje pakietów oraz dwa zablokowane pomocnicze skrypty instalacyjne. Testy i oba eksporty zakończyły się poprawnie.
- `npm run lint`, `npx --no-install tsc --noEmit`, `npm test` oraz `git diff --check dd11492...HEAD` przeszły w integracji.
- `npx --no-install expo config --type introspect --json` potwierdził tożsamość i uprawnienia. `npx --no-install expo export --platform android` i odpowiednik dla iOS wyprodukowały pakiety Hermes około 7 MB.
- Dane w pamięci, granice domeny i rollback sprawdzono w Jest. Schemat i działanie adapterów sprawdzono za pomocą `node:sqlite`. Mostek z rzeczywistym Leaflet sprawdzono w Chromium przy zablokowanym podkładzie. Pełny przebieg na natywnym urządzeniu pozostaje do sprawdzenia.
- 9 grudnia 2026 na aktualnym kodzie: `npm run lint`, `npx --no-install tsc --noEmit` i `npm test` (55 testów) przeszły. Pokrycie linii `src/domain` i `src/use-cases` wynosi około 96%.

## Ograniczenia i decyzje

Zgłoszenia są zapisywane lokalnie i przypisane do konta na tym urządzeniu. Wariant A opisuje raportowanie, a dydaktyczny przykład wykorzystuje SQLite. Współdzielony serwer zgłoszeń lub publikacja między telefonami wymagałaby dodatkowego kontraktu. Dane CKAN są źródłami odczytu. Do zgłoszenia pojazdu używana jest pozycja najwyżej sprzed dwóch minut. Mapa offline zachowuje lokalną warstwę transportową na tle schematycznym bez masowego pobierania kafli. `app.urbanpulse.groupa` jest proponowaną techniczną tożsamością do pierwszej kompilacji zespołu.

## Ocena gotowości

Obszar architektury (20), Zustand (15) oraz kod i testy są zweryfikowane lokalnie. SQLite/offline (15), sensory/mapa (15) i jakość/wdrożenie (15) wymagają dowodu na telefonie w zakresie działania platformy i samodzielnego APK. Kultura Git (10): PR i ochrona `main` są na miejscu, a od PR #37 recenzje zawierają dyskusję w liniach kodu. Obrona (10) pozostaje pracą członków zespołu. Zespół powinien przejść [scenariusz odbioru](android-delivery.md), zanotować dowody wyników, a następnie przejrzeć własny zakres kodu.

[Instrukcja zespołowa](https://goluch.github.io/PAL/ProgUrzMobProj.html) · [Katalog danych ZTM Gdańsk](https://ckan.multimediagdansk.pl/dataset/tristar) · [Zasady korzystania z kafli OSM](https://operations.osmfoundation.org/policies/tiles/)
