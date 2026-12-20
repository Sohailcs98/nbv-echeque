# NBV E-Cheque Book: 5-Screen Demo App

**Multi Code Tech Solutions** · www.mctsolution.com · info@mctsolution.com

A clickable demo of the NBV E-Cheque Book for iPhone and Android, built with **React Native + Expo** (one codebase for both).
It uses **sample data only**. No real money moves and nothing connects to a bank.

---

## 1. The 5 screens

| # | Screen | What it does |
|---|--------|--------------|
| 1 | **Home** | Balance, money set aside, quick actions, PayAfter limit, recent E-Cheques with status |
| 2 | **New E-Cheque** | Choose payee, enter amount, reference and payment date. The balance is checked live: *no funds, no send* |
| 3 | **3-Step Check** | (1) Face scan using the phone's real Face ID / fingerprint, (2) 6-digit SMS code (simulated in the demo), (3) finger signature |
| 4 | **Confirmation** | E-Cheque issued, money set aside, reference number, who verified it |
| 5 | **Scan & Pay** | Scan a shop's QR code with the camera, choose *Business account* or *PayAfter (proposed)*, then the 3-step check |

Also works: the **Approvals** button opens the E-Cheque that still needs approval, and the Android back button.

```
App.js                      ← screen switching and app state
app.json                    ← app name, IDs, permissions (camera, Face ID)
eas.json                    ← cloud build settings
assets/                     ← app icon
src/theme.js                ← colours, money and date formatting
src/data.js                 ← sample data (replace with NBV API later)
src/components/ui.js        ← buttons, cards, pills…
src/components/SignaturePad.js
src/screens/                ← the 5 screens
```

---

## 2. Run it on your own phone (about 15 minutes)

**You need:** a computer (Windows, Mac or Linux) with **Node.js LTS** from nodejs.org, and the free **Expo Go** app on your phone.

```bash
# 1. Create an empty Expo project
npx create-expo-app@latest nbv-echeque --template blank
cd nbv-echeque

# 2. Copy these files from this folder into nbv-echeque, replacing the originals:
#    App.js, app.json, eas.json, assets/, src/

# 3. Install the 6 packages the app uses (expo install picks matching versions)
npx expo install expo-local-authentication expo-camera react-native-svg react-native-safe-area-context expo-status-bar @expo/vector-icons

# 4. Start it
npx expo start
```

Scan the QR code shown in the terminal: on **Android** use the Expo Go app, and on **iPhone** use the Camera app. The demo opens on your phone.

**Notes**
- On iPhone, **Expo Go may use the passcode instead of Face ID**. For real Face ID, make a development or TestFlight build (section 3).
- **To test Scan & Pay**, tap *Use a demo QR code*, or make a real QR at any free QR generator with this text:
  `{"merchant":"Island Hardware & Timber","amount":145000,"ref":"INV-4092","items":"Cement and rebar"}`
- If a phone has no face or fingerprint set up, the app offers *Continue (demo)*.

---

## 3. Make installable builds (no Mac needed)

Expo's **EAS** service builds the iPhone and Android apps in the cloud.

```bash
npm install -g eas-cli
eas login                 # free Expo account
eas build:configure

# Android file you can send to anyone (APK) for demos:
eas build -p android --profile preview

# iPhone build, then upload to TestFlight (needs an Apple Developer account):
eas build -p ios --profile production
eas submit -p ios

# Android build for Google Play:
eas build -p android --profile production
eas submit -p android
```

**Best way to demo to NBV and the 5 validation clients:**
- **Android:** send the APK link from the `preview` build, or use Google Play **internal testing**.
- **iPhone:** use **TestFlight**. Testers install the free TestFlight app and you invite them by email.

---

## 4. Publishing on the App Store and Google Play

### Accounts

| | Apple App Store | Google Play |
|---|---|---|
| Account | Apple Developer Program, **US$99 per year** | Play Console, **US$25 one-time** |
| Register as | **Organization** (needs a D-U-N-S number) | **Organization**. New *personal* accounts must first run a closed test with 12 testers for 14 days |
| Review time | Usually 1–3 days | Hours to a few days |

### ⚠️ Important for a banking app
- Apple requires apps in regulated fields such as **banking and financial services to be submitted by the legal entity that provides the service**, not by a developer on its behalf. Google Play has similar financial-services checks.
- **So the live NBV E-Cheque Book must be published under NBV's own Apple and Google accounts.** Multi Code Tech Solutions is added to those accounts as the developer.
- The **demo** can be shared now through TestFlight and Play internal testing under the MCT accounts, because it is a prototype with sample data that is not on public sale.

### What each store listing needs
- App name, short and long description, and category (Finance)
- App icon (included) and screenshots for phone sizes
- **Privacy policy web page** (required by both stores)
- **Support web page or email**
- Apple "App Privacy" answers and the Google "Data safety" form (camera, biometrics on device only, phone number)
- Google "Financial features" declaration
- A **demo login for reviewers**, with notes explaining the Face ID, SMS and QR steps

---

## 5. Do you need a domain and hosting?

### For the demo: **No.**
The demo runs entirely on the phone with sample data. You only need the developer accounts above.

### For the real app: **Yes.** Here is what is needed

| Item | What it is for | Notes |
|---|---|---|
| **Domain** | Website, API address and email | You already have **mctsolution.com**. Use `api.mctsolution.com` for test servers. The live system will likely use an **NBV domain** |
| **Website pages** | Privacy policy, support, terms | Required by both stores. Can be simple pages on mctsolution.com |
| **SSL certificate** | Secure HTTPS connection | Free (e.g. Let's Encrypt) or from the host |
| **Backend server (API)** | Creates E-Cheques, checks balances, sets money aside, talks to NBV's core banking | Hosted **inside NBV's data centre or a cloud NBV approves**. Banking data rules decide where |
| **Database** | E-Cheques, approvals, audit trail, receipts | Encrypted, backed up daily |
| **SMS provider** | Sends the 6-digit approval codes | A local Vanuatu mobile network's bulk-SMS service, sent from the **server**, never the app |
| **Push notifications** | "Approval needed" and "Payment received" alerts | Apple (APNs) and Google (FCM). Free, works with Expo |
| **File storage** | Receipt photos for AI bookkeeping (add-on) | Encrypted cloud storage |
| **Monitoring and logs** | Uptime alerts and error tracking | e.g. Sentry for app crashes |
| **Security testing** | Independent penetration test before launch | NBV's security team will require it |

Face ID and fingerprint checks happen **on the phone**. No face data is ever sent to a server.

---

## 6. From demo to real app: developer checklist

1. Replace `src/data.js` with calls to the NBV backend API, over HTTPS only.
2. Send and check SMS codes **on the server**. Remove the "Demo mode" code banner.
3. Store login tokens with `expo-secure-store`, and add session timeout and device binding.
4. Upload the signature image with the approval and keep it in the audit trail.
5. Add two-director approval rules and smart limits set by the business owner.
6. Add Bislama and French translations.
7. Add jailbreak/root detection and certificate pinning, then do an independent security test.
8. Set up NBV's Apple and Google accounts and submit under NBV.
