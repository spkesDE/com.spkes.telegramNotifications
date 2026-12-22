import {TelegramNotifications} from './app';
import SendChecklist from './flow/actions/sendChecklist';
import SendPoll from './flow/actions/sendPoll';
import Question from './question';

type Request = { homey: { app: TelegramNotifications }, body: Record<string, unknown> | undefined };

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string');

function getChatId({homey, body}: Request): number {
  const chatId = body?.chatId;
  if (typeof chatId !== 'number' || !homey.app.data.isRegisteredChat(chatId)) {
    throw new Error('The chat is not registered');
  }
  return chatId;
}

function checkSent(message: unknown) {
  if (message === undefined) {
    throw new Error('The chat blocked the bot');
  }
}

/** The settings page sends tests with these functions, also if the content is not saved. */
module.exports = {
  /** The buttons do not start Flows. */
  async sendTestQuestion(request: Request) {
    const chatId = getChatId(request);
    const {question, buttons, buttonStyles, columns} = request.body ?? {};
    if (typeof question !== 'string' || !isStringArray(buttons) || !isStringArray(buttonStyles)
      || typeof columns !== 'number' || columns < 1 || columns > 4) {
      throw new Error('The question is invalid');
    }
    checkSent(await Question.createMessage(
      {...new Question(), UUID: Question.TEST_ID, question, buttons, buttonStyles: buttonStyles as Question['buttonStyles'], columns},
      request.homey.app,
      chatId
    ));
  },

  /** The poll is not remembered, so its answers do not start Flows. */
  async sendTestPoll(request: Request) {
    const chatId = getChatId(request);
    const {question, options, multiple, disable_notification} = request.body ?? {};
    if (typeof question !== 'string' || !isStringArray(options)
      || typeof multiple !== 'boolean' || typeof disable_notification !== 'boolean') {
      throw new Error('The poll is invalid');
    }
    checkSent(await SendPoll.send(request.homey.app, {question, options, multiple, disable_notification}, chatId));
  },

  async sendTestChecklist(request: Request) {
    const chatId = getChatId(request);
    const {title, tasks, disable_notification, accountId} = request.body ?? {};
    if (typeof title !== 'string' || !isStringArray(tasks)
      || typeof disable_notification !== 'boolean' || typeof accountId !== 'number') {
      throw new Error('The checklist is invalid');
    }
    await SendChecklist.send(request.homey.app, {title, tasks, disable_notification}, accountId, chatId);
  }
};
