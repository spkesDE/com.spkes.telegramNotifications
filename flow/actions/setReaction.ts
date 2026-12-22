import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';

export default class SetReaction {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        throw new Error('Bot has failed to initialize');
      }
      try {
        await app.bot.api.setMessageReaction(args.chatId, args.id, [{type: 'emoji', emoji: args.emoji}]);
      } catch (err) {
        app.error(err);
        throw err;
      }
    });
  }
}
