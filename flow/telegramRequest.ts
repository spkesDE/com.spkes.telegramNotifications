import {FlowCardAction} from 'homey';
import {Api} from 'grammy';
import {TelegramNotifications} from '../app';
import Utils from '../utils';

/**
 * Runs a Telegram request of a Flow card. Errors go to the log and to the Flow.
 * With a chatId, a chat that blocked the bot is unregistered instead, and the result is undefined.
 */
export async function telegramRequest<T>(
  app: TelegramNotifications, request: (api: Api) => Promise<T>
): Promise<T>;
export async function telegramRequest<T>(
  app: TelegramNotifications, request: (api: Api) => Promise<T>, chatId: number
): Promise<T | undefined>;
export async function telegramRequest<T>(
  app: TelegramNotifications, request: (api: Api) => Promise<T>, chatId?: number
): Promise<T | undefined> {
  try {
    return await request(app.telegram);
  } catch (err) {
    if (chatId !== undefined && app.handleTelegramError(err, chatId)) {
      return undefined;
    }
    app.error(err);
    throw err;
  }
}

export function addChatArgument(app: TelegramNotifications, card: FlowCardAction, opts?: { skipTopics?: boolean }) {
  card.registerArgumentAutocompleteListener(
    'user', async (query) => Utils.chatAutocomplete(app.data.chats, query, opts)
  );
}
