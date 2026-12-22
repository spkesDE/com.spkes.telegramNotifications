import {FlowCardTrigger} from 'homey';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';

export default class ReceiveLocation {
  constructor(app: TelegramNotifications, card: FlowCardTrigger) {
    // Telegram sends updates of a live location as edited messages.
    app.botHandlers.on(['message:location', 'edited_message:location'], (ctx, next) => {
      const message = ctx.msg;
      const live = message.location.live_period !== undefined;
      // The last edit only marks the end of a live location.
      const hasEnded = ctx.editedMessage !== undefined && !live;
      if (!hasEnded && app.data.isRegisteredChat(message.chat.id)) {
        card.trigger({
          latitude: message.location.latitude,
          longitude: message.location.longitude,
          live,
          ...Utils.messageTokens(message)
        }).catch(app.handleError);
      }
      return next();
    });
  }
}
