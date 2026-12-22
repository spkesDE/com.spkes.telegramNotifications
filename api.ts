import {TelegramNotifications} from './app';
import Question from './question';

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string');

module.exports = {
  /** Sends a question from the settings page, also if it is not saved. The buttons do not start Flows. */
  async sendTestQuestion({homey, body}: { homey: { app: TelegramNotifications }, body: Record<string, unknown> | undefined }) {
    const {chatId, question, buttons, buttonStyles, columns} = body ?? {};
    const app = homey.app;
    if (typeof chatId !== 'number' || !app.data.isRegisteredChat(chatId)) {
      throw new Error('The chat is not registered');
    }
    if (typeof question !== 'string' || !isStringArray(buttons) || !isStringArray(buttonStyles)
      || typeof columns !== 'number' || columns < 1 || columns > 4) {
      throw new Error('The question is invalid');
    }
    const message = await Question.createMessage(
      {...new Question(), UUID: Question.TEST_ID, question, buttons, buttonStyles: buttonStyles as Question['buttonStyles'], columns},
      app,
      chatId
    );
    if (message === undefined) {
      throw new Error('The chat blocked the bot');
    }
  }
};
