import {TelegramNotifications} from './app';
import {InlineKeyboard, InputFile} from 'grammy';

type ButtonStyle = 'primary' | 'success' | 'danger';

export default class Question {
    /** Buttons with this ID do nothing. */
    static readonly TEST_ID = 'ignore-me';

    question = '';
    UUID = '';
    buttons: string[] = [];
    /** One color per button. An empty string is the default color. */
    buttonStyles?: (ButtonStyle | '')[];
    keepButtons = false;
    checkmark = false;
    disable_notification = false;
    columns = 2;

    static createKeyboard(q: Question, opts?: {
        messageOverride?: string,
        customId?: string,
        image?: string,
        topic?: number
        replace?: number,
        replaceWith?: string
    }) {
        let keyboard = new InlineKeyboard();
        q.buttons.forEach((value, i) => {
            let id = q.UUID + '.' + i;
            if (opts?.customId != undefined && opts?.customId.length < 21) id += "." + opts?.customId;

            if (opts?.replace !== undefined && opts?.replaceWith && opts?.replace === i)
                keyboard.text(opts.replaceWith)
            else
                keyboard.text({text: value, style: q.buttonStyles?.[i] || undefined}, id)
        });
        keyboard = keyboard.toFlowed(q.columns ?? 2);
        return keyboard
    }

    static async createMessage(q: Question, app: TelegramNotifications, userId: number, opts?: {
        messageOverride?: string,
        customId?: string,
        image?: string,
        topic?: number
    }) {
        let keyboard = this.createKeyboard(q, opts);
        if (app.bot == null) {
            throw new Error('Bot has failed to initialize');
        }

        try {
            const response = opts?.image
                ? await app.bot.api.sendPhoto(userId, new InputFile({url: opts.image}, ""), {
                    caption: opts?.messageOverride == undefined ? q.question : opts?.messageOverride,
                    ...app.createSendOptions({
                        topic: opts?.topic,
                        disableNotification: q.disable_notification ?? false,
                        includeTextFormatting: true
                    }),
                    reply_markup: keyboard
                })
                : await app.bot.api.sendMessage(userId, opts?.messageOverride == undefined ? q.question : opts?.messageOverride, {
                    ...app.createSendOptions({
                        topic: opts?.topic,
                        disableNotification: q.disable_notification ?? false,
                        includeTextFormatting: true
                    }),
                    reply_markup: keyboard
                });

            if (opts?.customId != undefined && opts?.customId.length < 21) {
                app.addCustomIdMessage({
                    message_id: response.message_id,
                    chat_id: response.chat.id,
                    customId: opts?.customId
                })
            }
            return response;
        } catch (e) {
            if (app.handleTelegramError(e, userId)) {
                return;
            }
            app.error(e);
            throw e;
        }
    }

    static getAnswer(q: Question, answerId: number) {
        return q.buttons[answerId]
    }
}
