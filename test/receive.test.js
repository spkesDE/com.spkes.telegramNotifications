const assert = require('node:assert/strict');
const {PassThrough} = require('node:stream');
const {beforeEach, test} = require('node:test');
const {
  chat, from, message, requests, resetTelegram, savedChat, startApp, stranger, TOKEN, user
} = require('./support');

const settings = () => ({'bot-token': TOKEN, chats: [savedChat]});

beforeEach(resetTelegram);

test('asks Telegram for all updates that the triggers need', async () => {
  const {app} = await startApp(settings());
  for (const type of ['message_reaction', 'poll_answer', 'business_connection', 'business_message', 'callback_query']) {
    assert(app.bot.startOptions.allowed_updates.includes(type), type);
  }
});

test('receives commands from registered chats', async () => {
  const {run, triggers, update} = await startApp(settings());
  for (const text of ['/light livingroom on', '/Light@mybot x', '/light@other x', 'hello /light', '/light']) {
    await update({message: message({text})});
  }
  await update({message: message({text: '/light'}, stranger)});
  const commands = triggers('receive-command');
  assert.deepEqual(commands.map(({tokens}) => tokens.arguments), ['livingroom on', 'x', '']);
  assert(await run['receive-command']({command: ' /Light'}, commands[0].state));
  assert(!await run['receive-command']({command: 'lights'}, commands[0].state));
  assert.equal(triggers('receiveMessage').length, 6);
});

test('receives locations and live locations', async () => {
  const {triggers, update} = await startApp(settings());
  await update({message: message({location: {latitude: 1.5, longitude: 2.5}})});
  await update({edited_message: message({location: {latitude: 3, longitude: 4, live_period: 60}})});
  await update({edited_message: message({location: {latitude: 3, longitude: 4}})});
  assert.deepEqual(triggers('receive-location').map(({tokens}) => [tokens.latitude, tokens.live]), [[1.5, false], [3, true]]);
});

test('receives photos and keeps the latest images', async () => {
  const {images, triggers, update} = await startApp(settings());
  for (let i = 0; i < 11; i++) {
    await update({message: message({photo: [{file_id: 'small'}, {file_id: 'big'}], caption: 'c'})});
  }
  await update({message: message({photo: [{file_id: 'small'}]}, stranger)});
  assert.equal(triggers('receive-photo').length, 11);
  assert.equal(images.filter(({unregistered}) => unregistered).length, 1);

  const target = new PassThrough();
  const content = new Promise((resolve) => target.on('data', (data) => resolve(data.toString())));
  await images[5].source(target);
  assert.equal(await content, 'JPEG');
  assert.equal(requests.at(-1).payload.file_id, 'big');
});

test('sends and receives reactions', async () => {
  const {run, triggers, update} = await startApp({
    ...settings(), customIdMessages: [{message_id: 50, chat_id: 7, customId: 'alarm'}]
  });
  const emojis = (list) => list.map((emoji) => ({type: 'emoji', emoji}));
  const react = (before, after, reactionChat = chat) => update({message_reaction: {
    chat: reactionChat, message_id: 50, user: from, date: 1, old_reaction: emojis(before), new_reaction: emojis(after)
  }});
  await react([], ['👍']);
  await react(['👍'], ['👍', '🔥']);
  await react(['👍'], []);
  await react([], ['👍'], stranger);
  const reactions = triggers('receive-reaction');
  assert.deepEqual(reactions.map(({tokens}) => tokens.emoji), ['👍', '🔥']);
  assert.equal(reactions[0].tokens.customId, 'alarm');
  assert(await run['receive-reaction']({emoji: 'any'}, reactions[0].state));
  assert(!await run['receive-reaction']({emoji: '🔥'}, reactions[0].state));

  await run['set-reaction']({chatId: 7, id: 50, emoji: '👍'});
  assert.deepEqual(requests.at(-1).payload, {chat_id: 7, message_id: 50, reaction: emojis(['👍'])});
});

test('sends polls, receives answers after a restart and stops polls', async () => {
  const store = {...settings(), chats: [savedChat, {chatId: -5, chatName: 'Channel', type: 3}]};
  let {run} = await startApp(store);
  await assert.rejects(run['send-poll']({question: 'Q', options: 'one;', user}), /2 to 12/);
  await run['send-poll']({question: 'Q?', options: ' A ; B;C;', user, multiple: true, id: 'food'});
  assert.equal(requests.at(-1).payload.is_anonymous, false);
  assert.deepEqual(store.polls[0].options, ['A', 'B', 'C']);
  await run['send-poll']({question: 'Q?', options: 'A;B', user: {id: -5}});
  assert.equal(requests.at(-1).payload.is_anonymous, true);

  const restarted = await startApp(store);
  ({run} = restarted);
  const answer = (pollId, options) => restarted.update({poll_answer: {poll_id: pollId, user: from, option_ids: options}});
  await answer(store.polls[0].pollId, [0, 2]);
  await answer(store.polls[0].pollId, []);
  await answer('unknown', [0]);
  assert.deepEqual(restarted.triggers('receive-poll-answer').map(({tokens}) => tokens.answer), ['A, C']);

  assert.deepEqual(await run['stop-poll']({id: 'food'}), {winner: 'A, B', votes: 3, result: 'A: 2, B: 2, C: 0'});
  await assert.rejects(run['stop-poll']({id: 'food'}), /No poll/);
  await assert.rejects(run['stop-poll']({id: ''}), /No poll/);
});

test('uses checklists only with the account of a registered user', async () => {
  const store = settings();
  const {run, triggers, update} = await startApp(store);
  const connect = (id, userId, enabled) => update({business_connection: {
    id, user: {id: userId, is_bot: false, first_name: 'Julian'}, user_chat_id: userId, date: 1, is_enabled: enabled
  }});
  await connect('stranger', 99, true);
  await connect('first', 7, true);
  await connect('second', 7, true);
  assert.deepEqual(store.businessConnections.map(({id}) => id), ['second']);

  await run['send-checklist']({title: 'T', tasks: 'Milk; Bread', account: {id: 7}, user});
  const {payload} = requests.at(-1);
  assert.equal(payload.business_connection_id, 'second');
  assert.deepEqual(payload.checklist.tasks, [{id: 1, text: 'Milk'}, {id: 2, text: 'Bread'}]);

  const markDone = (connection) => update({business_message: message({
    business_connection_id: connection,
    checklist_tasks_done: {
      checklist_message: {message_id: 1, date: 1, chat, checklist: {title: 'T', tasks: payload.checklist.tasks}},
      marked_as_done_task_ids: [2]
    }
  })});
  await markDone('second');
  await markDone('unknown');
  assert.deepEqual(triggers('receive-checklist-task').map(({tokens}) => [tokens.task, tokens.done]), [['Bread', true]]);

  await connect('second', 7, false);
  await assert.rejects(run['send-checklist']({title: 'T', tasks: 'a', account: {id: 7}, user}), /not connected/);
});
