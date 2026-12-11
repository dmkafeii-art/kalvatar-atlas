// Prepare a private D1 data import, or compare the source with the restored deployment.
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { constants, DatabaseSync } from 'node:sqlite';
import { isDeepStrictEqual } from 'node:util';

const legacyTables = [
  'users', 'campaigns', 'members', 'topics', 'replies', 'personal_characters', 'characters',
  'revisions', 'personal_character_revisions', 'files', 'personal_character_files',
  'invitations', 'invitation_claims', 'campaign_music', 'campaign_adventures',
  'campaign_dm', 'campaign_sessions',
];
const laterTables = ['atlas_google_links', 'campaign_standing', 'campaign_keys'];
const transientTables = ['campaign_presence', 'atlas_oauth_attempts', 'atlas_sessions'];
const bookkeeping = new Set(['_cf_KV', '__drizzle_migrations', 'd1_migrations']);
const migrations = new URL('../server/migrations/', import.meta.url);
const migrationNames = readdirSync(migrations).filter(name => name.endsWith('.sql')).sort();
const quoted = name => '"' + name.replaceAll('"', '""') + '"';

class MigrationError extends Error {}
const fail = message => { throw new MigrationError(message); };

function snapshot(path, label) {
  let db;
  try {
    if (!path.toLowerCase().endsWith('.sql')) return new DatabaseSync(path, { readOnly: true });
    db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
    db.setAuthorizer(action => [constants.SQLITE_ATTACH, constants.SQLITE_DETACH].includes(action)
      ? constants.SQLITE_DENY : constants.SQLITE_OK);
    db.exec(readFileSync(path, 'utf8'));
    db.exec('PRAGMA query_only=ON');
    return db;
  } catch {
    db?.close();
    fail('Could not open the ' + label + ' SQLite snapshot or full D1 SQL export.');
  }
}

function tableNames(db) {
  return new Set(db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all()
    .map(row => row.name).filter(name => !name.startsWith('sqlite_') && !bookkeeping.has(name)));
}

function checkIntegrity(db, label) {
  if (db.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok') fail(label + ' SQLite integrity check failed.');
  if (db.prepare('PRAGMA foreign_key_check').get()) fail(label + ' contains broken foreign keys.');
}

function checkedTables(db) {
  const present = tableNames(db);
  const allowed = new Set([...legacyTables, ...laterTables, ...transientTables]);
  if ([...present].some(name => !allowed.has(name))) fail('Source contains application tables outside the current migration map.');
  for (const name of legacyTables) {
    if (!present.has(name)) fail('Source is missing the ' + name + ' table.');
  }
  return [...legacyTables, ...laterTables.filter(name => present.has(name))];
}

function readColumns(db, table) {
  return db.prepare('PRAGMA table_info(' + quoted(table) + ')').all();
}

function orderedRows(db, table, columns) {
  const fields = columns.map(column => quoted(column.name)).join(', ');
  const keys = columns.filter(column => column.pk).sort((a, b) => a.pk - b.pk);
  if (!keys.length) fail('Primary key missing on ' + table + '.');
  const order = keys.map(column => quoted(column.name)).join(', ');
  const stmt = db.prepare('SELECT ' + fields + ' FROM ' + quoted(table) + ' ORDER BY ' + order);
  stmt.setReadBigInts(true);
  return stmt.iterate();
}

function sqlValue(value) {
  if (value === null) return 'NULL';
  if (typeof value === 'bigint' || Number.isFinite(value)) return String(value);
  if (typeof value === 'string' && !value.includes('\0')) return "'" + value.replaceAll("'", "''") + "'";
  if (typeof value === 'string') return "CAST(X'" + Buffer.from(value).toString('hex') + "' AS TEXT)";
  if (value instanceof Uint8Array) return "X'" + Buffer.from(value).toString('hex') + "'";
  fail('Source contains a value D1 cannot import.');
}

function dataSql(db, tables) {
  const statements = [];
  for (const table of tables) {
    const columns = readColumns(db, table);
    const fields = columns.map(column => quoted(column.name)).join(', ');
    const prefix = 'INSERT INTO ' + quoted(table) + ' (' + fields + ') VALUES (';
    for (const row of orderedRows(db, table, columns)) {
      statements.push(prefix + columns.map(column => sqlValue(row[column.name])).join(', ') + ');');
    }
  }
  return statements.join('\n') + '\n';
}

async function attachmentHashes(db, directory, label) {
  let root;
  try {
    root = await realpath(directory);
    if (!(await stat(root)).isDirectory()) throw new Error();
  } catch {
    fail('Could not open the ' + label + ' attachment directory.');
  }

  const files = db.prepare('SELECT object_key, size FROM files UNION ALL SELECT object_key, size FROM personal_character_files');
  const hashes = new Map();
  let unreadable = 0;
  let wrongSize = 0;
  for (const { object_key: key, size } of files.iterate()) {
    try {
      const parts = key.split('/');
      if (parts.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) throw new Error();
      const path = await realpath(join(root, ...parts));
      const location = relative(root, path);
      if (location === '..' || location.startsWith('..' + sep) || isAbsolute(location)) throw new Error();
      const info = await stat(path);
      if (!info.isFile()) throw new Error();
      if (info.size !== size) {
        wrongSize++;
        continue;
      }
      if (hashes.has(key)) continue;
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(path)) hash.update(chunk);
      hashes.set(key, hash.digest('hex'));
    } catch {
      unreadable++;
    }
  }
  if (unreadable || wrongSize) {
    fail(label + ' attachments failed validation (' + unreadable + ' missing or unreadable, ' + wrongSize + ' wrong size).');
  }
  return hashes;
}

