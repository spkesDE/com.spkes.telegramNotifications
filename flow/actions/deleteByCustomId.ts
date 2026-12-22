import {FlowCardAction} from 'homey';
import {GrammyError} from 'grammy';
import {TelegramNotifications} from '../../app';

export default class DeleteByCustomId {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        return;
      }
      let lastError: unknown;
      for (const message of app.customIdMessages.filter(m => m.customId == args.id)) {
        app.debug(`Deleting message with Custom ID '${args.id}' in ${message.chat_id} with message_id ${message.message_id}`);
        try {
          await app.bot.api.deleteMessage(message.chat_id, message.message_id);
          app.removeCustomIdMessage(message);
        } catch (err) {
          app.error(err);
          lastError = err;
          // Telegram can never delete this message (already deleted or too old), so do not try again.
          if (err instanceof GrammyError && err.error_code === 400) {
            app.removeCustomIdMessage(message);
          }
        }
      }
      if (lastError) {
        throw lastError;
      }
    });
  }
}
