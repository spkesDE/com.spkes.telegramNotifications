import {FlowCardAction} from 'homey';
import {BL} from 'betterlogiclibrary';
import {TelegramNotifications} from '../../app';
import {addChatArgument, telegramRequest} from '../telegramRequest';

export default class SendMessageWithId {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const message = await telegramRequest(app, async (api) => api.sendMessage(
        args.user.id,
        await BL.decode(args.message),
        app.createSendOptions({topic: args.user.topic, includeTextFormatting: true})
      ), args.user.id);
      // Without a message there is no ID for the Flow.
      if (message === undefined) {
        throw new Error('The chat blocked the bot');
      }
      if (args.id) {
        app.data.addCustomIdMessage({message_id: message.message_id, chat_id: message.chat.id, customId: args.id});
      }
      return {id: message.message_id, chatId: message.chat.id};
    });
    addChatArgument(app, card);
  }
}
