import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {addChatArgument, telegramRequest} from '../telegramRequest';

export default class DeleteById {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      await telegramRequest(app, (api) => api.deleteMessage(args.user.id, args.id));
    });
    addChatArgument(app, card);
  }
}
