import {FlowCardAction} from 'homey';
import {TelegramNotifications} from '../../app';
import {addChatArgument, telegramRequest} from '../telegramRequest';

const LOCATION_FORMAT = /^-?\d+\.?\d*,-?\d+\.?\d*$/;

export default class SendLocation {
  constructor(app: TelegramNotifications, card: FlowCardAction) {
    card.registerRunListener(async (args) => {
      await telegramRequest(app, async (api) => {
        const location = String(args.location ?? `${args.latitude},${args.longitude}`).replace(/\s/g, '');
        if (!LOCATION_FORMAT.test(location)) {
          throw new Error('Invalid location. Use the format <latitude>,<longitude>, e.g. 40.7128,-74.0060');
        }
        const [latitude, longitude] = location.split(',').map(Number);
        return api.sendLocation(args.user.id, latitude, longitude, {message_thread_id: args.user.topic});
      }, args.user.id);
    });
    addChatArgument(app, card);
  }
}
