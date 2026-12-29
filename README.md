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
- **Supabase auth + database** – email/password accounts, cloud-synced care data, row-level security
- **Offline cache** – AsyncStorage keeps a local copy and seeds new cloud accounts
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

## Supabase setup

1. Open the project's SQL Editor:
   https://supabase.com/dashboard/project/acakkxxcmqmpbimahzbg/sql/new
2. Paste the contents of `supabase/schema.sql` and click **Run**.
   This creates `patients`, `medications`, `schedules`, `dose_records`, `user_settings`,
   the RLS owner policies, and the `sync_dosecare_state` RPC used for syncing.
3. Project URL and publishable key live in `.env` (and as fallbacks in `src/lib/supabase.ts`):
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Email confirmation is enabled on the project. After creating an account, confirm via the
   emailed link, then sign in. Turn off **Confirm email** in Authentication → Providers if you
   want instant sign-in during development.

How sync works:
- Sign up / sign in go through Supabase Auth (`src/utils/auth.ts`).
- On sign-in, `AppContext` pulls the user's rows (`src/lib/supabaseSync.ts`). A brand-new
  account gets the current local data pushed as its starting state.
- Every local change is debounced 500 ms and pushed atomically via the
  `sync_dosecare_state` RPC. RLS restricts every row to `auth.uid()`.
- The Settings → Data card shows live sync status (Synced / Syncing / Offline).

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
  context/      AppContext (state + actions + Supabase sync)
  data/         default settings / empty initial state
  lib/          Supabase client + remote sync helpers
  theme/        colors, spacing, radius
  types/        TypeScript models
  utils/        auth, time helpers (demo clock aware), scheduling
supabase/
  schema.sql    tables, RLS policies, sync RPC
```

## Notes

- Not medical advice. For personal organization only.
- Notifications are prepared in settings; wire `expo-notifications` when you want real push/local alerts.
- The publishable key is safe for the client; row-level security limits every row to its owner.
