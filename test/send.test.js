const assert = require('node:assert/strict');
const http = require('node:http');
const {after, before, beforeEach, test} = require('node:test');
const {Readable} = require('node:stream');
const {
  api, cards, failures, pressButton, requests, resetTelegram, savedChat, startApp, TOKEN, user, waitFor
} = require('./support');

const topicUser = {...user, topic: 3};
const settings = () => ({'bot-token': TOKEN, chats: [savedChat]});
const lastRequest = () => requests.at(-1);

let server;
let baseUrl;

before(async () => {
  server = http.createServer((request, response) => {
    response.statusCode = request.url === '/ok' ? 200 : 404;
    response.end(request.method === 'HEAD' ? undefined : 'FROM URL');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(resetTelegram);

async function readFile(file) {
  const raw = await file.toRaw();
  const chunks = [];
  for await (const chunk of raw instanceof Uint8Array ? [raw] : raw) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString();
}

/** Arguments that make each card send something, in the form that Homey uses. */
function createArguments(id) {
  const values = {
    message: 'Text', title: 'T', tasks: 'A', question: {id: 'q'}, options: 'A;B', url: `${baseUrl}/ok`, imageUrl: undefined,
    latitude: '1.5', longitude: '2.5', location: '1.5, 2.5', user, account: {id: 7}, seconds: 1, id: 5, chatId: 7, emoji: '👍',
    poll: {id: 'p'}, checklist: {id: 'c'}
  };
  const args = Object.fromEntries((cards.actions[id].args ?? []).map(({name}) => [name, values[name]]));
  if (id === 'send-poll') args.question = 'Question?';
  if (id === 'send-notification-with-chat-id') args.user = '7';
  if (cards.actions[id].droptoken) args.droptoken = {getStream: async () => Readable.from([Buffer.from('JPEG')])};
  return args;
}

test('each action card shows an error if the bot does not run', async () => {
  const {run} = await startApp({
    chats: [savedChat],
    questionList: [{UUID: 'q', question: 'Q', buttons: ['a']}],
    customIdMessages: [{message_id: 1, chat_id: 7, customId: 5}],
    polls: [{pollId: 'p', chatId: 7, messageId: 1, question: 'Q', options: ['A', 'B'], customId: 5}],
    businessConnections: [{id: 'c', userId: 7, name: 'Julian'}],
    pollTemplates: [{UUID: 'p', question: 'Q', options: ['A', 'B'], multiple: false, disable_notification: false}],
    checklistTemplates: [{UUID: 'c', title: 'T', tasks: ['A'], disable_notification: false}]
  });
  for (const id of Object.keys(cards.actions)) {
    await assert.rejects(run[id](createArguments(id)), /bot is not running/, id);
  }
});

test('sends messages with topic, sound and formatting', async () => {
  const {run} = await startApp({...settings(), markdown: 'HTML'});
  await run.sendNotification({user: topicUser, message: 'Hi'});
  assert.equal(lastRequest().method, 'sendMessage');
  const {chat_id, text, message_thread_id, parse_mode, disable_notification} = lastRequest().payload;
  assert.deepEqual([chat_id, text, message_thread_id, parse_mode, disable_notification], [7, 'Hi', 3, 'HTML', undefined]);

  await run['send-message-silent']({user, message: 'Hi'});
  assert.equal(lastRequest().payload.disable_notification, true);

  await run['send-notification-with-chat-id']({user: '7', message: 'Hi'});
  assert.equal(lastRequest().payload.chat_id, 7);
  await assert.rejects(run['send-notification-with-chat-id']({user: '8', message: 'Hi'}), /registered/);
});

test('sends images and videos from a URL', async () => {
  const {run} = await startApp(settings());
  for (const [id, method, caption] of [
    ['send-a-image', 'sendPhoto'], ['send-a-image-with-message', 'sendPhoto', 'Text'],
    ['send-a-video', 'sendVideo'], ['send-a-video-with-message', 'sendVideo', 'Text']
  ]) {
    await run[id]({...createArguments(id), user: topicUser, disable_notification: true});
    const {method: usedMethod, payload} = lastRequest();
    assert.equal(usedMethod, method, id);
    assert.equal(payload.caption, caption, id);
    assert.equal(payload.message_thread_id, 3);
    assert.equal(payload.disable_notification, true);
    assert.equal(await readFile(payload.photo ?? payload.video), 'FROM URL');
    await assert.rejects(run[id]({...createArguments(id), url: 'ftp://x'}), /Invalid media URL/);
  }
});

test('sends images from a Flow tag, with the URLs as fallback', async () => {
  const {run} = await startApp(settings());
  const broken = [
    async () => { throw new Error('no stream'); },
    async () => Readable.from([]),
    async () => new Readable({read() { this.destroy(new Error('stopped')); }})
  ];
  for (const id of ['send-a-image-with-tag', 'send-a-image-with-message-and-tag']) {
    await run[id](createArguments(id));
    assert.equal(await readFile(lastRequest().payload.photo), 'JPEG');
    assert.equal(lastRequest().payload.caption, id.includes('message') ? 'Text' : undefined);

    for (const getStream of broken) {
      for (const urls of [{localUrl: `${baseUrl}/ok`}, {localUrl: `${baseUrl}/no`, cloudUrl: `${baseUrl}/ok`}]) {
        await run[id]({...createArguments(id), droptoken: {getStream, ...urls}});
        assert.equal(await readFile(lastRequest().payload.photo), 'FROM URL');
      }
    }
    const missing = {getStream: broken[0], localUrl: null, cloudUrl: `${baseUrl}/no`};
    await assert.rejects(run[id]({...createArguments(id), droptoken: missing}), /not available/);
  }
});

test('sends locations and rejects invalid ones', async () => {
  const {run} = await startApp(settings());
  await run['send-location']({user, latitude: '40.7', longitude: '-74'});
  assert.deepEqual([lastRequest().payload.latitude, lastRequest().payload.longitude], [40.7, -74]);
  await run['send-location-as-one']({user, location: '40.7, -74'});
  assert.deepEqual([lastRequest().payload.latitude, lastRequest().payload.longitude], [40.7, -74]);
  await assert.rejects(run['send-location']({user, latitude: '', longitude: ''}), /Invalid location/);
  await assert.rejects(run['send-location-as-one']({user, location: 'home'}), /Invalid location/);
});

test('unregisters a chat that blocked the bot', async () => {
  const store = settings();
  const {run, errors} = await startApp(store);
  failures.sendMessage = {code: 403, description: 'Forbidden: bot was blocked by the user'};
  await run.sendNotification({user, message: 'Hi'});
  assert.deepEqual(store.chats, []);
  assert.deepEqual(errors, []);
  await assert.rejects(run['send-message-return-id']({user, message: 'Hi'}), /blocked/);
});

test('logs other Telegram errors once and shows them in the Flow', async () => {
  const store = settings();
  const {run, errors} = await startApp({...store, questionList: [{UUID: 'q', question: 'Q', buttons: ['a']}]});
  failures.sendMessage = {code: 400, description: 'Bad Request: x'};
  await assert.rejects(run.sendNotification({user, message: 'Hi'}), /Bad Request/);
  await assert.rejects(run['send-a-question']({user, question: {id: 'q'}}), /Bad Request/);
  assert.equal(errors.length, 2);
  assert.equal(store.chats.length, 1);
});

test('edits the latest message with a custom ID, also after a restart', async () => {
  const store = settings();
  let {run} = await startApp(store);
  await run['send-message-with-custom-id']({user, message: 'a', id: 'wash'});
  const {id} = await run['send-message-with-custom-id']({user, message: 'b', id: 'wash'});

  ({run} = await startApp(store));
  await run['edit-message-with-custom-id']({id: 'wash', message: 'done'});
  assert.deepEqual(requests.map(({method, payload}) => [method, payload.message_id]), [['editMessageText', id]]);
  await assert.rejects(run['edit-message-with-custom-id']({id: 'other', message: 'x'}), /No message/);
});

test('edits captions and ignores unchanged messages', async () => {
  const {run} = await startApp(settings());
  const edit = () => run['edit-message-with-id-and-chatId']({id: 5, chatId: 7, message: 'x'});
  failures.editMessageText = {code: 400, description: 'Bad Request: there is no text in the message to edit'};
  await edit();
  assert.equal(lastRequest().payload.caption, 'x');
  failures.editMessageText.description = 'Bad Request: message is not modified';
  await edit();
  failures.editMessageText.description = 'Bad Request: message to edit not found';
  await assert.rejects(edit(), /not found/);
});

test('deletes messages by custom ID and forgets those that Telegram cannot delete', async () => {
  const store = {...settings(), customIdMessages: [
    {message_id: 1, chat_id: 7, customId: 'a'}, {message_id: 2, chat_id: 7, customId: 'b'}
  ]};
  const {app, run} = await startApp(store);
  await run['delete-message-with-customId']({id: 'a'});
  assert.deepEqual(store.customIdMessages.map(({customId}) => customId), ['b']);
  failures.deleteMessage = {code: 400, description: "Bad Request: message can't be deleted"};
  await assert.rejects(run['delete-message-with-customId']({id: 'b'}));
  assert.deepEqual(store.customIdMessages, []);

  for (let i = 0; i < 205; i++) {
    app.data.addCustomIdMessage({message_id: i, chat_id: 7, customId: 'z'});
  }
  assert.equal(store.customIdMessages.length, 200);
  assert.equal(store.customIdMessages[0].message_id, 5);
});

test('asks a question and waits for the answer', async () => {
  const question = {UUID: 'q', question: 'Q', buttons: ['Yes', 'No'], buttonStyles: ['danger', '']};
  const {app, run, triggers, update} = await startApp({...settings(), questionList: [question]});
  const answer = run['ask-question']({question: {id: 'q'}, user, seconds: 45});
  await waitFor(() => app.pendingAnswers.size === 1);
  const buttons = lastRequest().payload.reply_markup.inline_keyboard.flat();
  assert.deepEqual(buttons.map(({text, style}) => [text, style]), [['Yes', 'danger'], ['No', undefined]]);

  const messageId = Number([...app.pendingAnswers.keys()][0].split(':')[1]);
  await update(pressButton('q.0', messageId));
  assert.equal((await answer).answer, 'Yes');
  assert.equal(triggers('receive-question-answer').length, 1);

  await assert.rejects(run['ask-question']({question: {id: 'q'}, user, seconds: 1}), /No answer/);
  assert.equal(app.pendingAnswers.size, 0);
});

test('sends a test question from the settings page', async () => {
  const {app, triggers, update} = await startApp(settings());
  const body = {chatId: 7, question: 'Hi', buttons: ['A', 'B'], buttonStyles: ['danger', ''], columns: 1};
  const send = (changes) => api.sendTestQuestion({homey: {app}, body: changes && {...body, ...changes}});
  await send({});
  const rows = lastRequest().payload.reply_markup.inline_keyboard;
  assert.deepEqual(rows.map(([button]) => button.callback_data), ['ignore-me.0', 'ignore-me.1']);

  for (const changes of [
    undefined, {chatId: 99}, {chatId: '7'}, {question: 1}, {buttons: [1]}, {buttonStyles: null}, {columns: 0}
  ]) {
    await assert.rejects(send(changes), /not registered|invalid/);
  }
  requests.length = 0;
  await update(pressButton('ignore-me.0'));
  assert.deepEqual(requests.map(({method}) => method), ['answerCallbackQuery']);
  assert.equal(triggers('receive-question-answer').length, 0);
});
