import {FlowCardAction} from 'homey';
import {BL} from 'betterlogiclibrary';
import {TelegramNotifications} from '../../app';
import {telegramRequest} from '../telegramRequest';

export default class SendMessageById {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const chatId = parseInt(args.user);
      if (!chatId) {
        throw new Error('User ID is required');
      }
      if (!app.data.isRegisteredChat(chatId)) {
        throw new Error('User ID is not found as a registered chat. Please register the chat first.');
      }
      await telegramRequest(app, async (api) => api.sendMessage(
        chatId, await BL.decode(args.message), app.createSendOptions({includeTextFormatting: true})
      ), chatId);
    });
  }
}
