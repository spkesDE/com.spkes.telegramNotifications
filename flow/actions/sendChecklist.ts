import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';
import {BL} from 'betterlogiclibrary';

export default class SendChecklist {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        throw new Error('Bot has failed to initialize');
      }
      const connection = app.businessConnections.find(c => c.userId === args.account.id);
      if (connection === undefined) {
        throw new Error('The business account is not connected');
      }
      const tasks = Utils.splitList(await BL.decode(args.tasks));
      if (tasks.length === 0 || tasks.length > 30) {
        throw new Error('A checklist needs 1 to 30 tasks, separated by a semicolon');
      }
      try {
        await app.bot.api.sendChecklist(connection.id, args.user.id, {
          title: await BL.decode(args.title),
          tasks: tasks.map((text, index) => ({id: index + 1, text})),
          others_can_add_tasks: true,
          others_can_mark_tasks_as_done: true
        });
      } catch (err) {
        // Do not unregister the chat here: the error can be about the business account.
        app.error(err);
        throw err;
      }
    });
    card.registerArgumentAutocompleteListener(
      'user', async (query) => Utils.chatAutocomplete(app.chats, query, {skipTopics: true})
    );
    card.registerArgumentAutocompleteListener(
      'account', async (query) => app.businessConnections
        .map(({userId, name}) => ({id: userId, name}))
        .filter(({name}) => name.toLowerCase().includes(query.toLowerCase()))
    );
  }
}
