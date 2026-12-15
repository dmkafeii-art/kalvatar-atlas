# Tales of the Isles — Alpha 01 release gate and playtest
Status: code in development branch; no live site, no charges, no production Atlas changes. Kafeii has approved private alpha and a future $10–20 AI budget, not a paid deployment. Keep mock narrator and global AI budget zero for this release.

## Release scope
Goldwind opening, six districts, existing save-local test errand and companion, legal actions/free text supported by mock, server-side dice, trade, passage to Duskmire Haven when available, checkpoints, autosave and journal. EN/ES. No promise of unlimited free-form interpretation, complete combat, Castia, or production-quality stories. Use test saves, not a long-term campaign yet.

## Owner steps before staging
1. Choose an HTTPS hostname on a domain under your control. Prefer a subdomain already using Cloudflare DNS; no new purchase unless explicitly approved. If no domain is available, ask Flare to validate an alternative private staging origin and OAuth compatibility before buying anything.
2. Give Flare permission to create an isolated staging Worker and D1, and use Google Auth Platform with a dedicated web OAuth client in Testing mode. Register the exact staging origin and /auth/google/callback. Invite emails must be added both to Google test users and the solo invite list. Never reuse the Campaigns database or send credentials in chat/GitHub.
3. Follow the exact setup in solo/server/README.md (Private staging: what Kafeii does). No production Atlas deploy, and no public gameplay. Build from latest reviewed solo branch. Keep secrets in authorized server-side configuration, not the repo. Use free plan only unless owner approves another.
4. Before sending any link, verify mock mode, zero AI budget, correct database and invite enforcement in actual staging. Verify no external requests expose private passages. Verify a second account cannot read the first account's save. Review actual CPU/latency and Cloudflare usage. If a free-plan limit is hit, stop and report; do not upgrade automatically.
5. Once owner has a verified invite, share staging URL privately. Keep public Atlas link on the presentation page until owner approves a safe sign-in link.

## First owner playtest (EN or ES)
- Sign in, create a character with an ancestry, profession, goal and backstory. Try an invalid attribute distribution and verify it cannot start.
- Start in Goldwind; examine sheet, health, money, checkpoint and time. Try a suggested action, then an original typed action that the mock can interpret. Inspect the roll, result, and consequence.
- Ask about the missing satchel; visit the Sentinel Docks; search and return the object. Inspect the new quest checkpoint, money, and journal.
- Meet Nell; gain trust; recruit if eligible. Check her memories. Buy an oilskin coat; check the actual purse and inventory. Take passage when available.
- Refresh browser and reopen the save. Location, party, currency, history and checkpoint must match. Try export. Verify ended saves remain readable. Test checkpoint restore separately with a local deterministic defeat fixture (never force real player defeat).
- Test on phone portrait, desktop, keyboard navigation and both languages. Record screenshot, save version, action and observed problem; redact identity and credentials.
- Ask whether the game feels understandable, choices feel distinct, dice are satisfying, layout is legible, and what the player wanted to do but couldn't.

## Go/no-go
All latest branch CI checks pass; actual staging auth and D1 verified; no secrets in the browser/narrator; no charge; owner can complete a session and reload from their phone. Do not label as beta or enable live AI until the above is verified. AI evaluation and live calls require a separate explicit provider/model/budget approval.
