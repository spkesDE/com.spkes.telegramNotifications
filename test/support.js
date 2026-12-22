// Simulates Homey and Telegram, so that the tests run the compiled app without a network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const https = require('node:https');
const Module = require('node:module');
const path = require('node:path');
const {PassThrough} = require('node:stream');
const grammy = require('grammy');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(ROOT, '.test-build');

/** Requests to Telegram as {method, payload, token}. */
const requests = [];
/** Telegram errors by method: {code, description}. */
const failures = {};
let nextId = 100;

const responses = {
  getMe: () => ({id: 1, is_bot: true, username: 'MyBot', first_name: 'Bot'}),
  getMyCommands: () => [],
  getFile: () => ({file_id: 'f', file_path: 'photos/x.jpg'}),
  sendPoll: (payload) => ({...sentMessage(payload), poll: {id: `poll${nextId}`, question: payload.question}}),
  stopPoll: () => ({
    options: [{text: 'A', voter_count: 2}, {text: 'B', voter_count: 2}, {text: 'C', voter_count: 0}],
    total_voter_count: 3
  })
};

function sentMessage(payload) {
  return {message_id: ++nextId, chat: {id: payload.chat_id}};
}

class Bot extends grammy.Bot {
  constructor(token) {
    super(token);
    this.api.config.use(async (previous, method, payload) => {
      requests.push({method, payload, token});
      if (failures[method]) {
        return {ok: false, error_code: failures[method].code, description: failures[method].description};
      }
      const response = responses[method] ?? (method.startsWith('send') ? sentMessage : () => true);
      return {ok: true, result: response(payload)};
    });
  }

  async start(options) {
    this.startOptions = options;
  }

  async stop() {
    this.stopped = true;
  }
}

function downloadPhoto(url, callback) {
  const stream = new PassThrough();
  stream.statusCode = 200;
  setImmediate(() => {
    callback(stream);
    stream.end('JPEG');
  });
  return {on() { return this; }};
}

const mocks = {
  homey: {App: class {}},
  grammy: {...grammy, Bot},
  https: {...https, get: downloadPhoto},
  // The real one waits a second between two messages to the same chat.
  '@grammyjs/transformer-throttler': {apiThrottler: () => (previous, method, payload, signal) => previous(method, payload, signal)}
};
const load = Module._load;
Module._load = (request, ...rest) => mocks[request] ?? load(request, ...rest);

const App = require(path.join(BUILD, 'app.js'));
const api = require(path.join(BUILD, 'api.js'));

function readCards(type) {
  const folder = path.join(ROOT, '.homeycompose', 'flow', type);
  return Object.fromEntries(fs.readdirSync(folder).map((file) => [
    path.basename(file, '.json'), JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'))
  ]));
}

const cards = {actions: readCards('actions'), triggers: readCards('triggers')};
const TOKEN = 'A'.repeat(45);

/** Starts the app with these settings. The settings object shows later changes. */
async function startApp(settings) {
  const settingListeners = [];
  const run = {};
  const triggered = [];
  const errors = [];
  const images = [];

  const getCard = (type) => (id) => {
    assert(cards[type][id], `The card ${id} is not in .homeycompose`);
    return {
      registerRunListener: (listener) => { run[id] = listener; },
      registerArgumentAutocompleteListener() {},
      async trigger(tokens, state) {
        for (const {name, type: tokenType} of cards[type][id].tokens ?? []) {
          assert.notEqual(tokens[name], undefined, `${id} has no value for the token ${name}`);
          if (tokenType !== 'image') {
            assert.equal(typeof tokens[name], tokenType, `${id} has a wrong type for the token ${name}`);
          }
        }
        triggered.push({id, tokens, state});
      }
    };
  };

  const app = new App();
  app.homey = {
    log() {},
    error: (error) => errors.push(error),
    __: (key) => key,
    // Faster than real time, so that the tests do not wait long.
    setTimeout: (callback, ms) => setTimeout(callback, ms / 20),
    clearTimeout,
    api: {realtime() {}},
    cloud: {getHomeyId: async () => 'test'},
    images: {
      async createImage() {
        const image = {
          setStream(source) { this.source = source; },
          async unregister() { this.unregistered = true; }
        };
        images.push(image);
        return image;
      }
    },
    flow: {getTriggerCard: getCard('triggers'), getActionCard: getCard('actions')},
    settings: {
      get: (key) => key in settings ? structuredClone(settings[key]) : null,
      set(key, value) {
        settings[key] = structuredClone(value);
        settingListeners.forEach((listener) => listener(key));
      },
      on: (event, listener) => settingListeners.push(listener)
    }
  };
  await app.onInit();
  requests.length = 0;
  return {
    app, run, errors, images, settings,
    triggers: (id) => triggered.filter((entry) => entry.id === id),
    update: (update) => app.bot.handleUpdate({update_id: ++nextId, ...update})
  };
}

const chat = {id: 7, type: 'private', first_name: 'Julian'};
const stranger = {id: 99, type: 'private', first_name: 'Stranger'};
const from = {id: 7, is_bot: false, first_name: 'Julian'};
const savedChat = {chatId: 7, chatName: 'Julian', type: 0};
const user = {id: 7, name: 'Julian'};

const message = (content, messageChat = chat) => ({message_id: ++nextId, date: 1, chat: messageChat, from, ...content});
const pressButton = (data, messageId = 5) => ({
  callback_query: {id: '1', from, chat_instance: '1', data, message: {message_id: messageId, date: 1, chat}}
});

async function waitFor(condition) {
  const end = Date.now() + 5000;
  while (!condition()) {
    assert(Date.now() < end, 'The condition was not met in time');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

function resetTelegram() {
  requests.length = 0;
  Object.keys(failures).forEach((method) => delete failures[method]);
}

module.exports = {
  api, cards, chat, failures, from, message, pressButton, requests, resetTelegram, savedChat, startApp, stranger,
  TOKEN, user, waitFor
};
