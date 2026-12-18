# MalayLingo

An AI speaking buddy that helps English-first children in Malaysia feel confident speaking Bahasa Malaysia.

Children chat out loud with **Kancil**, a friendly mousedeer, in everyday Malaysian scenes like ordering at the mamak or a video call with Atuk and Nenek. Mixing in English is welcome. Kancil never marks anything wrong; it answers what the child meant and naturally models the Malay. After each session, parents get a short summary in English.

## What's in the MVP

- **Five scenes:** mamak, making a new friend, Atuk & Nenek, pasar malam, and the weekend.
- **Three levels:** *Pemula* (starter), *Boleh* (getting there) and *Hebat* (confident). Kancil's sentence length and the suggested replies change with the level.
- **Voice chat:** push-to-talk in Malay (`ms-MY`). Kancil's replies are read aloud.
- **Gentle recasts:** when the child uses English or an unnatural phrase, a 💡 card shows the natural Malay, and the child can tap it to hear it.
- **"You could say…" chips:** two or three easy replies the child can tap to hear, then say themselves.
- **"Help me say it":** the child types something in English and gets the Malay, broken into syllables, with audio.
- **Stars:** earned for every turn the child speaks, not for being correct.
- **Parent summary:** what the child managed, their confidence, words from the session, and one phrase to use in real life this week.
- **Safety:** Kancil never asks for or repeats personal details. If a child says something worrying, Kancil suggests talking to a trusted grown-up and the app shows a notice. Nothing the child says is stored.

## Layout

```
app/      Expo (React Native) app: iOS, Android and web
server/   Node + TypeScript API that holds the Claude key and talks to Claude
```

The app never holds an API key. It calls the server, and only the server calls Claude.

## Running it

### 1. Server

```bash
cd server
npm install
cp .env.example .env      # MOCK_AI=1 by default: canned replies, no key needed
npm run dev               # http://localhost:8787
```

To use Claude, set `MOCK_AI=0` in `.env` and give the server credentials:

```bash
ant auth login            # or set ANTHROPIC_API_KEY in server/.env
```

The server uses `claude-opus-5-5`; change it with `KANCIL_MODEL`. Chat turns run at low effort to keep replies quick, and summaries at medium effort.

### 2. App

```bash
cd app
npm install
cp .env.example .env      # set EXPO_PUBLIC_API_URL
npx expo start
```

- **Web** (press `w`): everything works, including the microphone in Chrome.
- **Real phone:** speech recognition uses a native module that **Expo Go doesn't include**, so you need a development build: `npx expo run:android`, `npx expo run:ios`, or `npx eas-cli@latest build --profile development`. In Expo Go the app still runs, but the child types instead of speaking.
- On a phone, `localhost` means the phone itself. Set `EXPO_PUBLIC_API_URL` to your computer's LAN address, e.g. `http://192.168.1.20:8787`.

### Checks

```bash
cd server && npm run typecheck && npm test     # API tests run in mock mode
cd app && npm run typecheck && npx expo lint
```

## Before testing with families

- **Set `APP_TOKEN`** on the server and the same value as `EXPO_PUBLIC_APP_TOKEN` in the app. Without it, anyone who finds the server URL can spend your API credit. A token shipped in an app isn't truly secret, so add real sign-in and rate limiting before any wider release.
- **Check speech recognition on the devices families actually use.** Children's Malay is hard for on-device recognisers, and quality varies by phone and by whether the Malay language pack is installed. All recognition code is in `app/src/lib/speech.ts`, so it's easy to swap for a cloud recogniser later.
- **Check the text-to-speech voice.** Kancil uses the device's `ms-MY` voice. If a device has none, it falls back to a default voice that will mispronounce Malay.
- **Have a native speaker review the prompts** (`server/src/prompts.ts`) and some real transcripts, especially for Indonesian words slipping in.
- **Privacy (PDPA):** the app sends what the child says to the server and to Claude, but stores nothing. Tell parents this in plain language and get their consent before testing.

## Where things live

| What | File |
|---|---|
| Kancil's personality, teaching style and safety rules | `server/src/prompts.ts` |
| Scenes and opening lines | `server/src/scenarios.ts` |
| Response shapes (also the instructions for each field) | `server/src/schemas.ts` |
| Claude calls | `server/src/kancil.ts` |
| Mock replies | `server/src/mock.ts` |
| Chat screen | `app/src/app/chat/[id].tsx` |
| Speech in and out | `app/src/lib/speech.ts` |
