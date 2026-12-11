import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = mkdtempSync(join(tmpdir(), 'kalvatar-migration-'));
const tool = fileURLToPath(new URL('../tools/campaign-migration.mjs', import.meta.url));
const migrations = new URL('../server/migrations/', import.meta.url);
const names = readdirSync(migrations).filter(name => name.endsWith('.sql')).sort();
const statements = name => readFileSync(new URL(name, migrations), 'utf8');
const source = join(root, 'source.sqlite');
const target = join(root, 'target.sqlite');
const sql = join(root, 'restore.sql');
const targetExport = join(root, 'restored.sql');
const sourceUploads = join(root, 'source-uploads');
const targetUploads = join(root, 'target-uploads');
const now = '2026-12-01T00:00:00.000Z';
const owner = 'fixture-dm';
const player = 'fixture-player';
const campaign = 'fixture-campaign';
const privateText = "Fixture only: l'été\nKeep the DM's journal.";
const publicAdventure = JSON.stringify({
  format: 'kalvatar-adventure', version: 1, title: 'Fixture adventure', session: 1,
  premise: 'Public premise', recap: 'Public recap', sessions: [], npcs: [], clues: [],
});
const preparedAdventure = JSON.stringify({...JSON.parse(publicAdventure), title: 'Unpublished draft'});
const sqlDate = "'" + now + "'";

function run(expected, ...args) {
  const command = spawnSync(process.execPath, [tool, ...args], { encoding: 'utf8' });
  assert.equal(command.status, expected, command.stderr || command.stdout || command.error);
  return command.stdout + command.stderr;
}

function put(db, table, fields) {
  const keys = Object.keys(fields);
  db.prepare('INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' +
    keys.map(() => '?').join(', ') + ')').run(...Object.values(fields));
}

function mirror(directory, key, contents) {
  const path = join(directory, key);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function sourceFixture() {
  const db = new DatabaseSync(source);
  try {
    for (const name of names.filter(name => name < '0008')) db.exec(statements(name));
    for (const [id, name] of [[owner, 'Fixture DM'], [player, 'Fixture player']]) {
      put(db, 'users', {id, name, email: id + '@example.test', created_at: now, updated_at: now});
    }
    put(db, 'campaigns', {id: campaign, name: 'Fixture expedition', owner_id: owner, created_at: now, updated_at: now});
    put(db, 'campaign_dm', {slot: 1, user_id: owner, assigned_at: now});
    put(db, 'members', {campaign_id: campaign, user_id: player, role: 'player', joined_at: now});
    put(db, 'campaign_presence', {campaign_id: campaign, user_id: player, seen_at: 42});
    put(db, 'topics', {
      id: 'fixture-notes', campaign_id: campaign, author_id: owner, kind: 'note', visibility: 'dm',
      title: 'Fixture DM notes', body: privateText, created_at: now, updated_at: now,
    });
    put(db, 'revisions', {
      id: 'fixture-revision', campaign_id: campaign, entity_type: 'topic', entity_id: 'fixture-notes',
      author_id: owner, owner_id: owner, version: 1, visibility: 'dm', snapshot: JSON.stringify({body: privateText}), created_at: now,
    });
    put(db, 'personal_characters', {
      id: 'fixture-sheet', owner_id: player, name: 'Fixture sheet', sheet: '{}', created_at: now, updated_at: now,
    });
    put(db, 'characters', {
      id: 'fixture-character', campaign_id: campaign, owner_id: player, name: 'Fixture sheet', sheet: '{}',
      source_personal_id: 'fixture-sheet', created_at: now, updated_at: now,
    });
    put(db, 'campaign_adventures', {
      campaign_id: campaign, draft: preparedAdventure, published: publicAdventure, published_at: now,
    });
    put(db, 'campaign_sessions', {
      campaign_id: campaign, number: 1, draft: '{"recap":"Fixture draft"}',
      published: '{"title":"Fixture recap","recap":"Read this","date":"","published_at":"2026-12-01T00:00:00.000Z"}',
    });
    const files = [
      { table: 'files', row: {campaign_id: campaign, parent_type: 'topic', parent_id: 'fixture-notes'},
        id: 'fixture-upload', user: owner, key: campaign + '/fixture-upload', contents: '%PDF-fixture', type: 'application/pdf' },
      { table: 'personal_character_files', row: {character_id: 'fixture-sheet'},
        id: 'fixture-portrait', user: player, key: 'personal/' + player + '/fixture-portrait', contents: 'fixture-image', type: 'image/png' },
    ];
    for (const file of files) {
      mirror(sourceUploads, file.key, file.contents);
      put(db, file.table, {
        ...file.row, id: file.id, owner_id: file.user, object_key: file.key, name: file.id,
        content_type: file.type, size: Buffer.byteLength(file.contents), created_at: now,
      });
    }
  } finally {
    db.close();
  }
}

try {
  sourceFixture();
  mkdirSync(targetUploads);
  const absent = run(1, 'prepare', source, targetUploads, sql);
  assert.match(absent, /2 missing or unreadable/);

  assert.match(run(0, 'prepare', source, sourceUploads, sql), /17 tables and checked 2 source attachments/);
  assert.equal(statSync(sql).mode & 0o777, 0o600);
  assert.match(run(1, 'prepare', source, sourceUploads, sql), /unused output path/);
  cpSync(sourceUploads, targetUploads, { recursive: true });

  const migrationLedger = 'CREATE TABLE d1_migrations (id integer PRIMARY KEY, name text UNIQUE, applied_at text);\n' +
    names.map(name => 'INSERT INTO d1_migrations (name, applied_at) VALUES (\'' + name + '\', ' + sqlDate + ');').join('\n');
  const content = readFileSync(sql, 'utf8');
  const full = names.map(statements).join('\n') + '\n' + migrationLedger + '\n' + content;
  const db = new DatabaseSync(target);
  try {
    db.exec(full);
    assert.equal(db.prepare('SELECT count(*) AS count FROM campaign_presence').get().count, 0);
    assert.equal(db.prepare('SELECT body FROM topics').get().body, privateText);
    assert.ok(db.prepare('SELECT recipient_email FROM invitations').columns().length);
    writeFileSync(targetExport, full);

    assert.match(run(0, 'verify', source, sourceUploads, target, targetUploads), new RegExp('17 tables, ' + names.length + ' migrations, and 2 attachments'));
    assert.match(run(0, 'verify', source, sourceUploads, targetExport, targetUploads), /2 attachments/);

    mirror(targetUploads, campaign + '/fixture-upload', '%PDF-altered');
    assert.match(run(1, 'verify', source, sourceUploads, target, targetUploads), /different bytes/);
    mirror(targetUploads, campaign + '/fixture-upload', '%PDF-fixture');

    db.prepare("UPDATE topics SET visibility='shared' WHERE id='fixture-notes'").run();
    const changed = run(1, 'verify', source, sourceUploads, target, targetUploads);
    assert.match(changed, /contents differ in topics/);
    assert.ok(!changed.includes(privateText));

    db.exec("UPDATE topics SET visibility='dm'; DELETE FROM d1_migrations WHERE id=(SELECT max(id) FROM d1_migrations);");
    assert.match(run(1, 'verify', source, sourceUploads, target, targetUploads), /migration history differs/);
  } finally {
    db.close();
  }
  console.log('The legacy campaign restored with identical private records and attachments. Content, permission, and migration mismatches were detected.');
} finally {
  rmSync(root, { recursive: true, force: true });
}
