#!/usr/bin/env python3
"""Stage the approved Possum portrait and source-limited bilingual entry.

Run from a clean checkout of the latest Atlas main (or rebase this branch):
  python3 tools/publish-possum.py /path/to/Possum_Atlas_Approved_Art.zip
Then review git diff and the live desktop/mobile layouts before committing.
No automatic push, merge, or publication.
"""
import json
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
if len(sys.argv) != 2:
    raise SystemExit(__doc__)
archive = Path(sys.argv[1]).resolve()
stem = 'possum-portrait-v1'
names = [f'assets/folk/{stem}-{w}.webp' for w in (480, 960, 1536)]

en = {
    "id": "possum", "title": "Possum", "category": "folk", "region": "All regions",
    "subtitle": "Amber eyes and wooden antlers",
    "summary": "A young green-skinned goblin with a wooden right arm, amber eyes and branching wooden antlers.",
    "sections": [{"title": "Appearance", "paragraphs": [
        "Possum is a young goblin with green skin, thick eyebrows and a luxuriant, unruly mane of jet-black hair. His amber eyes shine beneath a cold, melancholy expression. His right arm is made of wood, while his left is wrapped in bandages.",
        "He wears a worn white shirt and brown trousers, with emerald cloth bearing druidic details hanging from his waist. His feet are bare except for partial wrappings. Two wooden growths rise from behind his ears in the shape of antlers, hung with vines, greenery and a few flowers."
    ]}],
    "facts": [["People", "Goblin"], ["Eyes", "Amber"], ["Distinguishing features", "Wooden right arm and branching wooden antlers"]],
    "source": "Kafeii · approved character description, 2026-12-13",
    "aliases": [], "dossier": {"format": "character-v1", "status": "source-limited"},
    "translations": {"es": "complete"}, "related": ["goblinoids"]
}
es = {
    "title": "Possum", "subtitle": "Ojos ámbar y cornamenta de madera",
    "summary": "Un joven goblin de piel verde, brazo derecho de madera, ojos ámbar y cornamenta de madera ramificada.",
    "sections": [{"title": "Aspecto", "paragraphs": [
        "Possum es un joven goblin de piel verde, cejas pobladas y una frondosa y desaliñada melena azabache. Sus ojos ámbar brillan bajo una expresión fría y melancólica. Su brazo derecho está hecho de madera, mientras que el izquierdo está cubierto de vendas.",
        "Viste una camisa blanca poco cuidada y pantalones marrones, de cuya cintura cuelgan ropajes esmeralda con detalles druídicos. Lleva los pies descalzos, salvo por vendajes que los cubren parcialmente. Desde detrás de sus orejas se alzan dos protuberancias de madera en forma de cornamenta, de las que cuelgan lianas, vegetación y unas pocas flores."
    ]}],
    "facts": [["Pueblo", "Goblin"], ["Ojos", "Ámbar"], ["Rasgos distintivos", "Brazo derecho de madera y cornamenta de madera ramificada"]]
}

def read(name):
    return (ROOT / name).read_text(encoding='utf-8')

def bump(text, pattern):
    out, n = re.subn(pattern, lambda m: m.group(1) + str(int(m.group(2)) + 1), text)
    if n != 1:
        raise SystemExit(f'Expected one cache version for {pattern}; found {n}')
    return out

def json_append(text, obj, end):
    # Preserve original bytes except the new item and last separator.
    trim = text.rstrip()
    if not trim.endswith(end):
        raise SystemExit('Unexpected JSON shape')
    block = json.dumps(obj, indent=1, ensure_ascii=False)
    if end == ']':
        block = '\n'.join(' ' + l for l in block.splitlines())
    else:
        block = '\n'.join(block.splitlines()[1:-1])
    return trim[:-1].rstrip() + ',\n' + block + '\n' + end + '\n'

raw_en, raw_es, app, index, pack = map(read, ['entries.json','entries_es.json','app.js','index.html','pack2.js'])
a, b = json.loads(raw_en), json.loads(raw_es)
if any(x['id'] == 'possum' for x in a) or 'possum' in b or re.search(r'["\x27]possum["\x27]\s*:',app):
    raise SystemExit('Possum already exists; reconcile the existing entry rather than replacing it.')
if not any(x['id'] == 'goblinoids' for x in a):
    raise SystemExit('Missing goblinoids link; verify current canon.')
if any((ROOT / n).exists() for n in names):
    raise SystemExit('Existing portrait assets; do not overwrite.')
with ZipFile(archive) as z:
    images = {n: z.read(n) for n in names}
for n, data in images.items():
    if len(data) < 1000 or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        raise SystemExit(f'Invalid WebP: {n}')
new_en = json_append(raw_en, en, ']')
new_es = json_append(raw_es, {'possum': es}, '}')
assert json.loads(new_en) == a + [en]
assert json.loads(new_es) == {**b, 'possum': es}

marker = 'const entryIllustrations = {'
if app.count(marker) != 1:
    raise SystemExit('Illustration table changed; inspect manually.')
art = """
 "possum": ['folk', "Possum stands in the woodland with his wooden right arm and amber eyes.", "Possum está en el bosque, con su brazo derecho de madera y sus ojos ámbar.", "possum-portrait-v1", {width:1024, height:1536}],
"""
app = app.replace(marker, marker + art, 1)
app = bump(app, r"(entries\.json\?v=)(\d+)")
pack = bump(pack, r"(const version=')(\d+)")
index = bump(index, r"(app\.js\?v=)(\d+)")
index = bump(index, r"(pack2\.js\?v=)(\d+)")
for n, data in images.items():
    p = ROOT / n
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)
for name, val in [('entries.json',new_en),('entries_es.json',new_es),('app.js',app),('index.html',index),('pack2.js',pack)]:
    (ROOT / name).write_text(val, encoding='utf-8')
for command in [['node','tools/world-data/build.mjs'], ['node','tools/share-pages.mjs']]:
    subprocess.run(command,cwd=ROOT,check=True)
for name in ['data','search','relations','world-data','trade','houses','bestiary','places','economy','tables','ledger']:
    subprocess.run(['node',f'tests/{name}-check.mjs'],cwd=ROOT,check=True)
print('Possum staged. Review desktop/mobile, EN/ES and share preview, then commit and publish.')