function verifyDatabase(source, target, tables) {
  checkIntegrity(target, 'Restored database');
  if (!target.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='d1_migrations'").get()) {
    fail('The restored database is missing its Wrangler migration history.');
  }
  const targetMigrations = target.prepare('SELECT name FROM d1_migrations ORDER BY name').all().map(row => row.name);
  if (!isDeepStrictEqual(targetMigrations, migrationNames)) fail('The target D1 migration history differs from this checkout.');
  const differences = [];
  for (const table of tables) {
    const columns = readColumns(source, table);
    const targetColumns = readColumns(target, table);
    if (columns.some(column => !targetColumns.some(other => other.name === column.name && other.pk === column.pk))) {
      differences.push(table);
      continue;
    }
    const left = orderedRows(source, table, columns);
    const right = orderedRows(target, table, columns);
    try {
      for (;;) {
        const a = left.next();
        const b = right.next();
        if (a.done !== b.done || !isDeepStrictEqual(a.value, b.value)) {
          differences.push(table);
          break;
        }
        if (a.done) break;
      }
    } finally {
      left.return();
      right.return();
    }
  }
  for (const table of [...laterTables.filter(name => !tables.includes(name)), ...transientTables]) {
    if (target.prepare('SELECT 1 FROM ' + quoted(table) + ' LIMIT 1').get()) differences.push(table);
  }
  if (differences.length) fail('Database contents differ in ' + differences.join(', ') + '.');
}

const [mode, sourcePath, sourceUploads, outputOrTarget, targetUploads, ...extra] = process.argv.slice(2);
if (!sourcePath || !sourceUploads || !outputOrTarget || extra.length
    || mode === 'prepare' && targetUploads || mode === 'verify' && !targetUploads
    || !['prepare', 'verify'].includes(mode)) {
  console.error('Usage: node tools/campaign-migration.mjs prepare SOURCE SOURCE_UPLOADS OUTPUT.sql');
  console.error('   or: node tools/campaign-migration.mjs verify SOURCE SOURCE_UPLOADS TARGET TARGET_UPLOADS');
  process.exit(1);
}

let source, target;
try {
  source = snapshot(sourcePath, 'source');
  checkIntegrity(source, 'Source database');
  const tables = checkedTables(source);
  const files = await attachmentHashes(source, sourceUploads, 'Source');
  if (mode === 'prepare') {
    const sql = dataSql(source, tables);
    try { writeFileSync(outputOrTarget, sql, { flag: 'wx', mode: 0o600 }); }
    catch { fail('Could not write a new private import file. Choose an unused output path.'); }
    console.log('Prepared an import for ' + tables.length + ' tables and checked ' + files.size + ' source attachments.');
  } else {
    target = snapshot(outputOrTarget, 'restored');
    verifyDatabase(source, target, tables);
    const restored = await attachmentHashes(target, targetUploads, 'Restored');
    if (!isDeepStrictEqual(files, restored)) fail('One or more restored attachments have different bytes.');
    console.log('Verified ' + tables.length + ' tables, ' + migrationNames.length + ' migrations, and ' + files.size + ' attachments.');
  }
} catch (error) {
  console.error(error instanceof MigrationError ? error.message : 'Could not complete the private campaign migration check.');
  process.exitCode = 1;
} finally {
  source?.close();
  target?.close();
}
