import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';
import {BL} from 'betterlogiclibrary';

export default class SendMessageWithId {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        throw new Error('Bot has failed to initialize');
      }
      try {
        const response = await app.bot.api.sendMessage(args.user.id, await BL.decode(args.message),
          app.createSendOptions({
            topic: args.user.topic,
            includeTextFormatting: true
          })
        );
        if (args.id) {
          app.addCustomIdMessage({
            message_id: response.message_id,
            chat_id: response.chat.id,
            customId: args.id
          });
        }
        return {id: response.message_id, chatId: response.chat.id};
      } catch (err) {
        // Always throw: without a message there is no ID for the flow.
        if (!app.handleTelegramError(err, args.user.id)) {
          app.error(err);
        }
        throw err;
      }
    });
    card.registerArgumentAutocompleteListener(
      'user', async (query) => Utils.chatAutocomplete(app.chats, query)
    );
  }
}
