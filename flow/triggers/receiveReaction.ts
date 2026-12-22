import {FlowCardTrigger} from 'homey';
import {ReactionType} from 'grammy/types';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';

const toEmojis = (reactions: ReactionType[]) => reactions.flatMap(r => r.type === 'emoji' ? [r.emoji as string] : []);

export default class ReceiveReaction {
  constructor(app: TelegramNotifications, card: FlowCardTrigger) {
    card.registerRunListener(async (args, state) => args.emoji === 'any' || args.emoji === state.emoji);

    app.botHandlers.on('message_reaction', (ctx, next) => {
      const {chat, message_id, user, old_reaction, new_reaction} = ctx.messageReaction;
      if (!app.data.isRegisteredChat(chat.id)) {
        return next();
      }
      const customId = app.data.customIdMessages.find(m => m.chat_id === chat.id && m.message_id === message_id)?.customId ?? '';
      const oldEmojis = toEmojis(old_reaction);
      for (const emoji of toEmojis(new_reaction).filter(e => !oldEmojis.includes(e))) {
        card.trigger(
          {emoji, customId, ...Utils.messageTokens({chat, message_id, from: user})},
          {emoji}
        ).catch(app.handleError);
      }
      return next();
    });
  }
}
