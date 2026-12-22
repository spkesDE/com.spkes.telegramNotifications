import {FlowCardAction} from 'homey';
import {BL} from 'betterlogiclibrary';
import {TelegramNotifications} from '../../app';
import Chat from '../../chat';
import {PollTemplate} from '../../lib/savedData';
import Utils from '../../utils';
import {addChatArgument, telegramRequest} from '../telegramRequest';

/** Runs the card for a free poll and the card for a saved poll. */
export default class SendPoll {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const poll = args.poll ? SendPoll.getTemplate(app, args.poll.id) : {
        question: await BL.decode(args.question),
        options: Utils.splitList(await BL.decode(args.options)),
        multiple: args.multiple ?? false,
        disable_notification: false
      };
      const message = await SendPoll.send(app, poll, args.user.id, args.user.topic);
      if (message === undefined) {
        return;
      }
      app.data.addPoll({
        pollId: message.poll.id,
        chatId: message.chat.id,
        messageId: message.message_id,
        question: message.poll.question,
        options: poll.options,
        customId: args.id ?? ''
      });
    });
    addChatArgument(app, card);
  }

  static addTemplateArgument(app: TelegramNotifications, card: FlowCardAction) {
    card.registerArgumentAutocompleteListener('poll', async (query) => Utils.templateAutocomplete(
      app.data.pollTemplates.map(({UUID, question}) => ({id: UUID, name: question})), query
    ));
  }

  static async send(app: TelegramNotifications, poll: Omit<PollTemplate, 'UUID'>, chatId: number, topic?: number) {
    if (poll.options.length < 2 || poll.options.length > 12) {
      throw new Error('A poll needs 2 to 12 options');
    }
    const isChannel = app.data.chats.find(c => c.chatId === chatId)?.type === Chat.TYPE_CHANNEL;
    return telegramRequest(app, (api) => api.sendPoll(chatId, poll.question, poll.options, {
      message_thread_id: topic,
      is_anonymous: isChannel,
      allows_multiple_answers: poll.multiple,
      disable_notification: poll.disable_notification
    }), chatId);
  }

  private static getTemplate(app: TelegramNotifications, id: string): PollTemplate {
    const template = app.data.pollTemplates.find(({UUID}) => UUID === id);
    if (template === undefined) {
      throw new Error('The saved poll does not exist. Select a different one in the Flow card.');
    }
    return template;
  }
}
