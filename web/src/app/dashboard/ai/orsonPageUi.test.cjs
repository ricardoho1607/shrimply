const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const pagePath = path.join(__dirname, 'page.tsx');
const cssPath = path.join(__dirname, '../../globals.css');
const page = fs.readFileSync(pagePath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');

test('Orson starts with editable questions and keeps the old counters out of chat', () => {
  assert.match(page, /setInputText\(copy\(question\)\);\s*composerRef\.current\?\.focus\(\)/);
  assert.doesNotMatch(page, /orson-stats|createWelcomeMessage/);
});

test('assistant messages are background-first while user messages retain the bubble treatment', () => {
  const reply = css.match(/\.orson-reply\s*\{([^}]+)\}/)?.[1];
  const wait = css.match(/\.orson-wait\s*\{([^}]+)\}/)?.[1];
  for (const style of [reply, wait]) {
    assert.ok(style, 'retain typography and wrapping for the plain text');
    assert.doesNotMatch(style, /(?:background|border|box-shadow|padding|gap)[\w-]*\s*:/);
  }
  assert.match(css, /\.orson-message-row\.is-user \.orson-bubble\s*\{[^}]*padding:\s*14px 16px;[^}]*background:\s*var\(--primary\);/);
});

test('trend cards use the existing Shrimply light blue', () => {
  assert.match(css, /--ice:\s*#e8f2f9;/i);
  assert.match(css, /\.orson-trends\s*\{[^}]*background:\s*var\(--ice\);/);
});
