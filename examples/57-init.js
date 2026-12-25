const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const bin = path.join(path.dirname(require.resolve('@na3san/qeed/package.json')), 'bin', 'qeed.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-init-'));

const run = (args) => {
  const result = spawnSync(process.execPath, [bin, 'init', ...args], { cwd: dir, encoding: 'utf8' });
  return { out: (result.status === 0 ? result.stdout : result.stderr).trim(), code: result.status };
};

const first = run(['notes']);
console.log(first.out.replace(dir, '<dir>').trim());

const store = path.join(dir, 'notes', 'src', 'store.js');
console.log('store module written:', fs.existsSync(store));
console.log('manifest written:', fs.existsSync(path.join(dir, 'notes', 'package.json')));

const second = run(['notes', '--force']);
console.log('second run exits', second.code, 'and says:', second.out.replace(dir, '<dir>'));

fs.rmSync(dir, { recursive: true, force: true });
