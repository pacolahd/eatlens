# Development Build Strategy

**Date:** 2025-01-07
**Status:** Decision Made - Using Local Builds
**Author:** Development Team

---

## The Problem

**Issue:** `expo-notifications` does not work in Expo Go as of SDK 53+

**Error Message:**
```
ERROR expo-notifications: Android Push notifications (remote notifications)
functionality provided by expo-notifications was removed from Expo Go with
the release of SDK 53. Use a development build instead of Expo Go.
```

**Impact:**
- Cannot test notification permissions in reminders onboarding screen
- Cannot test push notification functionality
- Blocks testing of complete user flow

---

## Options Considered

### Option A: EAS Cloud Builds (Rejected)
**Approach:** Use Expo Application Services to build in the cloud

**Pros:**
- No local setup required (no Xcode/Android Studio)
- Build iOS from Windows
- Automatic credential management
- Easy team distribution

**Cons:**
- ❌ Limited to 15 builds/month (free tier)
- ❌ Slower (upload → build → download = 15-20 min)
- ❌ Requires internet for builds
- ❌ Less control over build process
- ❌ Paid plans required for unlimited builds

**Why Rejected:**
- Developer has M1 Mac with Flutter experience
- Already has Xcode and Android Studio installed
- Prefers unlimited builds without artificial limits
- Faster local builds on M1 hardware

---

### Option B: Local Development Builds (SELECTED ✅)
**Approach:** Build development client locally using native tools

**Commands:**
```bash
# Build and install locally
npx expo run:ios      # For iOS (uses Xcode)
npx expo run:android  # For Android (uses Android Studio/Gradle)

# Daily development
npx expo start --dev-client
```

**Pros:**
- ✅ Completely free, unlimited builds
- ✅ Faster builds on M1 (~5-10 min vs 15-20 min cloud)
- ✅ Full control over build process
- ✅ Works offline (after initial setup)
- ✅ Easier native debugging
- ✅ No monthly build limits
- ✅ Developer already has required tools

**Cons:**
- Requires ~10-15 GB disk space (already available)
- First build takes ~10-15 minutes
- Need to manage credentials manually (developer has experience)

**Why Selected:**
- Developer has M1 Mac with Xcode and Android Studio (from Flutter)
- Experience with credential management (iOS provisioning, Android keystores)
- Prefers unlimited, fast local builds
- No artificial constraints or costs

---

### Option C: Hybrid Approach (Future Consideration)
**Approach:** Use EAS to generate credentials, then build locally

**Strategy:**
1. Run `eas build` once to auto-generate:
   - iOS certificates (.p12)
   - iOS provisioning profiles (.mobileprovision)
   - Android keystore (.jks)
   - All passwords and aliases

2. Download credentials:
   ```bash
   npx eas credentials
   ```

3. Configure local builds to use EAS-generated credentials:
   - Import iOS cert to Keychain
   - Copy provisioning profiles to ~/Library/MobileDevice/Provisioning Profiles/
   - Configure Android gradle with keystore

4. Build locally forever with production-grade credentials

**Benefits:**
- Professional credential management without manual setup
- Only uses 1-2 EAS builds total (well within free tier)
- Unlimited local builds after setup
- Same credentials used for production later

**When to Consider:**
- If manual credential setup becomes tedious
- When preparing for production release
- If need to share credentials across team

**Status:** Documented for future reference, not currently needed

---

## Decision: Local Development Builds

### Rationale

1. **Developer Background:**
   - M1 Mac with Flutter experience
   - Already has Xcode (for Flutter iOS development)
   - Already has Android Studio (for Flutter Android development)
   - Familiar with credential management (provisioning profiles, keystores)

2. **Technical Advantages:**
   - M1 provides fast local builds (~5-10 min)
   - No upload/download overhead
   - Direct control for debugging
   - Faster iteration cycle

3. **Cost & Limits:**
   - Zero cost
   - No build quotas or monthly limits
   - No dependency on external services
   - Works offline after initial setup

4. **Workflow Similarity:**
   - Nearly identical to Flutter development workflow
   - `expo run:ios` ≈ `flutter run` on iOS
   - `expo run:android` ≈ `flutter run` on Android
   - Familiar tooling and processes

---

## Implementation Plan

### Phase 1: Initial Setup (One-time)

**For iOS:**
```bash
# First build generates ios/ directory and builds
npx expo run:ios

# Subsequent builds
npx expo run:ios
```

**For Android:**
```bash
# Already has android/ directory from previous expo run:android
npx expo run:android
```

### Phase 2: Daily Development Workflow

```bash
# 1. Start development server
npx expo start --dev-client

# 2. App connects automatically (or scan QR)
# 3. Make code changes
# 4. Hot reload happens automatically
# 5. Full notifications support ✅
```

### Phase 3: When to Rebuild

**Rebuild Required When:**
- Adding new native packages (e.g., camera, biometrics)
- Changing app.json native configuration
- Updating Expo SDK version
- Modifying native code (ios/ or android/ directories)

