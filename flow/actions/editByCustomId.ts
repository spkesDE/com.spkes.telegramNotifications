import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {BL} from 'betterlogiclibrary';

export default class EditByCustomId {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      // Later messages overwrite earlier ones, so only the latest message per chat stays.
      const latestPerChat = new Map(
        app.data.customIdMessages.filter(m => m.customId == args.id).map(m => [m.chat_id, m])
      );
      if (latestPerChat.size === 0) {
        throw new Error(`No message with custom ID '${args.id}' found`);
      }
      const text = await BL.decode(args.message);
      let lastError: unknown;
      for (const message of latestPerChat.values()) {
        try {
          await app.editMessage(message.chat_id, message.message_id, text);
        } catch (err) {
          app.error(err);
          lastError = err;
        }
      }
      if (lastError) {
        throw lastError;
      }
    });
  }
}
