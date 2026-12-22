import {TelegramNotifications} from './app';
import {InlineKeyboard, InputFile} from 'grammy';
import {Message} from 'grammy/types';
import {telegramRequest} from './flow/telegramRequest';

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
        const text = opts?.messageOverride ?? q.question;
        const options = {
            ...app.createSendOptions({
                topic: opts?.topic,
                disableNotification: q.disable_notification ?? false,
                includeTextFormatting: true
            }),
            reply_markup: this.createKeyboard(q, opts)
        };
        const message = await telegramRequest<Message>(app, (api) => opts?.image
            ? api.sendPhoto(userId, new InputFile({url: opts.image}, ""), {caption: text, ...options})
            : api.sendMessage(userId, text, options), userId);

        if (message !== undefined && opts?.customId != undefined && opts.customId.length < 21) {
            app.data.addCustomIdMessage({
                message_id: message.message_id,
                chat_id: message.chat.id,
                customId: opts.customId
            });
        }
        return message;
    }

    static getAnswer(q: Question, answerId: number) {
        return q.buttons[answerId]
    }
}
