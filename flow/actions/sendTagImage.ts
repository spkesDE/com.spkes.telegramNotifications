import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';
import {loadTagImage} from '../tagImage';

export default class SendTagImage {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        return;
      }
      try {
        await app.bot.api.sendPhoto(args.user.id, await loadTagImage(app, args.droptoken),
          app.createSendOptions({
            topic: args.user.topic,
            disableNotification: args.disable_notification ?? false
          })
        );
      } catch (err) {
        if (app.handleTelegramError(err, args.user.id)) {
          return;
        }
        app.error(err);
        throw err;
      }
    });
    card.registerArgumentAutocompleteListener(
      'user', async (query) => Utils.chatAutocomplete(app.chats, query)
    );
  }
}
