# Deployment Guide — Bowie Forever

## Prerequisites

- Node.js 20+
- Firebase CLI: `npm install -g firebase-tools`
- EAS CLI: `npm install -g eas-cli`
- Firebase project created at console.firebase.google.com
- Expo account at expo.dev

## 1. Firebase Setup

1. Create a Firebase project
2. Enable Authentication (Email/Password, Google, Apple)
3. Create Firestore database (production mode)
4. Enable Storage
5. Enable Cloud Functions (requires Blaze plan)
6. Copy config values to `apps/mobile/.env.local`

## 2. Deploy Security Rules

```bash
firebase login
firebase use --add   # select your project
firebase deploy --only firestore:rules,storage:rules
```

## 3. Deploy Cloud Functions

```bash
# Set Claude API key secret
firebase functions:secrets:set ANTHROPIC_API_KEY
# Enter your key from console.anthropic.com

# Deploy functions
firebase deploy --only functions
```

## 4. Mobile App — EAS Build

```bash
cd apps/mobile

# Login to Expo
eas login

# Configure project (first time only)
eas build:configure

# Update eas.json with your real Firebase env vars

# Development build (for testing on device)
eas build --platform all --profile development

# Production build
eas build --platform all --profile production

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

## 5. Web — Firebase Hosting

```bash
cd apps/mobile

# Build web
npx expo export --platform web

# Deploy
cd ../..
firebase deploy --only hosting
```

## Environment Variables

All vars with `EXPO_PUBLIC_` prefix are required in `apps/mobile/.env.local`.
See `apps/mobile/.env.example` for the full list.

## Important Notes

- Never commit `.env.local` or `google-services-key.json`
- EAS Secret Manager can store env vars securely for CI/CD
- The ANTHROPIC_API_KEY lives only in Firebase Secret Manager (never client-side)
