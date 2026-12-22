import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCompany, CHANGES } from '../src/demo/company.js';
import { complaintToIssue, issueToComplaint, changeToIssue, issueToChange } from '../src/tickets.js';
import { board, raisedOver, latestDate } from '../src/analysis.js';
import { eightD, pickOwner } from '../src/investigate.js';

const wrap = (t, key) => ({ key, id: '1', fields: { ...t, created: '2026-12-21T00:00:00.000Z' } });

test('every demo complaint survives the trip through a Jira ticket', () => {
  for (const c of makeCompany(7)) {
    const back = issueToComplaint(wrap(complaintToIssue(c), 'FC-1'));
    for (const k of ['model', 'built', 'reported', 'software', 'mileage', 'source', 'text']) assert.equal(back[k], c[k]);
  }
});
test('the ticket never reveals the part, so the reader has to work it out', () => {
  const c = makeCompany(7)[0];
  assert.ok(!JSON.stringify(complaintToIssue(c)).includes(c.component));
});
test('every change survives the trip', () => {
  for (const c of CHANGES) {
    const back = issueToChange(wrap(changeToIssue(c), 'ENG-1'));
    assert.equal(back.component, c.component);
    assert.deepEqual(back.models, c.models);
    assert.equal(back.version, c.version || null);
  }
});
test('tickets without vehicle facts are skipped, not guessed', () => {
  assert.equal(issueToComplaint(wrap({ summary: 'help', description: null }, 'FC-2')), null);
});
test('a reused replay gives the same board as working it out for that day', () => {
  const all = makeCompany(7);
  const changes = CHANGES.map((c, i) => ({ ...c, key: `ENG-${i + 1}` }));
  const raised = raisedOver(all);
  for (const day of ['2026-10-05', '2026-11-12', latestDate(all)]) {
    assert.deepEqual(board(all, changes, day, raised), board(all, changes, day));
  }
  const s = board(all, changes, latestDate(all))[0];
  assert.match(JSON.stringify(eightD(s)), /Not confirmed/);
});

test('an investigation goes to a person, never to an app', () => {
  const person = (id) => ({ accountId: id, accountType: 'atlassian', active: true });
  const app = { accountId: 'bot', accountType: 'app', active: true };
  assert.equal(pickOwner({ assignee: person('a'), reporter: person('b') }, person('me')).accountId, 'a');
  assert.equal(pickOwner({ assignee: null, reporter: app }, person('me')).accountId, 'me');
  assert.equal(pickOwner({ assignee: { ...person('gone'), active: false } }, person('me')).accountId, 'me');
  assert.equal(pickOwner(null, null), null);
});
