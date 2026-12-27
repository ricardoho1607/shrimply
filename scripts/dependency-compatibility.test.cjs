const test = require('node:test');
const assert = require('node:assert/strict');

test('patched xcode UUID dependency preserves the native project identifier format', () => {
  const xcode = require('xcode');
  const project = xcode.project('ios/investashrimp.xcodeproj/project.pbxproj');
  project.parseSync();
  assert.match(project.generateUuid(),/^[A-F0-9]{24}$/);
});
