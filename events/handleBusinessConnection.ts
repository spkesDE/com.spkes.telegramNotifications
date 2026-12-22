import {TelegramNotifications} from '../app';

/** Stores which Telegram accounts let the bot send checklists for them. */
export default class HandleBusinessConnection {
  constructor(app: TelegramNotifications) {
    app.botHandlers.on('business_connection', (ctx, next) => {
      const {id, user, user_chat_id, is_enabled} = ctx.businessConnection;
      // Anyone can connect a public bot, so accept registered users only.
      if (is_enabled && app.data.isRegisteredChat(user_chat_id)) {
        app.data.addBusinessConnection({id, userId: user.id, name: user.first_name});
        app.log(`Business account connected: ${user.first_name}`);
      } else {
        app.data.removeBusinessConnection(user.id);
      }
      return next();
    });
  }
}
