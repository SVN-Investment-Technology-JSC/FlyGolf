// Generate DB docs from the real schema: create a temp DB, run migrations, read the Postgres catalog, then write
//   docs/db/schema.md  (data dictionary: columns, constraints, indexes)
//   docs/db/erd.md     (relationship and state diagrams, in Mermaid)
// Column notes come from trailing `-- ...` comments in migrations/*.sql.
// Usage: DATABASE_URL=postgresql://... node scripts/gen-db-docs.mjs [output-dir]
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';
import { runMigrations } from './migrate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(process.argv[2] ?? path.join(here, '..', '..', '..', 'docs', 'db'));
const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

// ---------------------------------------------------------------- Manual descriptions
const GROUPS = [
  ['Danh tính và đăng nhập', ['users', 'consents', 'golfer_profiles', 'otp_challenges', 'sessions']],
  ['Sân', ['areas', 'courses', 'course_photos', 'course_time_windows', 'course_notices', 'audience_configs']],
  ['Đối tác', ['partner_claims', 'course_permissions']],
  ['Flight', ['flights', 'flight_members', 'course_requests', 'flight_purposes', 'idempotency_keys']],
  ['Kiểm duyệt, thông báo, hệ thống', ['reports', 'blocks', 'notifications', 'push_devices', 'deletion_requests', 'system_settings', 'events', 'audit_logs']],
];

const DESC = {
  users: 'Mọi tài khoản (golfer, đối tác, admin). Đăng nhập bằng số điện thoại.',
  consents: 'Lịch sử đồng ý điều khoản và chia sẻ số điện thoại (BR-10). Mỗi lần đổi là một dòng mới.',
  golfer_profiles: 'Hồ sơ golfer: handicap tự khai, nhóm trình độ.',
  otp_challenges: 'Mã OTP đã gửi (chỉ lưu băm), để giới hạn số lần thử và gửi.',
  sessions: 'Phiên đăng nhập web và mobile. Refresh token và mã CSRF chỉ lưu băm; vai trò không nằm trong token nên đổi vai trò không đụng tới phiên.',
  areas: 'Khu vực của sân, dữ liệu cấu hình (GET /areas).',
  courses: 'Danh bạ sân. `status` là công bố, `operating_status` là tình trạng hoạt động (hai trục riêng).',
  course_photos: 'Ảnh sân; ảnh có `sort_order` nhỏ nhất là ảnh bìa.',
  course_time_windows: 'Giờ hoạt động (`opening`) và khung giờ sân nhận yêu cầu (`intake`), lặp theo thứ trong tuần.',
  course_notices: 'Thông báo bảo trì của sân; `ends_at` trống nghĩa là chưa biết khi nào xong.',
  audience_configs: 'Cấu hình theo đối tượng (số người, giá tham khảo, điều kiện, hạn huỷ). `course_id` trống là mặc định nền tảng.',
  partner_claims: 'Yêu cầu nhận quyền quản lý một sân; admin xác minh bằng gọi số chính thức của sân.',
  course_permissions: 'Quyền quản lý sân của đối tác; thu hồi bằng `revoked_at`. Sân có quyền hiệu lực là `partnerVerified`.',
  flights: 'Flight: nhóm chơi do Host tạo. Vòng đời `draft → recruiting → ready → confirmed → completed`, hoặc `cancelled`. Số chỗ đã chiếm = thành viên `accepted` + `companions_count`. Flight `confirmed` không nhận thêm người; tụt dưới tối thiểu thì bật `below_min_flag` và Host chọn mở tuyển lại hoặc huỷ.',
  flight_members: 'Thành viên và đơn xin vào. Mỗi lần xin là một dòng riêng; chỉ một đơn hoạt động cho mỗi (Flight, người).',
  course_requests: 'Yêu cầu sân (Request-to-book) Host gửi cho sân. Mỗi Flight chỉ một yêu cầu hoạt động.',
  flight_purposes: 'Danh mục mục đích chơi, dữ liệu cấu hình (GET /flight-purposes).',
  idempotency_keys: 'Khoá chống tạo trùng cho POST /flights, gắn theo người gọi, giữ 24 giờ.',
  reports: 'Báo cáo vi phạm người dùng hoặc Flight.',
  blocks: 'Chặn người dùng, có hiệu lực hai chiều khi hiển thị (BR-14).',
  notifications: 'Thông báo gửi cho người dùng; `dedupe_key` chống gửi trùng khi việc nền chạy lại.',
  push_devices: 'Token thiết bị FCM (iOS/Android) để gửi thông báo đẩy; thu hồi bằng `revoked_at` khi đăng xuất hoặc token hết hạn.',
  deletion_requests: 'Yêu cầu xoá tài khoản, hạn xử lý đúng 7 ngày (NFR-02).',
  system_settings: 'Cấu hình hệ thống dạng khoá/giá trị (GET /settings/flight-rules).',
  events: 'Hộp thư sự kiện (outbox) cho việc nền và thông báo.',
  audit_logs: 'Nhật ký chỉ ghi thêm, không sửa không xoá (FR-52).',
};

