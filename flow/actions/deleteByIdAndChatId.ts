import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {telegramRequest} from '../telegramRequest';

export default class DeleteByIdAndChatId {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      await telegramRequest(app, (api) => api.deleteMessage(args.chatId, args.id));
    });
  }
}
