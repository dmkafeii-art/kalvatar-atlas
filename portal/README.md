# Kalvatar official gateway

Nova's bilingual public homepage. The source preview is served by existing GitHub Pages under `/portal/`; the same page can be deployed at `kalvatar.com` independently of the Atlas and Tales Worker. It uses approved Atlas artwork, its Cormorant font (OFL), and two original soundtrack tracks. No account, private data, API calls, analytics or dependency installation. Music starts only after a visitor presses play.

## Standalone deployment

Cloudflare Pages project (Git integration):
- Repository: `dmkafeii-art/kalvatar-atlas`
- Production branch: `main`
- Root directory: repository root (leave blank)
- Framework preset: None
- Build command: `node portal/build.mjs`
- Build output directory: `portal-dist`

Once the Pages project is deployed and its preview URL is verified, use the project's **Custom domains** panel to attach `kalvatar.com`. Add `www.kalvatar.com` only if desired. Do not replace existing `atlas` or `play` DNS records, Workers, Google OAuth callbacks, D1 databases or access policies. Check HTTPS and all three destinations after attachment. The source preview is not the apex deployment.

The build copies only media actually referenced in the portal and the font license. It deliberately does not package Atlas JSON, campaign code, private records or configuration. Assets stay in their existing canonical locations; don't add generated `portal-dist/` to Git.

## Routing

- Atlas: https://atlas.kalvatar.com/
- Tales of the Isles (private alpha): https://play.kalvatar.com/
- Campaigns: the dedicated public portal section is `#campaigns` (apex target: `https://kalvatar.com/#campaigns`). Its buttons open the current Campaigns host at `#campaigns` and `#use-invitation`. The public portal does not load campaign data.
- Owner-approved Campaigns hostname: `https://campaigns.kalvatar.com/`. The existing hosted Campaigns app serves this custom hostname with active DNS and TLS. Both public portal actions use this origin, as does the static Atlas navigation. The hosted Campaigns build retains an internal `#campaigns` route. The existing host and authentication/storage remain unchanged; signed-in invitations and DM permissions must be verified by the owner after the domain switch. Do not copy campaign records into the portal.

Language preference and music volume are local to the portal; this is not a single sign-on service. No login or session migration is performed here.

## QA

Run `node portal/build.mjs` and serve the resulting `portal-dist/` locally. Verify EN/ES, 1280×800 and 390×844, keyboard navigation, destination links and audio controls; ensure no horizontal overflow. Then verify the hosted page and apex HTTPS separately.
