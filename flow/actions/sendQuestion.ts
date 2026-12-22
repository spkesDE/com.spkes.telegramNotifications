import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import Question from '../../question';
import Utils from '../../utils';
import {BL} from 'betterlogiclibrary';
import {addChatArgument} from '../telegramRequest';

export default class SendQuestion {

  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const question = app.data.getQuestion(args.question.id);
      if (question === undefined) {
        throw new Error('Question with UUID ' + args.question.id + ' not found');
      }
      await Question.createMessage(question, app, args.user.id, {
        messageOverride: args.message ? await BL.decode(args.message) ?? undefined : undefined,
        customId: args.id ?? undefined,
        image: args.imageUrl ?? undefined,
        topic: args.user.topic ?? undefined,
      });
    });
    addChatArgument(app, card);
    card.registerArgumentAutocompleteListener(
      'question', async (query) => Utils.questionAutocomplete(app.data.questions, query)
    );
  }
}
