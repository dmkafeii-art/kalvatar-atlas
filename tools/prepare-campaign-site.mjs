import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const build = join(root, '.campaign-build');
const assets = join(build, 'public');
const publicDirectories = new Set(['assets', 'data', 'e', 'es', 'munitorum', 'rules', 'vendor']);
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0').filter(Boolean);
const html = readFileSync(join(root, 'index.html'), 'utf8');
const campaignLinks = html.match(/<meta name="campaigns-url" content="[^"]+">/g) || [];
if (campaignLinks.length !== 1) throw new Error('Expected one campaigns-url meta tag in index.html');

rmSync(build, { recursive: true, force: true });
mkdirSync(assets, { recursive: true });
for (const path of tracked) {
  const [folder] = path.split('/');
  if (!publicDirectories.has(folder) && !/^[^/.][^/]*\.(css|js|json|mjs)$/.test(path)) continue;
  const dest = join(assets, path);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(root, path), dest);
}

const campaignScripts = `
<meta name="campaigns-url" content="#campaigns">
<link rel="stylesheet" href="campaign-guide.css?v=1">
<script src="character-book.js?v=25" defer></script>
<script src="campaigns.js?v=36" defer></script>`.trim();
// The initial sidebar link must agree with the meta-driven hydrated navigation.
const campaignNav = /href="[^"]+#campaigns" data-nav="campaigns"/g;
const campaignNavLinks = html.match(campaignNav) || [];
if (campaignNavLinks.length !== 1) throw new Error('Expected one initial Campaigns navigation link');
writeFileSync(join(assets, 'index.html'), html.replace(campaignLinks[0], campaignScripts)
  .replace(campaignNav, 'href="#campaigns" data-nav="campaigns"'));

const entries = JSON.parse(readFileSync(join(root, 'entries.json'), 'utf8'));
const index = entries.map(({ id, title, aliases }) => ({ id, title, aliases }));
writeFileSync(join(build, 'atlas-index.json'), JSON.stringify(index) + '\n');
console.log(`Prepared the campaign site from the GitHub Atlas (${index.length} entries).`);
