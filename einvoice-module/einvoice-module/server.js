'use strict';
// E-Invoice API. Node.js 22.13+ ብቻ ያስፈልጋል (npm install የለም)።
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { FIELDS, clean, check } = require('./public/validate.js');

function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  if (db.prepare('SELECT COUNT(*) n FROM einvoice_establishments').get().n === 0) {
    const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
    for (const r of seed) insert(db, clean(r), 'seed');
  }
  return db;
}
function insert(db, r, user) {
  const cols = [...FIELDS, 'updated_by'];
  return db.prepare(`INSERT INTO einvoice_establishments (${cols}) VALUES (${cols.map(() => '?')})`)
    .run(...FIELDS.map(f => r[f]), user).lastInsertRowid;
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    const fail = (status, error) => reject(Object.assign(new Error(error), { status }));
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return fail(415, 'JSON ያስፈልጋል');
    let size = 0; const parts = [];
    req.on('data', c => { size += c.length; if (size > 65536) fail(413, 'መረጃው በጣም ትልቅ ነው'); else parts.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8'))); } catch { fail(400, 'JSON ትክክል አይደለም'); } });
    req.on('error', reject);
  });
}

/**
 * authorize(req) የተጠቃሚውን ስም ይመልሳል፤ ፈቃድ ከሌለው null።
 * ከሲስተማችሁ Login ጋር የሚገናኘው እዚህ ነው።
 */
function createHandler({ db, authorize }) {
  if (typeof authorize !== 'function') throw new Error('authorize(req) ያስፈልጋል');
  const T = 'einvoice_establishments';
  const all = () => db.prepare(`SELECT * FROM ${T} ORDER BY id`).all();
  const one = id => db.prepare(`SELECT * FROM ${T} WHERE id = ?`).get(id);

  return async function handler(req, res) {
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    try {
      const user = await authorize(req);
      if (!user) return send(401, { error: 'እባክዎ መጀመሪያ ይግቡ (Login)' });
      const url = new URL(req.url, 'http://x');
      const m = url.pathname.match(/^\/api\/einvoice\/establishments(?:\/(\d+)(\/restore)?)?\/?$/);
      if (!m) return send(404, { error: 'አልተገኘም' });
      const id = m[1] && Number(m[1]);

      if (!id && req.method === 'GET') return send(200, all());
      if (!id && req.method === 'POST') {
        const r = clean(await readJson(req));
        const fields = check(r, all());
        if (Object.keys(fields).length) return send(422, { error: 'ያልተስተካከለ መረጃ አለ', fields });
        return send(201, one(insert(db, r, user)));
      }
      if (!id) return send(405, { error: 'ያልተፈቀደ ጥያቄ' });

      const row = one(id);
      if (!row) return send(404, { error: 'ቅርንጫፉ አልተገኘም' });
      if (!m[2] && req.method === 'GET') return send(200, row);
      if (!m[2] && req.method === 'PUT') {
        const r = clean(await readJson(req));
        if (one(id).deleted_at) return send(409, { error: 'የተሰረዘ ቅርንጫፍ ነው፤ መጀመሪያ ይመልሱት' });
        const fields = check(r, all().filter(o => o.id !== id));
        if (Object.keys(fields).length) return send(422, { error: 'ያልተስተካከለ መረጃ አለ', fields });
        db.prepare(`UPDATE ${T} SET ${FIELDS.map(f => f + ' = ?')}, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
          .run(...FIELDS.map(f => r[f]), user, id);
        return send(200, one(id));
      }
      if (!m[2] && req.method === 'DELETE') { // መዝገቡ አይጠፋም፤ ይደበቃል
        db.prepare(`UPDATE ${T} SET deleted_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ? AND deleted_at IS NULL`).run(user, id);
        return send(200, one(id));
      }
      if (m[2] && req.method === 'POST') {
        const fields = check(clean(row), all().filter(o => o.id !== id));
        if (fields.source_no) return send(409, { error: fields.source_no });
        db.prepare(`UPDATE ${T} SET deleted_at = NULL, updated_by = ? WHERE id = ?`).run(user, id);
        return send(200, one(id));
      }
      return send(405, { error: 'ያልተፈቀደ ጥያቄ' });
    } catch (err) {
      if (err.status) return send(err.status, { error: err.message });
      console.error(err);
      return send(500, { error: 'የሰርቨር ስህተት ተፈጥሯል' });
    }
  };
}
module.exports = { createHandler, openDb };

// ለሙከራ: node server.js  →  http://localhost:4100
// Login ስለሌለው ከዚህ ኮምፒውተር ውጭ አይከፈትም (127.0.0.1)።
if (require.main === module) {
  const api = createHandler({ db: openDb(process.env.EINVOICE_DB || path.join(__dirname, 'einvoice.db')), authorize: () => 'local-test' });
  const files = { '/': ['index.html', 'text/html'], '/einvoice.js': ['einvoice.js', 'text/javascript'],
    '/validate.js': ['validate.js', 'text/javascript'], '/einvoice.css': ['einvoice.css', 'text/css'] };
  const port = Number(process.env.PORT) || 4100;
  http.createServer((req, res) => {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) { res.writeHead(403); return res.end(); }
    if (req.url.startsWith('/api/')) return api(req, res);
    const f = files[req.url.split('?')[0]];
    if (!f) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': f[1] + '; charset=utf-8' });
    fs.createReadStream(path.join(__dirname, 'public', f[0])).pipe(res);
  }).listen(port, '127.0.0.1', () => console.log(`E-Invoice: http://localhost:${port}`));
}
