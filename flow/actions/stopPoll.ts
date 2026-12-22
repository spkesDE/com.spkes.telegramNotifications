import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {telegramRequest} from '../telegramRequest';

export default class StopPoll {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      // The latest poll is the last one.
      const poll = app.data.polls.filter(p => p.customId === args.id).pop();
      if (!args.id || poll === undefined) {
        throw new Error(`No poll with custom ID '${args.id}' found`);
      }
      const {options, total_voter_count} = await telegramRequest(app, (api) => api.stopPoll(poll.chatId, poll.messageId));
      app.data.removePoll(poll.pollId);
      const mostVotes = Math.max(...options.map(o => o.voter_count));
      return {
        winner: mostVotes === 0 ? '' : options.filter(o => o.voter_count === mostVotes).map(o => o.text).join(', '),
        votes: total_voter_count,
        result: options.map(o => `${o.text}: ${o.voter_count}`).join(', ')
      };
    });
  }
}
