import fs from 'node:fs';
import path from 'node:path';

const report = JSON.parse(fs.readFileSync('test-results/results.json', 'utf8'));
const rows = [];
fs.mkdirSync('test-artifacts/screenshots', { recursive: true });
function visit(suite) {
  for (const spec of suite.specs || []) {
    for (const test of spec.tests || []) {
      const result = test.results.at(-1);
      const attachments = (result?.attachments || []).filter(item => item.contentType === 'image/png' && (item.path || item.body));
      const screenshots = attachments.map(item => {
        let imagePath = item.path;
        if (!imagePath) {
          imagePath = path.join('test-artifacts/screenshots', `${rows.length}-${item.name.replace(/[^a-z0-9-]/gi, '-')}.png`);
          fs.writeFileSync(imagePath, Buffer.from(item.body, 'base64'));
        }
        const relative = path.relative('test-artifacts', imagePath).replaceAll('\\', '/');
        return `[${item.name}](${relative})`;
      }).join(', ') || '—';
      const status = result?.status === 'passed' ? 'Pass' : result?.status === 'skipped' ? 'Skipped' : 'Fail';
      const expected = spec.title.startsWith('navigation:') ? 'Click named link; render its destination' : 'Execute the named assertions in buttons.spec.js / live.spec.js';
      rows.push(`| ${test.projectName} | ${spec.title.replaceAll('|', '\\|')} | ${expected} | ${result?.status || 'not run'} | ${status} | ${screenshots} |`);
    }
  }
  for (const child of suite.suites || []) visit(child);
}
for (const suite of report.suites) visit(suite);
const stats = report.stats;
const markdown = `# Browser verification results\n\n${stats.expected} passed; ${stats.unexpected} failed; ${stats.skipped} skipped. Results use isolated API fixtures unless marked live. Skipped live checks need [LOGIN_URL], [CONTRACTOR_CREDENTIALS], and [CUSTOMER_CREDENTIALS] via environment variables. Navigation passes do not certify every control on the destination page. This suite does not cover all declarations in the source inventory.\n\n| Project | Button / contract | Expected outcome | Actual result | Status | Before / after evidence |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n`;
fs.mkdirSync('test-artifacts', { recursive: true });
fs.writeFileSync('test-artifacts/ui-test-report.md', markdown);
console.log(`Wrote ${rows.length} test results.`);
