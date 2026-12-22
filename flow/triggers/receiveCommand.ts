import {FlowCardTrigger} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';

export default class ReceiveCommand {
  constructor(app: TelegramNotifications, card: FlowCardTrigger) {
    card.registerRunListener(async (args, state) => {
      return args.command.trim().replace(/^\//, '').toLowerCase() === state.command;
    });

    app.botHandlers.on('message:text', (ctx, next) => {
      const match = /^\/(\w+)(?:@(\w+))?(?:\s+(.*))?$/s.exec(ctx.message.text);
      const isForOtherBot = match?.[2] !== undefined && match[2].toLowerCase() !== ctx.me.username?.toLowerCase();
      if (match && !isForOtherBot && app.data.isRegisteredChat(ctx.chat.id)) {
        card.trigger(
          {arguments: match[3]?.trim() ?? '', ...Utils.messageTokens(ctx.message)},
          {command: match[1].toLowerCase()}
        ).catch(app.handleError);
      }
      return next();
    });
  }
}
