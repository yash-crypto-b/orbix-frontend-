import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';

const rows = [];
function visit(node, source, file) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'JSXOpeningElement') {
    const name = node.name?.name;
    const attributes = Object.fromEntries(node.attributes.filter(a => a.type === 'JSXAttribute').map(a => [a.name.name, a.value?.type === 'StringLiteral' ? a.value.value : a.value ? source.slice(a.value.start, a.value.end) : true]));
    if (['button', 'Button', 'AuthButton', 'NavLink', 'Link', 'a'].includes(name) || attributes.role === 'button' || attributes.onClick) {
      rows.push({ file: path.relative(process.cwd(), file).replaceAll('\\', '/'), line: node.loc.start.line, component: name, label: attributes['aria-label'] || attributes.title || '', action: attributes.onClick || attributes.to || attributes.href || (attributes.type === 'submit' ? 'form submit' : name === 'AuthButton' ? 'auth mode' : 'inspect parent/children'), disabled: attributes.disabled || false, source: source.slice(node.start, node.end).replace(/\s+/g, ' '), status: 'Not individually verified' });
    }
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => visit(child, source, file));
    else if (value && typeof value === 'object') visit(value, source, file);
  }
}
function scan(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) scan(file);
    else if (/\.[jt]sx$/.test(file)) {
      const source = fs.readFileSync(file, 'utf8');
      visit(parse(source, { sourceType: 'module', plugins: ['jsx', 'typescript'] }), source, file);
    }
  }
}
scan(path.resolve('src'));
fs.mkdirSync('test-artifacts', { recursive: true });
fs.writeFileSync('test-artifacts/button-catalog.json', JSON.stringify(rows, null, 2));
const cell = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
fs.writeFileSync('test-artifacts/button-catalog.md', '# Source control inventory\n\nOne row per JSX control declaration; mapped rows, state-dependent variants, and device-specific controls can produce multiple runtime instances. This is an inventory, not a pass report.\n\n| File:line | Control | Label / opening tag | Handler / destination | Disabled condition | Verification |\n|---|---|---|---|---|---|\n' + rows.map(r => `| ${r.file}:${r.line} | ${r.component} | ${cell(r.label || r.source)} | ${cell(r.action)} | ${cell(r.disabled)} | ${r.status} |`).join('\n') + '\n');
console.log(`Cataloged ${rows.length} control declarations in ${new Set(rows.map(r => r.file)).size} files.`);
