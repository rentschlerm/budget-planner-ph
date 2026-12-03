# Budget Planner PH

An Expo (React Native) budget app for moving out and living on your own in the Philippines. It runs on Android and iOS.

## Features
Budget Planner and Sahod are now one app, with a simple, minimalist design.

- **Home:** one ring showing what's left this month and how much you can spend per day. Every category is a small ring; tap one to log spending.
- **Payday** (from Sahod): the list of things you set aside each payday (rent, bills, savings, or any category you choose), with the account each one goes to. Ticking an item logs that amount as an expense in its category, so your budget updates by itself. Unticking removes it. Includes a 🔥 streak and payday reminders.
- **History:** month by month, grouped by day. Payday entries show a ✓ badge. Tap one to edit or delete it.
- **Plan:** pay, paydays (any two days, or monthly), categories, and the Needs / Wants / Savings split. Move-in fund, reminders, updates and reset are here too.
- **+ button:** add an expense, or scan a receipt.
- Everything is saved on the phone. No account or internet needed.

## Run it
```bash
npm install
npx expo install --fix   # aligns package versions with your Expo SDK
npx expo start
```
Scan the QR code with the **Expo Go** app on your Android phone.

## Get the APK from GitHub (recommended)
1. Create a **public** repo named `budget-planner-ph` on GitHub. If you use another name, update `src/config.js`.
2. Push this folder to its `main` branch.
3. Open the **Actions** tab. "Build Android APK" runs automatically and takes about 10–15 minutes.
4. Open **Releases** on your phone, download `budget-planner-1.0.X.apk`, and install it. Allow "Install unknown apps" if Android asks.

### Auto-updates
Every push to `main` builds a new release with a higher version number (`1.0.<build number>`).
When the app opens, it checks the latest GitHub Release. If a newer version is there, it asks you to download it.
Installing the new APK on top of the old one keeps your data. You can also tap **Budget → Check for updates**.

Builds are signed with the standard Expo/React Native debug key, so every build has the same signature and updates install cleanly. That's fine for personal use. Use your own signing key before publishing to the Play Store.

## Alternative: build with Expo's servers (EAS)
`eas.json` is already set up so the `preview` profile builds an `.apk`.
```bash
npm install
npx expo install --fix
npm install -g eas-cli
eas login                                # free account at expo.dev
eas build -p android --profile preview
```
When it finishes (about 10–20 min), EAS shows a link and QR code. Open it on your phone, download the APK, and allow "Install unknown apps" when Android asks.

## Project layout
```
App.js                  tabs, state, add button, payday ticks
src/defaults.js         starter categories & move-in checklist
src/payday.js           paydays, checklist amounts, streak
src/notify.js           payday reminders
src/storage.js          AsyncStorage save/load
src/components.js       rings, sheets, rows, chips
src/screens/            Home, Payday, History, Plan, Move-in, Setup
```
