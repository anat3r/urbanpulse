# UrbanPulse — plan realizacji wariantu A

Bazą audytu jest `feature/map` (`2b973ba`), zawierająca dziewięć wcześniejszych gałęzi. `main` pozostaje punktem startowym (`dd11492`). Źródłem wymagań jest [instrukcja projektu zespołowego](https://goluch.github.io/PAL/ProgUrzMobProj.html). [Instrukcja indywidualna](https://goluch.github.io/PAL/ProgUrzMob.html) wyjaśnia odziedziczone funkcje.

## Stan przed realizacją

| Wymaganie | Źródło | Stan | Potwierdzenie |
|---|---|---|---|
| Przystanki i odjazdy | A | Częściowo | Klient ZTM i SQLite dla przystanków; odjazdy tylko sieciowe, pustej bazy nie da się uruchomić offline |
| Telemetria, opóźnienie i Bounding Box pojazdów | A | Brak | Mapa i indeks SQLite obejmują tylko przystanki |
| Komunikaty dyspozytorskie | A | Brak | Brak klienta i widoku BSK |
| Incydenty, 150 m i odczyt offline | A | Brak | Obecny GPS służy wyłącznie do centrowania mapy |
| Architektura i ścisły TypeScript | § techniczny 1 | Jest | Encje i porty, DI w konstruktorach, ścisły tsconfig |
| SQLite WAL, klucze i indeks | § techniczny 2 | Częściowo | Są dla stopów, kont i ulubionych; brakuje nowych encji i cache feedów |
| Bcrypt i REST | Role Data & Security | Częściowo | Jest bcryptjs i Expo Crypto; wymagane dodatkowe feedy, bezpieczne daty i timeout |
| Zustand, FlatList, Native Animated | § techniczny 3 i 5 | Częściowo | Optymistyczne ulubione, FlatList i puls opóźnień; brak optymistycznych incydentów |
| Expo Location i Leaflet bridge | § techniczny 4 | Częściowo | Mostek i uprawnienie foreground; zimny start mapy zależy od CDN |
| Jest | § techniczny 6 | Częściowo | 14 testów, mock i sztuczny zegar; brakuje testów progów, świeżości i rollback incydentów |
| APK i demo fizyczne | § techniczny 7, Spotkanie 2 | Zewnętrzna weryfikacja | Profil preview jest; APK, scrcpy i test samolotowy wymagają środowiska |
| Ochrona main, prawdziwe review i obrona | Git, Spotkanie 2 | Częściowo | Są gałęzie i szablon; reguły GitHub, komentarze członków i obrona wymagają zespołu |
| Outbox B, grywalizacja C | Warianty B/C | Poza zakresem | Wybrany wariant A |

## Kolejność wdrożenia

| Zadanie i gałąź | Rola | Baza i zakres | Kryterium weryfikacji | Stan |
|---|---|---|---|---|
| `feature/incident-domain` | Domain & QA | `feature/domain`. Encje, porty, rejestracja i reguły świeżości/150 m | Jest obejmuje dystans tuż nad progiem, brak GPS, stary pojazd i zapis | Zrealizowane lokalnie |
| `feature/transit-data` | Data & Security | Domena, ZTM API, SQLite/auth. Klienci GPS i BSK, trwały cache, podstawowa lista przystanków offline, SQL incydentów | Testy DTO/timeout/cache, indeksowany zakres i transakcje, zgodność publicznych feedów | Zrealizowane lokalnie |
| `feature/mobility-ui` | UI & State | `feature/map` z danymi. Widoki komunikatów i zgłoszeń, integracja DI, odjazdy z cache, natychmiastowy zapis/rollback | Testy Zustand, lint, typy, prawidłowe stany braku sieci, danych i zgody | Zrealizowane lokalnie |
| `feature/live-map` | Hardware & DevOps | UI i dane. Bundlowany Leaflet, indeksowane pojazdy, odświeżanie tylko aktywnej mapy, wejście do formularza | Testy kontraktu mostka, świat bez CDN i poprawne ograniczenie do obszaru | Zrealizowane lokalnie |
| `feature/android-delivery` | Hardware & DevOps | `feature/native-config`. Tożsamość bez konta prywatnego, profil APK, polecenia i scenariusz wdrożenia | Expo config i eksport Android, ocena dostępności natywnej kompilacji | Zrealizowane lokalnie |
| `feature/urbanpulse-audit` | Domain & QA | Dokumentacja z `feature/urbanpulse-plan`. Powtórny audyt i playbook obrony | Sprawozdanie odróżnia pomiar lokalny i wymagania zewnętrzne | Zrealizowane lokalnie |

Weryfikacja instalatora na fizycznym telefonie, GitHub i obrona pozostają zewnętrzne. Wyniki, dowody i przypadki otwarte zawiera [audyt końcowy](requirements-audit.md).

## Decyzje

- Zgłoszenie jest lokalnym wpisem SQLite przypisanym do lokalnego konta. Instrukcja pokazuje lokalny repozytorium incydentów i nie definiuje wspólnego serwera zapisu. Brak synchronizacji między telefonami jest ograniczeniem.
- Pojazd kwalifikowany do zgłoszenia musi mieć pomiar z ostatnich dwóch minut. Starsze dane, odjazdy i komunikaty mogą pozostać widoczne jako cache, z oznaczeniem aktualności.
- Offline mapa zachowuje interakcje i warstwy transportowe. Podkład OSM pozostaje usługą online. Aplikacja nie pobiera z wyprzedzeniem kafli OSM.
- Tożsamość produkcyjna i konto EAS zależą od ustawień zespołu. Zdalne PR, zatwierdzenia, build i obrona wymagają wykonania przez uczestników.
