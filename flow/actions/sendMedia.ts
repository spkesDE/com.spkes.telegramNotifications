import {FlowCardAction} from 'homey';
import {InputFile} from 'grammy';
import {BL} from 'betterlogiclibrary';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';
import {loadTagImage} from '../tagImage';
import {addChatArgument, telegramRequest} from '../telegramRequest';

/** All cards that send an image or a video, from a URL or a Flow tag, with or without a message. */
export default class SendMedia {
  constructor(app: TelegramNotifications, card: FlowCardAction, type: 'photo' | 'video') {
    card.registerRunListener(async (args) => {
      await telegramRequest(app, async (api) => {
        const hasMessage = args.message !== undefined;
        const options = {
          ...(hasMessage && {caption: await BL.decode(args.message)}),
          ...app.createSendOptions({
            topic: args.user.topic,
            disableNotification: args.disable_notification ?? false,
            includeTextFormatting: hasMessage
          })
        };
        const file = args.url === undefined
          ? await loadTagImage(app, args.droptoken)
          : new InputFile({url: Utils.ensureValidRemoteUrl(args.url)}, '');
        return type === 'photo'
          ? api.sendPhoto(args.user.id, file, options)
          : api.sendVideo(args.user.id, file, options);
      }, args.user.id);
    });
    addChatArgument(app, card);
  }
}
