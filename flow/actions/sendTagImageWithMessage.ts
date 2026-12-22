import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';
import {BL} from 'betterlogiclibrary';
import {loadTagImage} from '../tagImage';

export default class SendTagImageWithMessage {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        return;
      }
      try {
        await app.bot.api.sendPhoto(args.user.id, await loadTagImage(app, args.droptoken),
          {
            caption: await BL.decode(args.message),
            ...app.createSendOptions({
              topic: args.user.topic,
              disableNotification: args.disable_notification ?? false,
              includeTextFormatting: true
            })
          }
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
