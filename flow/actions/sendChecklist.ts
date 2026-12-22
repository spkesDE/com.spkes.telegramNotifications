import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';
import {BL} from 'betterlogiclibrary';
import {addChatArgument, telegramRequest} from '../telegramRequest';

export default class SendChecklist {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const connection = app.data.businessConnections.find(c => c.userId === args.account.id);
      if (connection === undefined) {
        throw new Error('The business account is not connected');
      }
      const tasks = Utils.splitList(await BL.decode(args.tasks));
      if (tasks.length === 0 || tasks.length > 30) {
        throw new Error('A checklist needs 1 to 30 tasks, separated by a semicolon');
      }
      // Without a chat ID: an error can be about the business account, so the chat must stay registered.
      await telegramRequest(app, async (api) => api.sendChecklist(connection.id, args.user.id, {
        title: await BL.decode(args.title),
        tasks: tasks.map((text, index) => ({id: index + 1, text})),
        others_can_add_tasks: true,
        others_can_mark_tasks_as_done: true
      }));
    });
    addChatArgument(app, card, {skipTopics: true});
    card.registerArgumentAutocompleteListener(
      'account', async (query) => app.data.businessConnections
        .map(({userId, name}) => ({id: userId, name}))
        .filter(({name}) => name.toLowerCase().includes(query.toLowerCase()))
    );
  }
}
