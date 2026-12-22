import {FlowCardAction} from 'homey';
import {BL} from 'betterlogiclibrary';
import {TelegramNotifications} from '../../app';
import {telegramRequest} from '../telegramRequest';

export default class EditById {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      await telegramRequest(app, async () => app.editMessage(args.chatId, args.id, await BL.decode(args.message)));
    });
  }
}
