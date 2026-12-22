import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {BL} from 'betterlogiclibrary';

export default class EditById {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      try {
        await app.editMessage(args.chatId, args.id, await BL.decode(args.message));
      } catch (err) {
        app.error(err);
        throw err;
      }
    });
  }
}
