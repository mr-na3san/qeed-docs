'use strict';
// Exporting what the handle records: Prometheus text, a span hook, a support
// bundle and a self-contained HTML report.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-export-'));
const file = path.join(dir, 'app.sqlite');
const spans = [];
const db = new Qeed(file, { onSpan: (span) => spans.push(span) });

db.set('customer:1', { name: 'Ada' });
db.get('customer:1');

const metrics = db.prometheus();
console.log('metric families:', [...metrics.matchAll(/^# TYPE (\S+)/gm)].map((match) => match[1]).join(', '));
console.log('spans:', spans.map((span) => span.name).join(', '));

const bundle = db.supportBundle(path.join(dir, 'bundle.json'));
const text = fs.readFileSync(bundle.file, 'utf8');
console.log('bundle sections:', bundle.sections.length);
console.log('bundle holds the key name:', text.includes('customer:1'));
console.log('bundle holds the value:', text.includes('Ada'));
console.log('bundle holds the directory:', text.includes(dir));

const report = db.htmlReport(path.join(dir, 'report.html'));
const html = fs.readFileSync(report.file, 'utf8');
console.log('report is one file:', !/https?:\/\//.test(html) && !/<script/i.test(html));
console.log('report names the database:', html.includes('app.sqlite'));

db.close();
fs.rmSync(dir, { recursive: true, force: true });
