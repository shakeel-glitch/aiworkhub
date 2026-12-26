# AI WorkHub — Android & Google Play Store Deployment Guide

## 1. Current Android Project Configuration
- **Application ID (`applicationId`):** `org.aiworkhub.app` (configured in `capacitor.config.ts` and `android/app/build.gradle`)
- **App Name:** `AI WorkHub`
- **Target / Compile SDK:** `37` (`android/variables.gradle`), `minSdkVersion`: `26`
- **Bundled Native Plugins:**
  - `@capacitor/app` — Hardware Android back-button routing
  - `@capacitor/browser` — Opens external ATS employer portals in Chrome Custom Tabs
  - `@capacitor/status-bar` & `@capacitor/splash-screen` — Adaptive theme status bar & splash control
- **Store Listing Graphics Pre-Generated:**
  - `android/play-store-assets/playstore-icon-512x512.png` (512×512 app icon)
  - `android/play-store-assets/playstore-feature-1024x500.png` (1024×500 feature graphic)
- **Privacy & Account Deletion Route (Play Console Policy Ready):**
  - `/privacy` (`src/pages/Privacy.tsx`) includes both the privacy disclosures and self-service Firebase/Firestore account deletion (`#delete-account`).

---

## 2. Configure Production Environment Before Building Release
1. Set your hosted Node/API origin in `.env` (leave empty for same-origin web deployments):
   ```env
   VITE_API_BASE_URL=https://your-production-api-domain.com
   ```
2. In **Firebase Console → Authentication → Settings → Authorized domains**, ensure `localhost` is authorized (Capacitor serves the bundled Android app over `https://localhost`).
3. Rebuild and sync web assets into `android/`:
   ```bash
   npm run android:sync
   ```

---

## 3. Generate Upload Keystore & Signing Config (One-Time Setup)
Requires JDK 17+ (`keytool`) and Android SDK (`Android Studio` or Android CLI):

```bash
cd android
keytool -genkey -v -keystore release-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias aiworkhub-upload
```

Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in your credentials *(this file is gitignored)*:
```properties
storeFile=release-upload-key.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=aiworkhub-upload
keyPassword=YOUR_KEY_PASSWORD
```

---

## 4. Build Signed Release `.aab` for Google Play Store
```bash
npm run android:sync
cd android
.\gradlew.bat bundleRelease
```
The signed Android App Bundle will be output at:
`android/app/build/outputs/bundle/release/app-release.aab`

To open directly in Android Studio instead:
```bash
npm run android:open
```
Then select **Build → Generate Signed Bundle / APK → Android App Bundle**.

---

## 5. Google Play Console Checklist
- [ ] Upload `app-release.aab` to **Internal testing** track first and test on a physical Android device.
- [ ] Upload `android/play-store-assets/playstore-icon-512x512.png` and `playstore-feature-1024x500.png` + 2+ phone screenshots.
- [ ] Set **Privacy Policy URL** to `https://your-domain.com/privacy`.
- [ ] Set **Account Deletion URL** in Data Safety to `https://your-domain.com/privacy#delete-account`.
- [ ] Verify Google Play **Play App Signing** is enabled and complete Data Safety + Content Rating questionnaires.
