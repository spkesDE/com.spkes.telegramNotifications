import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';

export default class StopPoll {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      if (app.bot == null) {
        throw new Error('Bot has failed to initialize');
      }
      // The latest poll is the last one.
      const poll = app.polls.filter(p => p.customId === args.id).pop();
      if (!args.id || poll === undefined) {
        throw new Error(`No poll with custom ID '${args.id}' found`);
      }
      try {
        const {options, total_voter_count} = await app.bot.api.stopPoll(poll.chatId, poll.messageId);
        app.removePoll(poll.pollId);
        const mostVotes = Math.max(...options.map(o => o.voter_count));
        return {
          winner: mostVotes === 0 ? '' : options.filter(o => o.voter_count === mostVotes).map(o => o.text).join(', '),
          votes: total_voter_count,
          result: options.map(o => `${o.text}: ${o.voter_count}`).join(', ')
        };
      } catch (err) {
        app.error(err);
        throw err;
      }
    });
  }
}
