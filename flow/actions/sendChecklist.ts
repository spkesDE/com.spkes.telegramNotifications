import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {ChecklistTemplate} from '../../lib/savedData';
import Utils from '../../utils';
import {BL} from 'betterlogiclibrary';
import {addChatArgument, telegramRequest} from '../telegramRequest';

/** Runs the card for a free checklist and the card for a saved checklist. */
export default class SendChecklist {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      const checklist = args.checklist ? SendChecklist.getTemplate(app, args.checklist.id) : {
        title: await BL.decode(args.title),
        tasks: Utils.splitList(await BL.decode(args.tasks)),
        disable_notification: false
      };
      await SendChecklist.send(app, checklist, args.account.id, args.user.id);
    });
    addChatArgument(app, card, {skipTopics: true});
    card.registerArgumentAutocompleteListener('account', async (query) => app.data.businessConnections
      .map(({userId, name}) => ({id: userId, name}))
      .filter(({name}) => name.toLowerCase().includes(query.toLowerCase())));
  }

  static addTemplateArgument(app: TelegramNotifications, card: FlowCardAction) {
    card.registerArgumentAutocompleteListener('checklist', async (query) => Utils.templateAutocomplete(
      app.data.checklistTemplates.map(({UUID, title}) => ({id: UUID, name: title})), query
    ));
  }

  static async send(
    app: TelegramNotifications, checklist: Omit<ChecklistTemplate, 'UUID'>, accountId: number, chatId: number
  ) {
    const connection = app.data.businessConnections.find(c => c.userId === accountId);
    if (connection === undefined) {
      throw new Error('The business account is not connected');
    }
    if (checklist.tasks.length === 0 || checklist.tasks.length > 30) {
      throw new Error('A checklist needs 1 to 30 tasks');
    }
    // Without a chat ID: an error can be about the business account, so the chat must stay registered.
    await telegramRequest(app, (api) => api.sendChecklist(connection.id, chatId, {
      title: checklist.title,
      tasks: checklist.tasks.map((text, index) => ({id: index + 1, text})),
      others_can_add_tasks: true,
      others_can_mark_tasks_as_done: true
    }, {disable_notification: checklist.disable_notification}));
  }

  private static getTemplate(app: TelegramNotifications, id: string): ChecklistTemplate {
    const template = app.data.checklistTemplates.find(({UUID}) => UUID === id);
    if (template === undefined) {
      throw new Error('The saved checklist does not exist. Select a different one in the Flow card.');
    }
    return template;
  }
}
