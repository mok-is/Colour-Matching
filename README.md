# Colour Matching

A paint-mixing game: drop red, yellow, blue, white and black paint into a bowl,
stir until it is mixed, and match the target colour.

## Project layout

- `web/` – the game itself (one `index.html`, plus local fonts)
- `android/` – the Android app, made with [Capacitor](https://capacitorjs.com)
- `assets/` – source images for the app icon and splash screen

## Playing in a browser

The game is also a website: https://mok-is.github.io/Colour-Matching/

Every push that changes `web/` copies it to the `gh-pages` branch, which GitHub Pages serves.
On a phone, use **Add to Home Screen** to install it like an app; it then works offline too.

## Getting the app on an Android phone

Every push to GitHub builds the app automatically (see the **Actions** tab).

1. Open the repository's **Actions** tab and click the latest **Android build** run.
2. Under **Artifacts**, download **colour-matching-apk** and unzip it.
3. Copy `app-debug.apk` to the phone and open it. Allow "install unknown apps" when asked.

## Building on your own computer

Needs Node.js 24, Java 21 and the Android SDK.

```sh
npm ci
npx cap sync android
cd android && ./gradlew assembleDebug
```

After changing the icon or splash images in `assets/`, run `npm run assets`.

## Online Ranking and Duel (Firebase)

Ranking and live Duel run on Firebase's free Spark plan. Until
`web/firebase-config.js` holds a config, they show "coming soon".

- Players get a guest account automatically, so their Ranking scores save.
- Duel asks players to sign in with Google (or Apple, once set up). The guest
  account is linked to it, so scores are kept.
- `database.rules.json` holds the Realtime Database rules.
- `src/online.js` is the Firebase code; `npm run build` bundles it into `web/online.js`.
- In the Android app, Duel points players to the website, because Google
  sign-in pop-ups don't work inside an app.

To test locally, run the Firebase emulators (`firebase emulators:start --only auth,database`)
and point `FIREBASE_CONFIG.emulator` at them.
