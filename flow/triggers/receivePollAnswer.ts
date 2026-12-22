import {FlowCardTrigger} from 'homey';
import {TelegramNotifications} from '../../app';

export default class ReceivePollAnswer {
  constructor(app: TelegramNotifications, card: FlowCardTrigger) {
    app.botHandlers.on('poll_answer', (ctx, next) => {
      const {poll_id, option_ids, user} = ctx.pollAnswer;
      const poll = app.data.polls.find(p => p.pollId === poll_id);
      // There are no options if the user takes the vote back.
      if (poll !== undefined && option_ids.length > 0) {
        card.trigger({
          question: poll.question,
          answer: option_ids.map(id => poll.options[id]).join(', '),
          customId: poll.customId,
          from: user?.first_name ?? 'undefined',
          username: user?.username ?? 'undefined',
          id: poll.messageId,
          chatId: poll.chatId
        }).catch(app.handleError);
      }
      return next();
    });
  }
}
