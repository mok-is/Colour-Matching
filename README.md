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

## Not in the app yet

Online Ranking and live Duel need a server. They show "coming soon" in the app
until a Firebase project is set up.
