# KEREK — Project SYNAPSE v3.1

Expo (SDK 52) + React Native cognitive shell: Trinity HUD, chrono branches, local SQLite graph + hybrid search, multi-provider LLM streaming, SecureStore API keys, optional Xenova embeddings on web.

## Requirements

- Node.js 20+
- For native modules (MMKV, SQLite): Expo dev client or `npx expo prebuild`

## Setup

```bash
cd kerek
npm install
npx expo install
npx expo start
```

Add provider keys in the **CORTEX** tab (stored in Expo **SecureStore** — never committed).

## Publish to GitHub (Windows)

From PowerShell (interactive window so you can sign in):

```powershell
cd c:\Users\MT\Documents\kerek
powershell -ExecutionPolicy Bypass -File .\scripts\publish-github.ps1
```

Optional repo name: `.\scripts\publish-github.ps1 my-repo-name`

## License

MIT (add your preferred license if different).
