# Integracja modułów

| Gałąź źródłowa | Rola | Zależności | Pierwsza baza PR | Warunek gotowości |
|---|---|---|---|---|
| `feature/domain` | Domain & QA | Szkielet | `main` | Czyste warstwy i testy domeny przechodzą w Jest |
| `feature/ztm-api` | Data & Security | Domena | `feature/domain` | Zachowana walidacja DTO, mapowanie czasu i kluczy |
| `feature/sqlite-auth` | Data & Security | Domena | `feature/domain` | SQLite inicjalizuje się asynchronicznie, zachowuje WAL, indeksy i haszowanie |
| `feature/favorites-store` | UI & State | Domena | `feature/domain` | Aktualizacja widoku, kolejka zapisu i rollback zachowują dotychczasowe działanie |
| `feature/theme` | UI & State | Szkielet | `main` | Powłoka uruchamia się i przywraca wybrany motyw |
| `feature/native-config` | Hardware & DevOps | Szkielet | `main` | Expo odczytuje zasoby i uprawnienia, a profil preview wskazuje APK |
| `feature/gps` | Hardware & DevOps | Domena | `feature/domain` | Adapter realizuje port i obsługuje odmowę dostępu do lokalizacji |
| `feature/departures-ui` | UI & State | API, SQLite, Zustand, motyw | Wspólna baza UI | Działają trasy odjazdów, konta i ulubionych |
| `feature/map` | Hardware & DevOps | UI, GPS, konfiguracja natywna | Wspólna baza mapy | Działa mostek, wybór obszaru i przejście do odjazdów |

W zespole trzyosobowym jedna osoba łączy role Data & Security oraz Hardware & DevOps.

```text
main -> domain
main -> theme
main -> native-config
domain -> ztm-api, sqlite-auth, favorites-store, gps
ztm-api + sqlite-auth + favorites-store + theme -> departures-ui
departures-ui + gps + native-config -> map
```

## Wczesny przegląd

Gałąź można publikować i przeglądać, gdy jest gotowa do pokazania. W zależnym PR najpierw użyj gałęzi nadrzędnej jako bazy. W przypadku dwóch gałęzi z kilkoma zależnościami wspólne bazy przygotowanych zmian można odczytać z ich historii:

```sh
git rev-parse feature/departures-ui~1
git rev-parse feature/map~1
```

Jeżeli zespół otwiera te PR przed scaleniem zależności, opublikuj wskazane commity jako tymczasowe gałęzie `feature/review-departures-ui-base` i `feature/review-map-base` i użyj ich jako baz PR. Gdy wszystkie zależności znajdą się w `main`, przestaw bazę na `main` i ponownie zweryfikuj diff i wyniki sprawdzeń. Scalanie przy użyciu merge commitów zachowuje SHA zależności. Przy wspólnym wdrożeniu prostego stosu dopuszczalne jest scalenie zrecenzowanego PR do gałęzi nadrzędnej i dostarczenie obu zmian jednym PR do `main`.

## Publikacja i przegląd kodu

1. Właściciel repozytorium publikuje początkowy `main` w pustym repozytorium GitHub, zaprasza członków zespołu i włącza ochronę przed rozpoczęciem integracji.
2. Na GitHub wymagaj Pull Request i co najmniej jednego zatwierdzenia przez inną osobę. Włącz rozwiązywanie dyskusji, zablokuj wymuszony push i usuwanie `main` oraz zastosuj reguły do administratorów, jeśli plan GitHub na to pozwala.
3. Opublikuj gałęzie tematyczne i przypisz je według ról. Autor opisuje zakres i zależności, dołącza log albo zrzut ekranu. Recenzent komentuje konkretne linie, omawia uwagi i zatwierdza zmiany w GitHub. Wybierz merge commit z komunikatem w konwencji Conventional Commits.
4. Przed odbiorem skonfiguruj zespołowy projekt EAS i identyfikatory aplikacji. Profil `preview` służy do wygenerowania APK. Potwierdź działanie na fizycznym telefonie z wyłączonym Metro, również w trybie samolotowym.

[Ochrona gałęzi GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Zmiana podstawy PR](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/changing-the-base-branch-of-a-pull-request)

## Dalszy zakres wariantu A

| Rola | Funkcjonalność UrbanPulse |
|---|---|
| Domain & QA | Model i reguły raportowania incydentów, pomiar odległości do przystanku lub pojazdu, granica 150 m, testy brzegowe z mockami i zamrożonym zegarem |
| Data & Security | Telemetria GPS i komunikaty dyspozytorskie TRISTAR, mapowanie adresów i dat, lokalne przechowywanie incydentów i zapytania przestrzenne |
| UI & State | Lista i formularz incydentów, komunikaty, zapis optymistyczny z rollbackiem |
| Hardware & DevOps | Wyświetlanie pojazdów w obszarze mapy, konfiguracja zespołowej kompilacji, weryfikacja APK przez scrcpy |

Osobno zweryfikuj istniejące ograniczenia offline. Przystanki i ulubione mają lokalny zapis. Odjazdy są pobierane na żywo, a Leaflet i kafelki mapy zależą od sieci. Sprawdź scenariusze zimnego startu bez sieci, odmowy uprawnień GPS oraz błędu zapisu do SQLite na urządzeniu.
