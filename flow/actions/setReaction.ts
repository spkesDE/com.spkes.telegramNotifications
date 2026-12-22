import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {telegramRequest} from '../telegramRequest';

export default class SetReaction {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      await telegramRequest(app, (api) => api.setMessageReaction(args.chatId, args.id, [{type: 'emoji', emoji: args.emoji}]));
    });
  }
}
