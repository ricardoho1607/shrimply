import assert from 'node:assert/strict';
import test from 'node:test';
import { publicCompanyProfileFields } from './publicCompanyProfile';

test('public profile counts each person once and omits private member IDs', () => {
  const fields = publicCompanyProfileFields('farm', {
    ownerId: 'owner', teamMembers: ['owner', 'tech', 'tech', ''], publicMemberCount: 99,
    primaryLocation: { address: '  Coast ', country: ' ID ' }, isSearchable: true,
  });
  assert.deepEqual(fields, {
    companyId: 'farm', companyName: '', location: 'Coast', country: 'ID',
    farmType: '', businessSize: '', description: '', contactPhone: '', isPublicProfile: true,
    publicMemberCount: 2,
  });
});

test('public profile preserves a recorded zero, legacy values and missing figures', () => {
  const fields = publicCompanyProfileFields('farm', { publicPondCount: 0, pondCount: 9, avgDOC: 14 });
  assert.equal(fields.publicPondCount, 0);
  assert.equal(fields.publicAverageDOC, 14);
  assert.equal('publicAverageBiomass' in fields, false);
});