**No Rebuild Needed For:**
- JavaScript/TypeScript code changes (95% of development)
- Styling changes (CSS, TailwindCSS)
- Navigation changes
- State management updates
- API integrations
- UI component changes

**Typical Frequency:** 1-3 rebuilds per month (only when adding native features)

---

## Development Build vs Expo Go

### Key Differences

| Feature | Expo Go | Development Build |
|---------|---------|-------------------|
| **Installation** | Pre-installed app | Custom app you build |
| **Bundle ID** | `host.exp.exponent` | `com.eatlens.app` (yours) |
| **Native modules** | Limited subset | All modules supported |
| **Notifications** | ❌ Not supported (SDK 53+) | ✅ Fully supported |
| **Custom native code** | ❌ Not possible | ✅ Fully supported |
| **QR code connect** | ✅ Yes | ✅ Yes |
| **Hot reload** | ✅ Yes | ✅ Yes |
| **Rebuilds** | Never needed | Only when adding native packages |

### What Doesn't Change

**Daily workflow remains identical:**
- Start server: `npx expo start --dev-client`
- QR code scanning works the same
- Hot reload works the same
- Debugging works the same
- JavaScript changes reload instantly

**The only difference:** Development build = custom app with your bundle ID and full native access

---

## Installation: Devices & Emulators

### One-Time Installation Per Device

**The development build must be installed on each device/emulator where you want to test.**

**iOS Simulator:**
```bash
# Build and auto-install
npx expo run:ios

# Or specify simulator
npx expo run:ios --device "iPhone 15 Pro"
```

**Android Emulator:**
```bash
# Build and auto-install
npx expo run:android

# Or specify emulator
npx expo run:android --device emulator-5554
```

**Physical Devices:**
```bash
# Connect via USB, then:
npx expo run:ios --device     # iOS device
npx expo run:android --device # Android device
```

**Important Notes:**
- Each device needs the development build installed once
- After installation, use `npx expo start --dev-client` for all development
- No need to reinstall unless native code changes
- Development build stays on device permanently (unlike Expo Go sessions)

---

## Credential Management

### Development Phase (Current)

**iOS Development:**
- Xcode auto-manages development certificates
- Development provisioning profiles auto-created
- No manual setup required for simulator/connected devices

**Android Development:**
- Debug keystore auto-generated by Gradle
- Located at: `~/.android/debug.keystore`
- Used automatically for debug builds

### Production Phase (Future)

**When Ready for App Store/Play Store:**

**Option 1: Manual Setup**
- Create production certificates in Apple Developer portal
- Generate production keystore for Android
- Configure in build configuration

**Option 2: EAS Credential Generation (Recommended)**
- Run `eas build` once to auto-generate production credentials
- Download and use for local production builds
- Saves hours of manual credential setup

---

## Troubleshooting

### Common Issues

**"Build failed" on first run:**
- Ensure Xcode is installed (for iOS)
- Ensure Android Studio is installed (for Android)
- Check that simulators/emulators are set up

**"Could not find iPhone 16" simulator:**
- Open Xcode → Preferences → Components
- Download desired iOS simulators

**Android Gradle errors:**
- Ensure ANDROID_HOME environment variable is set
- Check Java version (requires Java 17 for RN 0.81)

**"Development build not connecting":**
- Ensure same WiFi network
- Try manual connection with QR code
- Check firewall settings

---

## Cost Analysis

### Current Approach (Local Builds)
- **Setup Cost:** $0 (tools already installed)
- **Build Cost:** $0 per build
- **Monthly Cost:** $0
- **Annual Cost:** $0
- **Build Limits:** Unlimited

### Alternative (EAS Cloud Builds)
- **Free Tier:** 15 builds/month
- **Personal Plan:** $29/month for unlimited builds
- **Team Plan:** $49/month for unlimited builds + team features
- **Annual Cost:** $0 (free tier) to $348-588/year (paid)

**Savings with local builds:** $348-588/year

---

## Next Steps

1. **Immediate:**
   - ✅ `expo-dev-client` installed
   - ⏳ Build iOS development client: `npx expo run:ios`
   - ⏳ Build Android development client: `npx expo run:android`
   - ⏳ Test notifications in reminders screen

2. **Short Term:**
   - Install development build on all test devices
   - Verify notification permissions work
   - Test complete onboarding flow

3. **Long Term:**
   - Consider hybrid approach when preparing for production
   - Use EAS for production credential generation
   - Set up CI/CD for automated testing

---

## References

- **Expo Dev Client Docs:** https://docs.expo.dev/develop/development-builds/introduction/
- **EAS Build Docs:** https://docs.expo.dev/build/introduction/
- **Expo Notifications:** https://docs.expo.dev/versions/latest/sdk/notifications/
- **expo run:ios/android:** https://docs.expo.dev/workflow/run-on-device/

---

## Revision History

| Date | Change | Author |
|------|--------|--------|
| 2025-01-07 | Initial decision: Local builds selected | Development Team |
| 2025-01-07 | Documented hybrid approach for future reference | Development Team |
