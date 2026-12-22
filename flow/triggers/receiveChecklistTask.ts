import {FlowCardTrigger} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';

export default class ReceiveChecklistTask {
  constructor(app: TelegramNotifications, card: FlowCardTrigger) {
    app.botHandlers.on('business_message:checklist_tasks_done', (ctx, next) => {
      const message = ctx.businessMessage;
      const {checklist_message, marked_as_done_task_ids = [], marked_as_not_done_task_ids = []} = message.checklist_tasks_done;
      const checklist = checklist_message?.checklist;
      if (checklist === undefined || !app.data.businessConnections.some(c => c.id === message.business_connection_id)) {
        return next();
      }
      for (const task of checklist.tasks) {
        const done = marked_as_done_task_ids.includes(task.id);
        if (done || marked_as_not_done_task_ids.includes(task.id)) {
          const {from, username, id, chatId} = Utils.messageTokens(message);
          card.trigger({checklist: checklist.title, task: task.text, done, from, username, id, chatId}).catch(app.handleError);
        }
      }
      return next();
    });
  }
}