const STATES = {
  'Flight (`flights.status`)': `stateDiagram-v2
  [*] --> recruiting: Host tạo Flight
  recruiting --> ready: đủ minPlayers
  ready --> recruiting: có người rút, dưới minPlayers
  ready --> confirmed: sân xác nhận
  confirmed --> ready: sân thu hồi, còn đủ người
  confirmed --> recruiting: sân thu hồi và không đủ người, hoặc Host mở tuyển lại (nhả giờ giữ ở sân)
  confirmed --> confirmed: có người rút dưới minPlayers, bật cờ below_min_flag, Host quyết định
  confirmed --> completed: Host ghi nhận có mặt
  ready --> completed: Host ghi nhận có mặt
  recruiting --> cancelled: Host huỷ
  ready --> cancelled: Host huỷ
  confirmed --> cancelled: Host huỷ
  completed --> [*]
  cancelled --> [*]`,
  'Thành viên (`flight_members.status`)': `stateDiagram-v2
  [*] --> requested: xin vào
  requested --> accepted: Host duyệt
  requested --> declined: Host từ chối, đóng tuyển hoặc Flight đã xác nhận
  requested --> withdrawn: người xin tự huỷ
  accepted --> withdrawn: rút khỏi Flight
  accepted --> attended: có mặt
  accepted --> no_show: vắng mặt
  [*] --> accepted: Host (thành viên đầu tiên)`,
  'Yêu cầu sân (`course_requests.status`)': `stateDiagram-v2
  [*] --> pending: Host gửi yêu cầu
  pending --> confirmed: sân hoặc admin xác nhận
  pending --> rejected: sân từ chối
  pending --> change_requested: sân đề xuất giờ khác
  change_requested --> confirmed: Host nhận giờ đề xuất
  change_requested --> cancelled: Host từ chối giờ đề xuất
  pending --> cancelled: Host huỷ, đổi giờ hoặc đổi sân
  confirmed --> cancelled: sân thu hồi hoặc Host đổi giờ
  rejected --> [*]
  cancelled --> [*]`,
  'Xác minh đối tác (`partner_claims.status`)': `stateDiagram-v2
  [*] --> pending: đối tác gửi yêu cầu nhận quyền
  pending --> verified: admin xác minh, cấp quyền sân
  pending --> rejected: admin từ chối kèm lý do
  verified --> [*]
  rejected --> [*]`,
};

const LATER_NOTES = {
  'users.roles': 'golfer | partner | admin_manager | admin_operator; nhiều giá trị, Quản trị và Vận hành loại trừ nhau (0002)',
  'sessions.revoked_at': 'đăng xuất, tài khoản bị khóa hoặc bị thu hồi',
  'sessions.channel': 'web | mobile (0002)',
  'sessions.refresh_token_hash': 'băm refresh token hiện hành, xoay mỗi lần làm mới (0002)',
  'sessions.csrf_token_hash': 'băm mã CSRF, chỉ phiên web (0002)',
  'sessions.rotated_at': 'lần xoay refresh token gần nhất (0002)',
  'sessions.last_used_at': 'lần làm mới gần nhất (0002)',
};

