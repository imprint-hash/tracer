import test from 'node:test';
import assert from 'node:assert/strict';
import { readRelated } from '../src/jira.js';

const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });

test('linked work is read out of the raw response', async () => {
  const node = { __typename: 'JiraWorkItem', id: 'a', title: 'Investigate brake booster', status: { name: 'To Do' } };
  assert.deepEqual(await readRelated(reply({ data: { jiraWorkItemHierarchy: { edges: [{ node }] } } })),
    [{ id: 'a', title: 'Investigate brake booster', status: 'To Do' }]);
  assert.deepEqual(await readRelated(reply({ data: { jiraWorkItemHierarchy: { edges: [] } } })), []);
});

test('a failed lookup is an error, not an empty list', async () => {
  await assert.rejects(readRelated(reply({ errors: [{ message: 'no scope' }] })), /no scope/);
  await assert.rejects(readRelated(reply({}, 403)), /403/);
  await assert.rejects(readRelated(reply({ data: null })), /Teamwork Graph/);
});
