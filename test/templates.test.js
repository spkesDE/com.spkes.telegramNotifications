const assert = require('node:assert/strict');
const {beforeEach, test} = require('node:test');
const {api, from, requests, resetTelegram, savedChat, startApp, TOKEN, user} = require('./support');

const poll = {UUID: 'p', question: 'Food?', options: ['A', 'B', 'C'], multiple: true, disable_notification: true};
const checklist = {UUID: 'c', title: 'Shopping', tasks: ['Milk', 'Bread'], disable_notification: true};
const settings = () => ({
  'bot-token': TOKEN, chats: [savedChat], pollTemplates: [poll], checklistTemplates: [checklist],
  businessConnections: [{id: 'connection', userId: 7, name: 'Julian'}]
});

beforeEach(resetTelegram);

test('sends a saved poll, receives its answers and stops it', async () => {
  const {run, triggers, update, settings: store} = await startApp(settings());
  await run['send-saved-poll']({poll: {id: 'p'}, user: {...user, topic: 3}, id: 'food'});
  const {method, payload} = requests.at(-1);
  assert.equal(method, 'sendPoll');
  assert.deepEqual(
    [payload.question, payload.allows_multiple_answers, payload.disable_notification, payload.message_thread_id],
    ['Food?', true, true, 3]
  );
  await update({poll_answer: {poll_id: store.polls[0].pollId, user: from, option_ids: [1]}});
  assert.equal(triggers('receive-poll-answer')[0].tokens.answer, 'B');
  assert.equal((await run['stop-poll']({id: 'food'})).votes, 3);
});

test('sends a saved checklist', async () => {
  const {run} = await startApp(settings());
  await run['send-saved-checklist']({checklist: {id: 'c'}, account: {id: 7}, user});
  const {method, payload} = requests.at(-1);
  assert.equal(method, 'sendChecklist');
  assert.deepEqual(payload.checklist.tasks.map(({text}) => text), ['Milk', 'Bread']);
  assert.deepEqual([payload.checklist.title, payload.disable_notification], ['Shopping', true]);
});

test('uses changed templates at once and shows an error for deleted ones', async () => {
  const {app, run} = await startApp(settings());
  app.homey.settings.set('pollTemplates', [{...poll, question: 'New?'}]);
  await run['send-saved-poll']({poll: {id: 'p'}, user});
  assert.equal(requests.at(-1).payload.question, 'New?');

  app.homey.settings.set('pollTemplates', []);
  app.homey.settings.set('checklistTemplates', []);
  await assert.rejects(run['send-saved-poll']({poll: {id: 'p'}, user}), /does not exist/);
  await assert.rejects(run['send-saved-checklist']({checklist: {id: 'c'}, account: {id: 7}, user}), /does not exist/);
});

test('sends test polls and test checklists from the settings page', async () => {
  const {app, settings: store} = await startApp(settings());
  const homey = {app};
  const pollBody = {...poll, chatId: 7};
  const checklistBody = {...checklist, chatId: 7, accountId: 7};
  await api.sendTestPoll({homey, body: pollBody});
  await api.sendTestChecklist({homey, body: checklistBody});
  assert.deepEqual(requests.map(({method}) => method), ['sendPoll', 'sendChecklist']);
  assert.equal(store.polls, undefined, 'a test poll must not start Flows');

  requests.length = 0;
  for (const changes of [{chatId: 99}, {question: 1}, {options: ['A']}, {options: 'A;B'}, {multiple: 'yes'}, {disable_notification: undefined}]) {
    await assert.rejects(api.sendTestPoll({homey, body: {...pollBody, ...changes}}), /registered|invalid|2 to 12/);
  }
  for (const changes of [{chatId: 99}, {title: null}, {tasks: []}, {tasks: [1]}, {accountId: undefined}, {accountId: 99}]) {
    await assert.rejects(api.sendTestChecklist({homey, body: {...checklistBody, ...changes}}), /registered|invalid|1 to 30|connected/);
  }
  assert.equal(requests.length, 0);
});
