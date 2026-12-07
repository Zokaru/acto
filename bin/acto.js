#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const pkg = require('../package.json');
const { analyze, buildTree, selector } = require('../src/analyzer');

const HELP = `Acto ${pkg.version} - website accessibility checker

Usage:
  acto check <website> [output-file]   Analyze an http(s) URL or a local HTML file.
                                       Prints a plain-text report, or writes it to output-file.
  acto help                            Show this help.
  acto -v                              Show the version.

Examples:
  acto check https://example.com
  acto check ./index.html report.txt`;

async function load(target) {
  if (/^https?:\/\//i.test(target)) {
    const r = await fetch(target, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; Acto)', accept: 'text/html,*/*' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${r.statusText} for ${target}`);
    return { html: await r.text(), url: r.url };
  }
  const p = path.resolve(target);
  if (!fs.existsSync(p)) throw new Error(`File not found: ${target}`);
  return { html: fs.readFileSync(p, 'utf8'), url: pathToFileURL(p).href };
}

async function makeDom({ html, url }) {
  const { JSDOM, VirtualConsole } = require('jsdom');
  const dom = new JSDOM(html, { url, resources: 'usable', virtualConsole: new VirtualConsole() });
  if (dom.window.document.readyState !== 'complete') {
    await Promise.race([new Promise(r => dom.window.addEventListener('load', r)), new Promise(r => setTimeout(r, 8000))]);
  }
  return dom;
}

const snip = el => { const s = el.cloneNode(false).outerHTML.replace(/\s+/g, ' '); return s.length > 120 ? s.slice(0, 117) + '...' : s; };

function treeText(nodes, depth, out) {
  nodes.forEach(n => {
    out.push('  '.repeat(depth) + '- ' + n.item.label + (n.item.detail ? ': ' + n.item.detail : ''));
    treeText(n.children, depth + 1, out);
  });
  return out;
}

function report(target, src, res) {
  const L = [];
  const by = t => res.items.filter(i => i.type === t);
  const group = list => {
    const g = new Map();
    list.forEach(i => { if (!g.has(i.code)) g.set(i.code, []); g.get(i.code).push(i); });
    return g;
  };
  const section = (title, list, max) => {
    L.push('', '='.repeat(60), `${title} (${list.length})`, '='.repeat(60));
    if (!list.length) { L.push('None found.'); return; }
    group(list).forEach((arr, code) => {
      L.push('', `[${code}] ${arr[0].label} - ${arr.length} found`, `  Why it matters: ${arr[0].desc}`);
      arr.slice(0, max).forEach(i => L.push(`  - ${i.page ? '(page level)' : selector(i.el)}${i.detail ? '  ' + i.detail : ''}${i.page ? '' : '\n      ' + snip(i.el)}`));
      if (arr.length > max) L.push(`  ... and ${arr.length - max} more`);
    });
  };
  const errs = by('error'), warns = by('warning'), feats = by('feature'), st = by('structure');

  L.push('ACTO ACCESSIBILITY REPORT', `Target: ${target}`, `Resolved URL: ${src.url}`, `Date: ${new Date().toISOString()}`, '',
    'SUMMARY',
    `  Errors: ${errs.length}`, `  Warnings: ${warns.length}`, `  Contrast issues: ${res.contrast.length}`, `  Features: ${feats.length}`, `  Structural elements: ${st.length}`, `  Navigable elements: ${res.navigation.length}`,
    '', 'Legend: errors must be fixed; warnings need case-by-case review; features are good practices to verify.',
    'Locations are CSS selectors followed by the element opening tag.');

  section('ERRORS', errs, 10);
  section('WARNINGS', warns, 5);

  L.push('', '='.repeat(60), `CONTRAST (${res.contrast.length})`, '='.repeat(60));
  if (!res.contrast.length) L.push('No contrast issues found.');
  res.contrast.forEach(c => {
    const fails = [!c.aa && 'WCAG AA', !c.aaa && 'WCAG AAA'].filter(Boolean).concat(c.cb.length ? ['color blindness: ' + c.cb.join(', ')] : []);
    L.push(`  - ${selector(c.el)}: ${c.ratio.toFixed(2)}:1 (text ${c.fg} on ${c.bg}, ${c.large ? 'large' : 'normal'} text) fails ${fails.join('; ')}`, `      "${c.sample}"`);
  });

  section('FEATURES', feats, 3);

  L.push('', '='.repeat(60), 'STRUCTURE', '='.repeat(60));
  const tree = treeText(buildTree(res.items), 0, []);
  L.push(...(tree.length ? tree : ['No structural elements found.']));

  L.push('', '='.repeat(60), 'NAVIGATION ORDER (keyboard tab order)', '='.repeat(60));
  if (!res.navigation.length) L.push('No navigable elements found.');
  res.navigation.forEach(n => L.push(`  ${n.n}. [${n.role}] ${n.name || '(no accessible name)'}`));
  return L.join('\n') + '\n';
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || ['help', '-h', '--help'].includes(cmd)) return console.log(HELP);
  if (['-v', '--version', 'version'].includes(cmd)) return console.log(pkg.version);
  if (cmd !== 'check') { console.error(`Unknown command "${cmd}".\n\n${HELP}`); process.exit(1); }
  const [target, out] = rest;
  if (!target) { console.error('Missing website. Usage: acto check <website> [output-file]'); process.exit(1); }
  const src = await load(target);
  const dom = await makeDom(src);
  const text = report(target, src, analyze(dom.window.document));
  dom.window.close();
  if (out) { fs.writeFileSync(out, text); console.log(`Report written to ${out}`); }
  else process.stdout.write(text);
}

main().catch(e => { console.error('acto: ' + e.message); process.exit(1); });
