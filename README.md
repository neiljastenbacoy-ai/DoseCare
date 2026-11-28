# DoseCare

Medicine reminder & medication tracking app built with **Expo + React Native** (TypeScript).

Matches the UI from the project mockups and covers the features listed in the DoseCare project proposal (MOBPROG 2026-2027).

## Features implemented

- **Today dashboard** – greeting, care-plan banner with demo clock, overdue / due-soon dose cards, “Give dose”
- **Schedule** – morning / afternoon timeline for the day
- **History** – searchable dose records with taken-by info and time corrections
- **Settings** – patient profiles, demo clock, sound/vibration, light/dark theme toggle, time format, export / reset demo data
- **Add medication** – full form (name, strength, form, dose, quantity, instructions) + schedule (interval / specific times, days of week, taper, reminders, heads-up)
- **Multi-patient** – switch active profile (Alex Rivera / Maria Rivera demo data)
- **Local persistence** – AsyncStorage
- **Demo clock** – fixed to 27 Sep 2026 2:42 PM so overdue / due-soon states match the screenshots

## Design system (from screenshots)

| Token        | Value     |
|-------------|-----------|
| Primary     | `#0D7377` |
| Background  | `#F5F3EF` |
| Card        | `#FFFFFF` |
| Dark banner | `#1A2A2E` |
| Overdue     | `#C45C26` |
| Radius      | 12–20     |

## Run

```bash
cd DoseCare
npm install
npx expo start
```

Then open in Expo Go (Android/iOS) or press `a` / `i` for emulator.

## Project structure

```
src/
  components/   DoseCard, CarePlanBanner
  screens/      Today, Schedule, History, Settings, AddMedication
  navigation/   RootNavigator (tabs + stack)
  context/      AppContext (state + actions)
  data/         demo patients, meds, schedules, doses
  theme/        colors, spacing, radius
  types/        TypeScript models
  utils/        time helpers (demo clock aware)
```

## Notes

- Not medical advice. For personal organization only.
- Notifications are prepared in settings; wire `expo-notifications` when you want real push/local alerts.
- No backend – all data is local. Easy to swap AsyncStorage for Firebase later if needed.