// ---------------------------------------------------------------- Read column comments from SQL
async function parseComments() {
  const dir = path.join(here, '..', 'migrations');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  const notes = {}; // table -> column -> note
  for (const f of files) {
    const lines = (await readFile(path.join(dir, f), 'utf8')).split(/\r?\n/);
    let table = null;
    for (const line of lines) {
      const open = line.match(/^CREATE TABLE (\w+) \(/);
      if (open) { table = open[1]; notes[table] ??= {}; continue; }
      if (table && /^\)/.test(line)) { table = null; continue; }
      if (!table) continue;
      const m = line.match(/^\s{2}(\w+)\s+[^-]*?--\s*(.+)$/);
      if (m && !['CONSTRAINT', 'PRIMARY', 'UNIQUE', 'CHECK'].includes(m[1])) notes[table][m[1]] = m[2].trim();
    }
  }
  // Columns added in later migrations (ALTER TABLE) and outdated notes from 0001: declared here.
  for (const [k, v] of Object.entries(LATER_NOTES)) {
    const [t, c] = k.split('.');
    notes[t] ??= {};
    notes[t][c] = v;
  }
  return notes;
}

const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function findBrowser() {
  const c = [process.env.MERMAID_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return c.find((p) => p && existsSync(p));
}

function renderSvg(input, output, cfg) {
  try {
    execFileSync('npx', ['-y', '@mermaid-js/mermaid-cli@11', '-p', `"${cfg}"`, '-b', 'white', '-i', `"${input}"`, '-o', `"${output}"`],
      { stdio: 'pipe', shell: true, env: { ...process.env, PUPPETEER_SKIP_DOWNLOAD: '1' } });
  } catch (err) {
    // mmdc may report a process cleanup error even after writing the file; treat it as an error only when there is no SVG.
    if (!existsSync(output)) throw new Error(`Không vẽ được ${input}: ${err.stderr?.toString() ?? err.message}`);
  }
}

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const code = (s) => '`' + esc(s) + '`';

// ---------------------------------------------------------------- Run
const dbName = `flygolf_doc_${randomBytes(4).toString('hex')}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
const admin = new pg.Client({ connectionString: base });
await admin.connect();
await admin.query(`CREATE DATABASE ${dbName}`);
let md;
try {
  await runMigrations(url.toString(), () => {});
  const db = new pg.Client({ connectionString: url.toString() });
  await db.connect();
  const notes = await parseComments();

  const cols = (await db.query(`
    SELECT c.relname AS tbl, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type,
           a.attnotnull AS notnull, pg_get_expr(d.adbin, d.adrelid) AS def, a.attnum
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid AND c.relkind = 'r'
    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
    LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
    WHERE a.attnum > 0 AND NOT a.attisdropped
    ORDER BY c.relname, a.attnum`)).rows;

  const cons = (await db.query(`
    SELECT c.relname AS tbl, k.conname AS name, k.contype AS kind, pg_get_constraintdef(k.oid) AS def,
           k.conkey, k.confrelid::regclass::text AS ref, k.confkey,
           (SELECT array_agg(a.attname::text ORDER BY u.ord) FROM unnest(k.conkey) WITH ORDINALITY u(att, ord)
              JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = u.att) AS colnames,
           (SELECT array_agg(a.attname::text ORDER BY u.ord) FROM unnest(k.confkey) WITH ORDINALITY u(att, ord)
              JOIN pg_attribute a ON a.attrelid = k.confrelid AND a.attnum = u.att) AS refcols
    FROM pg_constraint k
    JOIN pg_class c ON c.oid = k.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
    ORDER BY c.relname, k.contype, k.conname`)).rows;

  const idx = (await db.query(`
    SELECT i.tablename AS tbl, i.indexname AS name, i.indexdef AS def
    FROM pg_indexes i
    WHERE i.schemaname = 'public'
      AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conname = i.indexname)
    ORDER BY i.tablename, i.indexname`)).rows;

  const trg = (await db.query(`
    SELECT c.relname AS tbl, t.tgname AS name, pg_get_triggerdef(t.oid) AS def
    FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
    WHERE NOT t.tgisinternal ORDER BY c.relname, t.tgname`)).rows;

  const seeds = {
    audience_configs: (await db.query(`SELECT audience, min_players, max_players, source FROM audience_configs WHERE course_id IS NULL ORDER BY audience`)).rows,
    flight_purposes: (await db.query(`SELECT code, label FROM flight_purposes ORDER BY sort_order`)).rows,
    system_settings: (await db.query(`SELECT key, value FROM system_settings ORDER BY key`)).rows,
  };
  await db.end();

  const by = (rows) => rows.reduce((m, r) => ((m[r.tbl] ??= []).push(r), m), {});
  const colsBy = by(cols), consBy = by(cons), idxBy = by(idx), trgBy = by(trg);
  const known = new Set(GROUPS.flatMap(([, t]) => t));
  const missing = Object.keys(colsBy).filter((t) => !known.has(t) && t !== 'schema_migrations');
  if (missing.length) throw new Error(`Bảng chưa có trong nhóm tài liệu (sửa GROUPS/DESC): ${missing.join(', ')}`);
  const tables = GROUPS.flatMap(([, t]) => t);
  const tableCount = tables.length;

  // ---- schema.md
  const fkByCol = {}; // tbl.col -> "ref(col)"
  for (const k of cons.filter((c) => c.kind === 'f')) {
    k.colnames.forEach((cn, i) => { fkByCol[`${k.tbl}.${cn}`] = `${k.ref}.${k.refcols[i]}`; });
  }
  const pkCols = new Set(cons.filter((c) => c.kind === 'p').flatMap((k) => k.colnames.map((cn) => `${k.tbl}.${cn}`)));

  let s = `# Từ điển dữ liệu FlyGolf

