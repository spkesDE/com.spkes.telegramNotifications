const assert = require('node:assert/strict');
const {beforeEach, test} = require('node:test');
const {chat, message, pressButton, requests, resetTelegram, savedChat, startApp, TOKEN, waitFor} = require('./support');

const question = {UUID: 'q', question: 'Q', buttons: ['a']};
const oldSettings = () => ({
  'bot-token': TOKEN,
  users: '[{"userId":7,"chatName":"Julian","type":0}]',
  questions: JSON.stringify([question]),
  logs: '[]'
});

beforeEach(resetTelegram);

test('copies the 2.X settings and keeps the old values', async () => {
  const settings = oldSettings();
  const {app} = await startApp(settings);
  assert.deepEqual(settings.chats, [savedChat]);
  assert.deepEqual(settings.questionList, [question]);
  assert(Array.isArray(settings.logEntries));

  app.homey.settings.set('chats', [savedChat, {chatId: 8, chatName: 'New', type: 0}]);
  assert.equal(app.data.chats.length, 2);
  const {users, questions, logs} = oldSettings();
  assert.deepEqual([settings.users, settings.questions, settings.logs], [users, questions, logs]);

  const second = await startApp(settings);
  assert.equal(second.app.data.chats.length, 2, 'the second start must not copy again');
});

test('starts with invalid 2.X settings', async () => {
  const settings = {'bot-token': TOKEN, users: '{broken', questions: [question]};
  const {app} = await startApp(settings);
  assert.equal(settings.users, '{broken');
  assert.deepEqual(app.data.chats, []);
  assert.deepEqual(app.data.questions, [question]);
});

test('ignores a list setting that is not a list', async () => {
  const {app} = await startApp({'bot-token': TOKEN, chats: [savedChat]});
  app.homey.settings.set('chats', '{broken');
  assert.deepEqual(app.data.chats, [savedChat]);
});

test('adds the default questions only to an empty list', async () => {
  const settings = {'bot-token': TOKEN, questionList: []};
  await startApp(settings);
  assert(settings.questionList.length > 0);
});

test('uses changed settings at once', async () => {
  const {app} = await startApp({'bot-token': TOKEN});
  app.homey.settings.set('markdown', 'HTML');
  app.homey.settings.set('disableWebPagePreview', true);
  assert.deepEqual(app.createSendOptions({includeTextFormatting: true}),
    {parse_mode: 'HTML', link_preview_options: {is_disabled: true}});
  app.homey.settings.set('markdown', 'none');
  assert.equal(app.markdown, undefined);
});

test('keeps the latest 100 log entries', async () => {
  const settings = {'bot-token': TOKEN};
  const {app} = await startApp(settings);
  for (let i = 0; i < 120; i++) {
    app.log(`entry ${i}`);
  }
  assert.equal(settings.logEntries.length, 100);
  assert.equal(settings.logEntries[0].message, 'entry 119');
});

test('handles updates once after a token change', async () => {
  const {app, triggers, update} = await startApp({'bot-token': TOKEN, chats: [savedChat], questionList: [question]});
  const oldBot = app.bot;
  const newToken = 'B'.repeat(45);
  app.homey.settings.set('bot-token', newToken);
  await waitFor(() => app.bot?.startOptions);
  assert(oldBot.stopped);

  requests.length = 0;
  await update({message: message({text: 'hi'}, chat)});
  await update(pressButton('q.0'));
  assert.equal(triggers('receiveMessage').length, 1);
  assert.equal(triggers('receive-question-answer').length, 1);
  assert(requests.length > 0 && requests.every(({token}) => token === newToken));
});
