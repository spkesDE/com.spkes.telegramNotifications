import {FlowCardAction} from 'homey';
import {BL} from 'betterlogiclibrary';
import {TelegramNotifications} from '../../app';
import {addChatArgument, telegramRequest} from '../telegramRequest';

export default class SendMessage {
  constructor(app: TelegramNotifications, card: FlowCardAction, disableNotification?: boolean) {
    card.registerRunListener(async (args) => {
      await telegramRequest(app, async (api) => api.sendMessage(
        args.user.id,
        await BL.decode(args.message),
        app.createSendOptions({topic: args.user.topic, disableNotification, includeTextFormatting: true})
      ), args.user.id);
    });
    addChatArgument(app, card);
  }
}
