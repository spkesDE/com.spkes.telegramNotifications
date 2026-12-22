import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import Chat from '../../chat';
import Utils from '../../utils';
import {BL} from 'betterlogiclibrary';

export default class SendPoll {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        throw new Error('Bot has failed to initialize');
      }
      const options = Utils.splitList(await BL.decode(args.options));
      if (options.length < 2 || options.length > 12) {
        throw new Error('A poll needs 2 to 12 options, separated by a semicolon');
      }
      const isChannel = app.chats.find(c => c.chatId === args.user.id)?.type === Chat.TYPE_CHANNEL;
      try {
        const message = await app.bot.api.sendPoll(args.user.id, await BL.decode(args.question), options, {
          message_thread_id: args.user.topic,
          is_anonymous: isChannel,
          allows_multiple_answers: args.multiple ?? false
        });
        app.addPoll({
          pollId: message.poll.id,
          chatId: message.chat.id,
          messageId: message.message_id,
          question: message.poll.question,
          options,
          customId: args.id ?? ''
        });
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
