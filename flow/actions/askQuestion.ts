import {FlowCardAction} from 'homey';
import {QuestionAnswer, TelegramNotifications} from '../../app';
import Question from '../../question';
import Utils from '../../utils';

// Homey stops action cards after about 60 seconds.
const MAX_SECONDS = 50;

export default class AskQuestion {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const deadline = Date.now() + Math.min(args.seconds, MAX_SECONDS) * 1000;
      const question = app.getQuestion(args.question.id);
      if (question === undefined) {
        throw new Error('Question with UUID ' + args.question.id + ' not found');
      }
      const message = await Question.createMessage(question, app, args.user.id, {topic: args.user.topic});
      if (message === undefined) {
        throw new Error('The question was not delivered');
      }

      const key = `${message.chat.id}:${message.message_id}`;
      return new Promise<QuestionAnswer>((resolve, reject) => {
        const timeout = app.homey.setTimeout(() => {
          app.pendingAnswers.delete(key);
          reject(new Error('No answer in time'));
        }, Math.max(deadline - Date.now(), 0));
        app.pendingAnswers.set(key, (answer) => {
          app.homey.clearTimeout(timeout);
          app.pendingAnswers.delete(key);
          resolve(answer);
        });
      });
    });
    card.registerArgumentAutocompleteListener(
      'user', async (query) => Utils.chatAutocomplete(app.chats, query)
    );
    card.registerArgumentAutocompleteListener(
      'question', async (query) => Utils.questionAutocomplete(app.questions, query)
    );
  }
}