> Tệp sinh tự động từ \`apps/api/migrations/*.sql\` bằng \`pnpm --dir apps/api db:docs\`. Không sửa tay: sửa migration rồi sinh lại.
> Sơ đồ quan hệ và sơ đồ trạng thái: [erd.md](erd.md). Nguồn nghiệp vụ: [hợp đồng API](../api/openapi.yaml), [đối chiếu API và schema](../api/schema-mapping.md).

Hệ quản trị: PostgreSQL 17. ${tableCount} bảng, chia ${GROUPS.length} nhóm. Phần lớn trạng thái lưu dạng \`text\` và **không** có CHECK danh sách giá trị (Dataflow D13): bảng chuyển trạng thái hợp lệ nằm trong code. CHECK chỉ dùng cho các bất biến nghiệp vụ.

## Quy ước

- Khoá chính \`uuid\` (\`gen_random_uuid()\`).
- Thời điểm là \`timestamptz\`, lưu UTC; API trả theo \`Asia/Ho_Chi_Minh\`.
- Tiền là số nguyên VNĐ, tên cột kết thúc bằng \`_vnd\`; chỉ là giá tham khảo (BR-09, BR-11).
- \`updated_at\` do trigger \`set_updated_at\` tự cập nhật. \`flights.row_version\` tăng mỗi lần sửa (khoá lạc quan).
- Thu hồi quyền hoặc huỷ bằng cột thời điểm (\`revoked_at\`, \`cancelled_at\`), không xoá dòng.

## Mục lục

${GROUPS.map(([g, t]) => `- **${g}**: ${t.map((x) => `[${x}](#${x})`).join(', ')}`).join('\n')}
`;

  for (const [group, list] of GROUPS) {
    s += `\n---\n\n## ${group}\n`;
    for (const t of list) {
      s += `\n### ${t}\n\n${DESC[t] ?? ''}\n\n| Cột | Kiểu | Null | Mặc định | Ghi chú |\n|---|---|---|---|---|\n`;
      for (const c of colsBy[t]) {
        const tags = [];
        if (pkCols.has(`${t}.${c.col}`)) tags.push('PK');
        const fk = fkByCol[`${t}.${c.col}`];
        if (fk) tags.push(`FK → ${fk}`);
        const note = [tags.join(', '), notes[t]?.[c.col]].filter(Boolean).join('. ');
        s += `| ${code(c.col)} | ${code(c.type)} | ${c.notnull ? 'không' : 'có'} | ${c.def ? code(c.def) : ''} | ${esc(note)} |\n`;
      }
      const rules = (consBy[t] ?? []).filter((k) => ['u', 'c', 'x'].includes(k.kind));
      if (rules.length) {
        s += `\n**Ràng buộc**\n\n`;
        for (const k of rules) s += `- ${code(k.name)}: ${code(k.def)}\n`;
      }
      const ix = idxBy[t] ?? [];
      if (ix.length) {
        s += `\n**Chỉ mục**\n\n`;
        for (const i of ix) s += `- ${code(i.name)}: ${code(i.def.replace(/^CREATE (UNIQUE )?INDEX \S+ ON (public\.)?\S+ /, (m, u) => (u ? 'UNIQUE ' : '')))}\n`;
      }
      const tg = (trgBy[t] ?? []).filter((x) => !/RI_ConstraintTrigger/.test(x.def));
      if (tg.length) {
        s += `\n**Trigger**: ${tg.map((x) => code(x.name)).join(', ')}\n`;
      }
      if (seeds[t]) {
        s += `\n**Dữ liệu khởi tạo**\n\n${'```'}json\n${JSON.stringify(seeds[t], null, 2)}\n${'```'}\n`;
      }
    }
  }

  // ---- erd.md
  const mmType = (t) => t.replace(/\(.*\)/, '').replace(/\[\]/, '_arr').replace(/ /g, '_');
  const fks = cons.filter((k) => k.kind === 'f');
  const entity = (t, mode) => {
    const lines = [];
    for (const c of colsBy[t]) {
      const isPk = pkCols.has(`${t}.${c.col}`);
      const isFk = !!fkByCol[`${t}.${c.col}`];
      const key = isPk && isFk ? 'PK, FK' : isPk ? 'PK' : isFk ? 'FK' : '';
      const keep = mode === 'all' || isPk || isFk || /^(status|roles?|audience|kind|type|operating_status|segment|purpose)$/.test(c.col);
      if (keep) lines.push(`    ${mmType(c.type)} ${c.col}${key ? ' ' + key : ''}`);
    }
    return `  ${t} {\n${lines.join('\n')}\n  }`;
  };
  const rel = (k) => {
    const nullable = k.colnames.some((cn) => !colsBy[k.tbl].find((c) => c.col === cn).notnull);
    const unique = (consBy[k.tbl] ?? []).some((u) => ['p', 'u'].includes(u.kind) && u.colnames.length === k.colnames.length && u.colnames.every((cn, i) => cn === k.colnames[i]));
    const right = unique ? 'o|' : 'o{';
    const left = nullable ? '|o' : '||'; // a nullable foreign key column makes the parent side optional
    return `  ${k.ref} ${left}--${right} ${k.tbl} : "${k.colnames.join(', ')}"`;
  };

  let e = `# Sơ đồ DB FlyGolf

> Tệp sinh tự động từ schema bằng \`pnpm --dir apps/api db:docs\`. Không sửa tay. Sơ đồ là ảnh SVG trong \`diagrams/\` nên xem được ở mọi bản xem trước; mã Mermaid nằm trong phần "Mã Mermaid" và file \`.mmd\` cùng thư mục. Vẽ SVG cần Edge hoặc Chrome trên máy (hoặc đặt \`MERMAID_BROWSER\`).
> Chi tiết từng cột và ràng buộc: [schema.md](schema.md).

Cách đọc: \`A ||--o{ B\` là một A có nhiều B (khoá ngoại nằm ở B). \`||--o|\` là tối đa một. Trong sơ đồ chi tiết chỉ hiện khoá và các cột trạng thái; đủ cột xem ở schema.md.

## 1. Toàn cảnh

Chỉ vẽ quan hệ. \`users\` là trung tâm: hầu hết bảng trỏ về đây qua người tạo, người xử lý hoặc chủ sở hữu, nên các đường từ \`users\` được bỏ khỏi sơ đồ này cho dễ đọc (xem các sơ đồ theo nhóm bên dưới).

${'```'}mermaid
erDiagram
${fks.filter((k) => k.ref !== 'users' && k.tbl !== 'schema_migrations').map(rel).join('\n')}
${'```'}
`;
  const scope = {
    'Danh tính và đăng nhập': GROUPS[0][1],
    'Sân': GROUPS[1][1],
    'Đối tác': ['partner_claims', 'course_permissions', 'courses', 'users'],
    'Flight': ['flights', 'flight_members', 'course_requests', 'flight_purposes', 'idempotency_keys', 'users', 'courses'],
  };
  let n = 2;
  for (const [title, list] of Object.entries(scope)) {
    const inSet = new Set(list);
    // include tables the group points to (outside the group) to show all relations
    const rels = fks.filter((k) => inSet.has(k.tbl) && (title === 'Sân' || title === 'Danh tính và đăng nhập' ? true : inSet.has(k.ref)));
    const names = new Set(list);
    rels.forEach((k) => names.add(k.ref));
    const main = new Set(GROUPS.find(([g]) => g === title)?.[1] ?? list);
    e += `\n## ${n++}. ${title}\n\n${'```'}mermaid\nerDiagram\n${[...names].filter((t) => colsBy[t]).map((t) => entity(t, main.has(t) ? 'key' : 'key')).join('\n')}\n${rels.filter((k) => main.has(k.tbl) || main.has(k.ref)).map(rel).join('\n')}\n${'```'}\n`;
  }
  e += `\n## ${n++}. Vòng đời trạng thái\n\nTên trạng thái là giá trị lưu trong DB (khớp \`conventions.md\` mục 11). Bảng chuyển hợp lệ được kiểm trong code, không phải ở DB.\n`;
  for (const [title, d] of Object.entries(STATES)) e += `\n### ${title}\n\n${'```'}mermaid\n${d}\n${'```'}\n`;

  await mkdir(outDir, { recursive: true });
  const diagDir = path.join(outDir, 'diagrams');
  await mkdir(diagDir, { recursive: true });

  // Each mermaid block becomes a .mmd file and (if a browser is available) an SVG image, so it renders in any Markdown preview.
  const fence = '```';
  const mm = [];
  let heading = 'so-do';
  let k = 0;
  e = e.replace(/^#{2,3} (.+)$|```mermaid\n([\s\S]*?)\n```/gm, (m, title, src) => {
    if (title) { heading = title; return m; }
    const name = `${String(++k).padStart(2, '0')}-${slug(heading)}`;
    mm.push({ name, src });
    return `![${heading}](diagrams/${name}.svg)\n\n<details><summary>Mã Mermaid</summary>\n\n${fence}mermaid\n${src}\n${fence}\n\n</details>`;
  });
  for (const d of mm) await writeFile(path.join(diagDir, `${d.name}.mmd`), d.src + '\n');
  const browser = findBrowser();
  if (browser) {
    const cfg = path.join(diagDir, '.puppeteer.json');
    await writeFile(cfg, JSON.stringify({ executablePath: browser, args: ['--no-sandbox'] }));
    for (const d of mm) renderSvg(path.join(diagDir, `${d.name}.mmd`), path.join(diagDir, `${d.name}.svg`), cfg);
    await rm(cfg);
  } else {
    console.warn('Không thấy Edge/Chrome: bỏ qua việc vẽ SVG (ảnh trong erd.md sẽ thiếu). Đặt MERMAID_BROWSER=đường-dẫn-trình-duyệt.');
  }
  await writeFile(path.join(outDir, 'schema.md'), s.replace(/\r?\n/g, '\n'));
  await writeFile(path.join(outDir, 'erd.md'), e.replace(/\r?\n/g, '\n'));
  console.log(`Đã ghi ${path.join(outDir, 'schema.md')} và erd.md (${tableCount} bảng)`);
} finally {
  await admin.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
  await admin.end();
}
