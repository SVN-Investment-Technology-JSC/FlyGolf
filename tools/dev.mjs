// pnpm dev: one command that brings up the full dev environment (template: enterprise-platform/tools/dev.mjs).
//   Docker : db (PostgreSQL) + gateway (nginx, http://localhost:8080)
//   Host   : migration, api (tsc --watch + node --watch, port 3333) and web (next dev, port 3000), with hot-reload
//   dev:web runs only web on the host and uses the api in Docker (pnpm stack:api), for people not changing the api.
// Usage: pnpm dev | pnpm dev:api | pnpm dev:web | pnpm dev:infra | pnpm dev:down
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const COMPOSE = ['compose', '-f', 'infrastructure/docker/compose.local.yml', '-f', 'infrastructure/docker/compose.dev.yml'];
const DB_URL = process.env.DATABASE_URL ?? 'postgresql://flygolf:flygolf_local@localhost:55432/flygolf';
const apiEnv = {
  ...process.env,
  DATABASE_URL: DB_URL,
  PORT: '3333',
  NODE_ENV: 'development',
  AUTH_DEV_FIXED_OTP: '123456',
  AUTH_COOKIE_SECURE: 'false',
  TRUST_PROXY: '1',
};

const cmd = process.argv[2] ?? 'all';
const children = [];

function run(file, args, opts = {}) {
  return spawnSync(file, args, { cwd: root, stdio: 'inherit', shell: isWin && file !== 'docker' && file !== 'node', ...opts });
}
const pnpm = (args, opts) => run(isWin ? 'pnpm.cmd' : 'pnpm', args, { shell: isWin, ...opts });

function need(ok, msg) {
  if (!ok) { console.error(`\n✗ ${msg}`); process.exit(1); }
}

function infra(keepApi = false) {
  if (!existsSync(join(root, '.env'))) copyFileSync(join(root, '.env.example'), join(root, '.env'));
  need(run('docker', ['info'], { stdio: 'ignore' }).status === 0, 'Docker chưa chạy: mở Docker Desktop rồi chạy lại.');
  // If the full stack (pnpm stack:up) is running, free its ports for the api and web on the host.
  // keepApi: dev:web keeps the api in Docker (pnpm stack:api) because the api does not run on the host.
  run('docker', ['compose', '-f', 'infrastructure/docker/compose.local.yml', 'stop', ...(keepApi ? [] : ['api']), 'web', 'gateway'], { stdio: 'ignore' });
  console.log('▶ Docker: db + gateway');
  need(run('docker', [...COMPOSE, 'up', '-d', '--build', '--wait', 'db', 'gateway']).status === 0, 'Không dựng được db và gateway.');
}

function migrate() {
  console.log('▶ Migration');
  need(pnpm(['--dir', 'apps/api', 'db:migrate'], { env: { ...process.env, DATABASE_URL: DB_URL } }).status === 0, 'Migration lỗi.');
}

function start(name, file, args, env) {
  const p = spawn(file, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'], shell: isWin });
  const tag = `[${name}] `;
  const pipe = (s, out) => s.on('data', (d) => String(d).split(/\r?\n/).filter(Boolean).forEach((l) => out.write(tag + l + '\n')));
  pipe(p.stdout, process.stdout);
  pipe(p.stderr, process.stderr);
  p.on('exit', (code) => { if (!stopping) { console.error(`${tag}dừng (mã ${code}).`); shutdown(1); } });
  children.push(p);
}

function api() {
  console.log('▶ API: build rồi chạy với hot-reload');
  need(pnpm(['--dir', 'apps/api', 'build']).status === 0, 'Build API lỗi.');
  start('api:tsc', isWin ? 'pnpm.cmd' : 'pnpm', ['--dir', 'apps/api', 'exec', 'tsc', '-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput'], apiEnv);
  start('api', 'node', ['--watch-path=apps/api/dist', '--watch-preserve-output', 'apps/api/dist/main.js'], apiEnv);
}

function web() {
  console.log('▶ Web: next dev');
  start('web', isWin ? 'pnpm.cmd' : 'pnpm', ['--filter', '@flygolf/web', 'dev'], process.env);
}

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) { try { isWin ? spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' }) : c.kill('SIGTERM'); } catch {} }
  console.log('\nĐã dừng api và web. Container db và gateway vẫn chạy: `pnpm dev:down` để dừng.');
  process.exit(code);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

function banner() {
  console.log(`
  Gateway (khuyến nghị) http://localhost:8080
  Đăng nhập thử         http://localhost:8080/api/dev/login   (OTP 123456; nạp tài khoản mẫu: pnpm dev:seed)
  API trực tiếp         http://localhost:3333/api/health
  Web trực tiếp         http://localhost:3000
  Ctrl+C để dừng api và web.\n`);
}

switch (cmd) {
  case 'all': infra(); migrate(); api(); web(); banner(); break;
  case 'api': infra(); migrate(); api(); banner(); break;
  case 'web': infra(true); web(); banner(); break;
  case 'infra': infra(); break;
  case 'seed': infra(); migrate(); need(pnpm(['--dir', 'apps/api', 'db:seed:dev'], { env: apiEnv }).status === 0, 'Seed lỗi.'); break;
  case 'down': run('docker', [...COMPOSE, 'down']); break;
  default: console.error('Dùng: pnpm dev | dev:api | dev:web | dev:infra | dev:seed | dev:down'); process.exit(1);
}
