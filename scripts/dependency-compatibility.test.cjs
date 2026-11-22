const test = require('node:test');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
test('router query decoding handles valid links and malformed percent input without recursive work', () => {
  const { getStateFromPath } = require('expo-router/build/fork/getStateFromPath');
  const getPond = (value) =>
    getStateFromPath(`/feed?pond=${value}`, { screens: { feed: 'feed' } }).routes[0].params.pond;

  assert.equal(getPond('A+B'), 'A B');
  assert.equal(getPond('%E8%99%BE'), '虾');
  assert.equal(getPond('%FF'.repeat(10000)), '\uFFFD'.repeat(10000));
});
test('patched xcode UUID dependency preserves the native project identifier format', () => {
 const xcode = require('xcode');
 const project = xcode.project('ios/investashrimp.xcodeproj/project.pbxproj');
 project.parseSync();
 assert.match(project.generateUuid(),/^[A-F0-9]{24}$/);
 const uuid = createRequire(require.resolve('xcode'))('uuid');
 assert.equal(uuid.validate(uuid.v4()),true);
});
