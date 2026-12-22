import {FlowCardAction} from 'homey';
import {GrammyError} from 'grammy';
import {TelegramNotifications} from '../../app';

export default class DeleteByCustomId {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const api = app.telegram;
      let lastError: unknown;
      for (const message of app.data.customIdMessages.filter(m => m.customId == args.id)) {
        try {
          await api.deleteMessage(message.chat_id, message.message_id);
          app.data.removeCustomIdMessage(message);
        } catch (err) {
          app.error(err);
          lastError = err;
          // Telegram can never delete this message (already deleted or too old), so do not try again.
          if (err instanceof GrammyError && err.error_code === 400) {
            app.data.removeCustomIdMessage(message);
          }
        }
      }
      if (lastError) {
        throw lastError;
      }
    });
  }
}
