const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, serverTimestamp } = require('firebase/firestore');
const { createConsultantService } = require('./consultantService');
const { key } = require('./consultantPolicy');
let db, app, env, service;
const projectId = 'demo-shrimply-agent';
const clock = Date.parse('2026-10-27T01:00:00Z');
const all = { allPonds: true, pondIds: [] };
const limited = { allPonds: false, pondIds: ['p1'] };
const permissions = { viewFinance: false, exportReports: false, useOrson: false };
const request = (action, data = {}, uid = 'consultant') => ({ auth: { uid, token: { email: `${uid}@example.invalid`, email_verified: true } }, data: { action, ...data } });
const call = (action, data = {}, uid) => service.handle(request(action, data, uid));
async function grant(companyId = 'a', uid = 'consultant', selected = limited, extras = {}) {
  await db.doc(`consultantAccess/${key(companyId, uid)}`).set({ companyId, companyName: companyId, consultantId: uid, consultantName: uid, status: 'active', ...selected, permissions: { ...permissions, ...extras }, updatedAt: clock });
}
before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Local emulator required');
  app = initializeApp({ projectId }, 'consultant-tests');
  db = require('firebase-admin/firestore').getFirestore(app);
  env = await initializeTestEnvironment({ projectId, firestore: { rules: fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8') } });
});
after(async () => { await env?.cleanup(); if (app) await deleteApp(app); });
beforeEach(async () => {
  await env.clearFirestore();
  service = createConsultantService({ db, now: () => clock, generateInsights: async ({ evidence }) => JSON.stringify(evidence) });
  for (const [uid, role, companyId] of [['owner', 'owner', 'a'], ['ownerb', 'owner', 'b'], ['consultant', 'consultant', null], ['other', 'consultant', null], ['tech', 'technician', 'a']]) {
    await db.doc(`users/${uid}`).set({ name: uid, email: `${uid}@example.invalid`, role, companyId, hasCompletedSetup: true });
  }
  for (const [c, owner] of [['a', 'owner'], ['b', 'ownerb']]) {
    await db.doc(`companies/${c}`).set({ companyName: c, ownerId: owner, teamMembers: [owner, ...(c === 'a' ? ['tech'] : [])], timeZone: 'Asia/Jakarta', currency: 'IDR' });
    await db.doc(`publicCompanyProfiles/${c}`).set({ companyId: c, companyName: c, isPublicProfile: true });
    for (const p of ['p1', 'p2']) await db.doc(`companies/${c}/ponds/${p}`).set({ pondName: `${c}-${p}`, docStart: '2026-10-01', initialPopulation: 10000, density: 100, supplier: 'private-supplier', seedCost: 100000,
      samplings: [{ date: '2026-10-26', mbw: 10, feedData: { totalDailyFeed: '20', feedingResponse: 'weak' }, doMorning: 3.5, phMorning: 8, privateNote: 'hidden' }] });
  }
});
test('signup consultant role grants no company access and unverified sessions fail', async () => {
  await assert.rejects(call('detail', { companyId: 'a', pondId: 'p1' }), { code: 'permission-denied' });
  await assert.rejects(service.handle({ ...request('list'), auth: { uid: 'consultant', token: { email_verified: false } } }), { code: 'permission-denied' });
  const client = env.authenticatedContext('consultant').firestore();
  await assertFails(getDoc(doc(client, 'companies/a/ponds/p1')));
});
test('one consultant can read approved ponds across companies without changing primary membership', async () => {
  await db.doc('users/consultant').update({ role: 'owner', companyId: 'existing' });
  await grant('a'); await grant('b');
  const result = await call('list');
  assert.equal(result.clients.length, 2);
  assert.deepEqual(result.clients.map(c => c.ponds.map(p => p.id)), [['p1'], ['p1']]);
  assert.equal((await db.doc('users/consultant').get()).data().companyId, 'existing');
  assert.equal(JSON.stringify(result).includes('private-supplier'), false);
  await assert.rejects(call('detail', { companyId: 'a', pondId: 'p2' }), { code: 'permission-denied' });
});
test('finance, exports and AI need explicit permission, and no farm writes are granted', async () => {
  await grant();
  const first = await call('detail', { companyId: 'a', pondId: 'p1' });
  assert.equal('finance' in first, false);
  for (const action of ['export', 'insights']) await assert.rejects(call(action, { companyId: 'a', pondId: 'p1', question: 'Review' }), { code: 'permission-denied' });
  await assert.rejects(call('updateAccess', { companyId: 'a', consultantId: 'consultant', scope: all, permissions: { viewFinance: true } }), { code: 'permission-denied' });
  await grant('a', 'consultant', limited, { viewFinance: true, exportReports: true, useOrson: true });
  await db.doc('companies/a/expenses/one').set({ pondId: 'p1', date: '2026-10-26', description: 'Allowed expense', amount: 10 });
  await db.doc('companies/a/expenses/two').set({ pondId: 'p2', date: '2026-10-26', description: 'Restricted expense', amount: 100 });
  const second = await call('detail', { companyId: 'a', pondId: 'p1' });
  assert.equal(second.finance.entries.length, 1);
  assert.equal(second.finance.entries[0].description, 'Allowed expense');
  assert.equal((await call('export', { companyId: 'a', pondId: 'p1' })).history.length, 1);
  const ai = await call('insights', { companyId: 'a', pondId: 'p1', question: 'Review' });
  assert.equal(ai.answer.includes('Restricted expense'), false);
  assert.equal(ai.answer.includes('private-supplier'), false);
});
test('owner invitations bind verified email, cannot be replayed, and preserve existing role', async () => {
  await call('invite', { companyId: 'a', email: 'consultant@example.invalid', scope: limited, permissions }, 'owner');
  const invitationId = key('a', 'consultant@example.invalid');
  await assert.rejects(call('accept', { invitationId }, 'other'), { code: 'permission-denied' });
  await call('accept', { invitationId });
  assert.equal((await db.doc(`consultantAccess/${key('a', 'consultant')}`).get()).data().status, 'active');
  await assert.rejects(call('accept', { invitationId }), { code: 'failed-precondition' });
  assert.equal((await db.doc('users/consultant').get()).data().role, 'consultant');
});
test('consultants request access and owner chooses scope, not the request payload', async () => {
  await call('request', { companyId: 'a', permissions: { viewFinance: true }, scope: all });
  const invitationId = key('a', 'consultant@example.invalid');
  assert.equal((await db.doc(`consultantInvitations/${invitationId}`).get()).data().permissions.viewFinance, false);
  await assert.rejects(call('approve', { invitationId, scope: all }, 'tech'), { code: 'permission-denied' });
  await call('approve', { invitationId, scope: limited, permissions }, 'owner');
  await assert.rejects(call('detail', { companyId: 'a', pondId: 'p2' }), { code: 'permission-denied' });
});
test('revocation and narrowed scope affect details, overview, writes, exports and AI', async () => {
  await grant('a', 'consultant', all, { useOrson: true, exportReports: true });
  await call('updateAccess', { companyId: 'a', consultantId: 'consultant', scope: limited, permissions }, 'owner');
  await assert.rejects(call('detail', { companyId: 'a', pondId: 'p2' }), { code: 'permission-denied' });
  await call('revoke', { companyId: 'a', consultantId: 'consultant' }, 'owner');
  assert.equal((await call('list')).clients.length, 0);
  for (const action of ['detail', 'export', 'insights', 'note', 'pin']) await assert.rejects(call(action, { companyId: 'a', pondId: 'p1', observation: 'x', recommendation: 'y', question: 'review' }), { code: 'permission-denied' });
});
test('drafts are private and shared advice can be acknowledged by the owner', async () => {
  await grant(); await grant('a', 'other');
  const payload = { companyId: 'a', pondId: 'p1', observation: 'Observe', recommendation: 'Verify', followUpDate: '2026-10-28', visibility: 'draft' };
  const { noteId } = await call('note', payload);
  assert.equal((await call('manage', { companyId: 'a' }, 'owner')).notes.length, 0);
  assert.equal((await call('detail', { companyId: 'a', pondId: 'p1' }, 'other')).notes.length, 0);
  await call('note', { ...payload, noteId, version: 1, visibility: 'shared' });
  const note = (await call('manage', { companyId: 'a' }, 'owner')).notes[0];
  assert.equal(note.authorId, 'consultant');
  await call('note', { ...note, noteId, observation: 'cannot overwrite author', recommendation: 'cannot overwrite author', status: 'acknowledged', outcome: 'Checking now' }, 'owner');
  const stored = (await db.doc(`companies/a/consultantNotes/${noteId}`).get()).data();
  assert.equal(stored.observation, 'Observe');
  assert.equal(stored.status, 'acknowledged');
  assert.equal(stored.authorId, 'consultant');
  await assert.rejects(call('note', { ...payload, noteId, version: 1 }), { code: 'failed-precondition' });
});
test('pond-limited consultant cannot read or write company-wide advice', async () => {
  await grant();
  await assert.rejects(call('note', { companyId: 'a', observation: 'x', recommendation: 'y', visibility: 'shared' }), { code: 'permission-denied' });
  await call('note', { companyId: 'a', observation: 'Private company', recommendation: 'Owner advice', visibility: 'shared' }, 'owner');
  assert.equal((await call('list')).clients[0].notes.length, 0);
});
test('completion requires an outcome and does not alter farm readings', async () => {
  await grant();
  const before = (await db.doc('companies/a/ponds/p1').get()).data();
  await assert.rejects(call('note', { companyId: 'a', pondId: 'p1', observation: 'x', recommendation: 'y', status: 'completed' }), { code: 'invalid-argument' });
  await call('note', { companyId: 'a', pondId: 'p1', observation: 'x', recommendation: 'y', status: 'completed', outcome: 'Checked' });
  assert.deepEqual((await db.doc('companies/a/ponds/p1').get()).data(), before);
});
test('access changed while AI is running discards its response', async () => {
  await grant('a', 'consultant', limited, { useOrson: true });
  service = createConsultantService({ db, now: () => clock, generateInsights: async () => {
    await db.doc(`consultantAccess/${key('a', 'consultant')}`).update({ status: 'revoked' }); return 'Must not reach client';
  } });
  await assert.rejects(call('insights', { companyId: 'a', pondId: 'p1', question: 'Review' }), { code: 'permission-denied' });
});
test('expired invitation and invitation from a removed manager cannot grant access', async () => {
  await call('invite', { companyId: 'a', email: 'consultant@example.invalid', scope: all, permissions }, 'owner');
  const invitationId = key('a', 'consultant@example.invalid');
  await db.doc(`consultantInvitations/${invitationId}`).update({ expiresAt: clock - 1 });
  await assert.rejects(call('accept', { invitationId }), { code: 'failed-precondition' });
  await db.doc(`consultantInvitations/${invitationId}`).update({ expiresAt: clock + 1000 });
  await db.doc('companies/a').update({ ownerId: 'ownerb', teamMembers: ['ownerb'] });
  await assert.rejects(call('accept', { invitationId }), { code: 'permission-denied' });
});
test('all new private collections deny direct client reads and forged writes, even for owners', async () => {
  for (const uid of ['owner', 'consultant']) {
    const client = env.authenticatedContext(uid).firestore();
    for (const path of ['consultantAccess/fake', 'consultantInvitations/fake', 'consultantPreferences/fake', 'consultantCompanies/a', 'companies/a/consultantPonds/p1', 'companies/a/consultantNotes/fake']) {
      await assertFails(setDoc(doc(client, path), { status: 'active', consultantId: uid, companyId: 'a', allPonds: true }));
      await assertFails(getDoc(doc(client, path)));
    }
  }
  const newClient = env.authenticatedContext('new').firestore();
  await assertSucceeds(setDoc(doc(newClient, 'users/new'), { email: 'new@example.invalid', role: 'consultant', hasCompletedSetup: true }));
  await assertFails(updateDoc(doc(newClient, 'users/new'), { companyId: 'a', lastActive: serverTimestamp() }));
});
test('summary trigger refresh reads current state and removes deleted ponds', async () => {
  await grant(); await call('list');
  await db.doc('companies/a/ponds/p1').update({ samplings: [{ date: '2026-10-27', mbw: 12 }] });
  await service.refreshPond('a', 'p1');
  assert.equal((await db.doc('companies/a/consultantPonds/p1').get()).data().weight.value, 12);
  await db.doc('companies/a/ponds/p1').delete(); await service.refreshPond('a', 'p1');
  assert.equal((await db.doc('companies/a/consultantPonds/p1').get()).exists, false);
});


test('old open follow-ups remain visible after more than 200 completed notes', async () => {
  await grant();
  const batch = db.batch();
  for (let i = 0; i < 205; i++) batch.set(db.doc(`companies/a/consultantNotes/n${i}`), {
    companyId: 'a', pondId: 'p1', authorId: 'consultant', visibility: 'shared', status: 'completed', updatedAt: clock + i,
  });
  batch.set(db.doc('companies/a/consultantNotes/old-open'), { companyId: 'a', pondId: 'p1', authorId: 'consultant', visibility: 'shared', status: 'open', updatedAt: 1 });
  await batch.commit();
  const result = await call('list');
  assert.ok(result.clients[0].notes.some(n => n.id === 'old-open'));
});
test('access requests cannot discover private companies by guessing their IDs', async () => {
  await db.doc('publicCompanyProfiles/a').update({ isSearchable: false });
  await assert.rejects(call('request', { companyId: 'a' }), { code: 'permission-denied' });
});

test('a verified new user can complete consultant setup without joining a company', async () => {
  const client = env.authenticatedContext('newconsultant', { email: 'newconsultant@example.invalid', email_verified: true }).firestore();
  const ref = doc(client, 'users/newconsultant');
  await assertSucceeds(setDoc(ref, { id: 'newconsultant', uid: 'newconsultant', email: 'newconsultant@example.invalid', hasCompletedSetup: false }));
  await assertSucceeds(updateDoc(ref, { role: 'consultant', hasCompletedSetup: true }));
  await assertFails(getDoc(doc(client, 'companies/a/ponds/p1')));
});

test('pond answers and block recaps only receive supported reply languages', async () => {
  await grant('a', 'consultant', limited, { useOrson: true });
  await db.doc('companies/a/ponds/p1').update({ blockId: 'north' });
  service = createConsultantService({ db, now: () => clock, generateInsights: async ({ replyLanguage }) => replyLanguage || 'default' });
  const pond = { companyId: 'a', pondId: 'p1', question: 'Review' };
  const block = { companyId: 'a', blockKey: 'id:north' };
  assert.equal((await call('insights', { ...pond, language: 'id' })).answer, 'Indonesian');
  assert.equal((await call('insights', { ...block, language: 'zh' })).answer, 'Simplified Chinese');
  assert.equal((await call('insights', { ...block, language: 'unknown' })).answer, 'default');
  assert.equal((await call('insights', pond)).answer, 'default');
});

test('block recap uses only approved active ponds from one farm and one block', async () => {
  const recap = (blockKey = 'id:north') => call('insights', { companyId: 'a', blockKey, pondIds: ['p2'] });
  for (const c of ['a','b']) {
    await db.doc('companies/'+c).update({farmType:'Vannamei'});
    for (const id of ['p1','p2']) await db.doc(`companies/${c}/ponds/${id}`).update({blockId:'north',blockName:'North'});
  }
  await grant();
  await assert.rejects(recap(), {code:'permission-denied'});
  await grant('a','consultant',limited,{useOrson:true});
  await db.doc('consultantCompanies/a').set({targets:{oxygenMin:4}});
  const client = (await call('list')).clients[0];
  assert.equal(client.farmType,'Vannamei');
  assert.equal(client.ponds[0].blockKey,'id:north');
  const evidence = JSON.parse((await recap()).answer);
  assert.equal(evidence.activePonds,1);
  assert.equal(evidence.attention[0].name,'a-p1');
  assert.ok(evidence.attention[0].issues.includes('Oxygen below farm target'));
  assert.doesNotMatch(JSON.stringify(evidence), /private-supplier|hidden|seedCost|a-p2|b-p1/);
  await assert.rejects(recap('name:North'), {code:'not-found'});
  await assert.rejects(recap(null), {code:'invalid-argument'});
  await grant('a','consultant',all,{useOrson:true});
  await db.doc('companies/a/ponds/p2').update({blockId:'south'});
  assert.equal(JSON.parse((await recap()).answer).activePonds,1);
  await db.doc('companies/a/ponds/p2').update({blockId:'north',cycleStatus:'ended'});
  assert.equal(JSON.parse((await recap()).answer).activePonds,1);
  service = createConsultantService({db,now:()=>clock, generateInsights:async () => {
    await grant('a','consultant',limited,{useOrson:true});
    return 'discard';
  }});
  await assert.rejects(recap(), {code:'permission-denied'});
});

test('lab warnings, details and next actions stay inside approved ponds, then expire on farm day change', async () => {
  await grant('a','consultant',limited,{useOrson:true});
  for(const [id,reportType] of [['p1','plankton'],['p2','water_quality']]) {
    await db.doc('companies/a/ponds/'+id).update({blockId:'north',
      latestLabStatus:{reportType,status:'critical',sampleDate:'2026-10-20',mainIssue:'Sample finding',recommendations:['Check the plankton sample.'],notes:'private-report'},
      samplings:[{date:'2026-10-27',doMorning:6,phMorning:8,feed:10}]});
  }
  const list = async ()=>(await call('list')).clients[0].ponds;
  const ponds = await list();
  const detail = (await call('detail',{companyId:'a',pondId:'p1'})).pond;
  assert.equal(detail.alerts[0].title,ponds[0].alerts[0].title);
  assert.equal(detail.alerts[0].detail,'Sample finding');
  assert.equal(detail.alerts[0].action,'Check the plankton sample.');
  assert.doesNotMatch(JSON.stringify(detail),/private-report/);
  const result = await call('insights',{companyId:'a',blockKey:'id:north'});
  assert.deepEqual(result.actions.map(a=>a.ponds),[['a-p1']]);
  assert.equal(result.actions[0].action,detail.alerts[0].action);
  const single = await call('insights',{companyId:'a',pondId:'p1',question:'Review'});
  assert.doesNotMatch(JSON.stringify([ponds,result.answer,single.answer]),/Sample finding|Check the plankton sample|private-report/);
  assert.match(result.answer,/Plankton lab/);
  assert.doesNotMatch(JSON.stringify([ponds,result]),/private-report|a-p2|Water quality lab/);
  service = createConsultantService({db,now:()=>clock+86400000});
  assert.deepEqual((await list())[0].alerts,[]);
});

test('older cache entries update and timestamped oxygen warnings expire without a pond write', async () => {
  await grant();
  await db.doc('companies/a/ponds/p1').update({samplings:[{date:'2026-10-26',measuredAt:'2026-10-26T02:00:00Z',doMorning:3}]});
  await db.doc('consultantCompanies/a').set({enabled:true,ready:true});
  await db.doc('companies/a/consultantPonds/p1').set({id:'p1',active:true,farmDate:'2026-10-27'});
  const list = async ()=>(await call('list')).clients[0].ponds[0];
  assert.equal((await list()).alerts[0].code,'low_do');
  service = createConsultantService({db,now:()=>clock+3600001});
  assert.deepEqual((await list()).alerts,[]);
});

test('lab results expose only confirmed measurements and findings for the authorized pond and cycle', async () => {
  await grant();
  const company = db.doc('companies/a');
  const pond = company.collection('ponds').doc('p1');
  await pond.update({cycleId:'new',pondCycleId:'current'});
  const row = {pondId:'p1',waterQuality:{nh3:0.012,phLab:8.1,no2:0,phosphate:null,privateField:333},
    measurementUnits:{nh3:{unit:'mg/L',basis:'NH3'},phLab:{unit:'pH',basis:'pH'},no2:{unit:'mg/L',basis:'N'}},
    microbiology:{vibrioTotal:12},notes:'hidden'};
  async function result(id,s={},r={}) {
    const summary={companyId:'a',pondId:'p1',labReportId:id,pondCycleId:'current',cycleId:'new',
      sampleDate:'2026-10-27',reportType:'water_quality',status:'warning',findings:[
        {id:'lab_nh3_elevated',title:'Elevated ammonia',severity:'warning',recommendation:'Verify the sample.',privateInfo:'hidden'}],...s};
    await pond.collection('labSummaries').doc(id).set(summary);
    await company.collection('labReports').doc(id).set({companyId:'a',status:'confirmed',sampleDate:summary.sampleDate,
      reportType:summary.reportType,pondResults:[{pondId:'p2',waterQuality:{nh3:987}},row],sourcePdf:'hidden',labName:'hidden',...r});
  }
  await result('valid');
  await result('future',{sampleDate:'2026-10-28'});
  await result('old',{cycleId:'old'});
  await result('past',{sampleDate:'2026-09-30'});
  await result('other',{pondId:'p2'});
  await result('draft',{}, {status:'draft'});
  await result('different',{}, {pondResults:[{pondId:'p2',waterQuality:{nh3:987}}]});
  await result('mismatch',{}, {sampleDate:'2026-10-25'});
  await result('deleted');
  await company.collection('labReports').doc('deleted').delete();
  const request = {companyId:'a',pondId:'p1'};
  const page = await call('labResults',request);
  assert.equal(page.samples.length,1);
  const sample = page.samples[0];
  assert.deepEqual(sample.readings.map(r=>r.value),[8.1,0.012,0,12]);
  assert.equal(sample.readings[1].severity,'warning');
  assert.equal(sample.readings[2].basis,'N');
  assert.equal(sample.alerts[0].action,'Verify the sample.');
  assert.doesNotMatch(JSON.stringify(page),/hidden|987|333|privateField|sourcePdf|labName/);
  for (const denied of [{companyId:'a',pondId:'p2'},{companyId:'b',pondId:'p1'}]) {
    await assert.rejects(call('labResults',denied),{code:'permission-denied'});
  }
  await assert.rejects(call('labResults',{...request,cursor:{date:'2026-10-01',id:'bad/id'}}),{code:'invalid-argument'});
  await db.doc('consultantAccess/'+key('a','consultant')).update({status:'revoked'});
  await assert.rejects(call('labResults',request),{code:'permission-denied'});
});

test('lab pagination covers same-day samples and preserves older normal plankton results',async()=>{
  await grant();
  const batch = db.batch();
  for(let i=0;i<12;i++) {
    const sampleDate=i<11 ? '2026-10-24':'2026-10-03';
    const summary = {sampleDate,pondId:'p1',reportType:'plankton',status:'good'};
    batch.set(db.doc('companies/a/ponds/p1/labSummaries/r'+i),summary);
    batch.set(db.doc('companies/a/labReports/r'+i),{companyId:'a',sampleDate,status:'confirmed',reportType:'plankton',
      pondResults:[{pondId:'p1',plankton:{totalCellPerMl:i,chlorophytaSpecies:'Example',cyanophytaPercent:1}}]});
  }
  await batch.commit();
  const request={companyId:'a',pondId:'p1'};
  const first=await call('labResults',request);
  assert.equal(first.samples.length,10);
  const rest=await call('labResults',{...request,cursor:first.nextCursor});
  assert.equal(rest.samples.length,2);
  assert.equal(rest.nextCursor,null);
  assert.equal(rest.samples[1].sampleDate,'2026-10-03');
  assert.equal(rest.samples[1].readings[1].value,'Example');
  assert.equal(new Set([...first.samples,...rest.samples].map(s=>s.readings[0].value)).size,12);
});

test('sampling PDF enforces live export and pond access even for mixed selections', async () => {
  const input = { companyId: 'a', pondIds: ['p1'] };
  const report = data => call('samplingReport', { ...input, ...data });
  await grant();
  await assert.rejects(report(), {code:'permission-denied'});
  await grant('a','consultant',limited,{exportReports:true});
  await assert.rejects(report({pondIds:['p1','p2']}), {code:'permission-denied'});
  await assert.rejects(report({companyId:'b'}), {code:'permission-denied'});
  await assert.rejects(report({from:'2026-10-27',to:'2026-10-26'}), {code:'invalid-argument'});
  await assert.rejects(report({to:'2026-10-28'}), {code:'invalid-argument'});
  await assert.rejects(report({pondIds:[]}), {code:'invalid-argument'});
  const output = await report();
  assert.equal(output.ponds[0].samplingHistory[0].mbw,10);
  assert.doesNotMatch(JSON.stringify(output),/private-supplier|seedCost|privateNote|hidden/);
  await grant('a','consultant',all,{exportReports:true});
  assert.equal((await report({pondIds:['p2','p1']})).ponds.length,2);
  await grant();
  await assert.rejects(report({checkOnly:true}),{code:'permission-denied'});
});

test('sampling PDF ranges include both endpoints and preserve prior feed and partial harvests', async () => {
  await grant('a','consultant',limited,{exportReports:true});
  await db.doc('companies/a/ponds/p1').update({cycleId:'new',samplings:[
    {date:'2026-10-14',mbw:5,feedData:{totalDailyFeed:'12'}},
    {date:'2026-10-15',mbw:55,cycleId:'old'},
    {date:'2026-10-15',mbw:6,feedData:{totalDailyFeed:'4'}},
    {date:'2026-10-16',mbw:7},
    {date:'2026-10-17',mbw:8},
    {date:'2026-10-28',mbw:99}
  ]});
  const query = {companyId:'a',pondIds:['p1'],from:'2026-10-15',to:'2026-10-16'};
  const rows = async data => (await call('samplingReport',data)).ponds[0].samplingHistory;
  const before = await rows(query);
  assert.deepEqual(before.map(r=>r.mbw),[6,7]);
  assert.equal(before[0].feedCumulative,16);
  await db.doc('companies/a/harvestRecords/h1').set({date:'2026-10-16',ponds:[{pondId:'p1',biomass:10,size:150}]});
  const after = await rows(query);
  assert.equal(after[0].biomass,before[0].biomass);
  assert.ok(after[1].biomass < before[1].biomass);
  assert.deepEqual((await rows({...query,to:undefined})).map(r=>r.mbw),[6,7,8]);
  await db.doc('companies/a/ponds/p1').update({cycleStatus:'closed'});
  await assert.rejects(rows(query),{code:'failed-precondition'});
});

test('sampling dates expose only approved current-cycle weight dates and agree with the download', async () => {
  const input = { companyId: 'a', pondIds: ['p1'] };
  const list = extra => call('samplingDates', { ...input, ...extra });
  await grant();
  await assert.rejects(list(), {code:'permission-denied'});
  await grant('a','consultant',limited,{exportReports:true});
  await assert.rejects(list({pondIds:['p1','p2']}), {code:'permission-denied'});
  await assert.rejects(list({companyId:'b'}), {code:'permission-denied'});
  await db.doc('companies/a/ponds/p1').update({cycleId:'new',samplings:[
    {date:'2026-10-01',mbw:1,source:'midcycle_onboarding'},
    {date:'2026-10-02',mbw:2,isBaselineEstimate:true},
    {date:'2026-10-03',mbw:3,cycleId:'old'},
    {date:'2026-10-04',feed:10,doMorning:5},
    {date:'2026-10-05',mbw:0},
    {date:'2026-10-10',abw:4},
    {date:'2026-10-12',mbw:5,privateNote:'hidden'},
    {date:'2026-10-12',mbw:6},
    {date:'2026-10-26T19:00:00Z',mbw:8},
    {date:'2026-10-28',mbw:9}
  ]});
  assert.deepEqual(await list(),{dates:[{pondId:'p1',days:['2026-10-27','2026-10-12','2026-10-10']}]});
  const report = await call('samplingReport',{...input,from:'2026-10-12',to:'2026-10-12'});
  assert.deepEqual(report.ponds[0].samplingHistory.map(r=>r.mbw),[5,6]);
  await db.doc('companies/a/ponds/p1').update({samplings:[{date:'2026-10-10',feed:5}]});
  assert.deepEqual(await list(),{dates:[{pondId:'p1',days:[]}]});
  await grant();
  await assert.rejects(call('samplingReport',input),{code:'permission-denied'});
});
