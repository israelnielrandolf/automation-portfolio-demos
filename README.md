# Automation demos

Three small, working demos of patterns I use as an automation engineer. They run in the browser, need no account or server, and use a made-up bike shop with made-up data. They contain no employer or client code or data.

Built with TypeScript, React and Vite, using Claude Code for AI-assisted development.

## 1. Webhook task router

**Problem:** requests arrive by webhook. Some are fake, some arrive twice, and some should never be handled without a person.

**What it does:** checks an HMAC SHA-256 signature, ignores repeated events, then routes routine work to an agent and anything about money or safety to a person. Unknown requests go to a triage desk.

**Try it:** send an event, send it again, then send the tampered copy.

**Limits:** handled event ids are kept in memory, the secret is visible because there is no server, and no AI model is called.

Code: `src/router.ts`

## 2. Nightly sync monitor

**Problem:** a nightly copy that trusts its source will overwrite good data when the source breaks.

**What it does:** refuses an empty source or a drop of more than 20%, keeps the last good copy, and runs three data checks after each successful save.

**Try it:** run a normal night, then an outage, and watch the stored count.

**Limits:** the source and the store are simulated in memory. There is no real schedule or database.

Code: `src/sync.ts`

## 3. Multi-language form engine

**Problem:** hand-built forms repeat the same questions, checks and translations in several places.

**What it does:** draws the form from one list of fields, which also drives validation, English and Filipino text, and a draft that survives a reload.

**Try it:** type a name, switch the language, then reload the page.

**Limits:** submitting shows the data on the page. Nothing is sent anywhere.

Code: `src/form.ts`

## Run it

```
npm ci
npm run dev
npm test
npm run typecheck
npm run build
```

`npm run build` writes a static site to `dist/`. Host it over HTTPS, because browsers only allow the signing code on secure pages. Link straight to a demo with `#router`, `#sync` or `#form`.
