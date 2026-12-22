import {App as HomeyApp} from 'homey';
import {Api, API_CONSTANTS, Bot, Composer, GrammyError} from 'grammy';
import {BL} from 'betterlogiclibrary';
import {ParseMode} from 'grammy/types';
import {apiThrottler} from '@grammyjs/transformer-throttler';
import Logger, {LogType} from './lib/logger';
import SavedData from './lib/savedData';
import {migrateSettings} from './lib/migrateSettings';
import {registerCommands} from './lib/registerCommands';
import {registerFlowCards} from './lib/registerFlowCards';

export type QuestionAnswer = { answer: string; from: string; username: string; id: number; chatId: number; };

export class TelegramNotifications extends HomeyApp {

    public data!: SavedData;
    private logger!: Logger;
    public bot: Bot | null = null;
    /** Update handlers, registered once and shared by every bot instance. */
    public readonly botHandlers = new Composer();
    /** Flow cards that wait for an answer. The key is chatId:messageId. */
    public readonly pendingAnswers = new Map<string, (answer: QuestionAnswer) => void>();
    markdown: ParseMode | undefined = undefined;
    disableWebPagePreview = false;
    privacyCommand: boolean = false;
    autoAddChats: boolean = false;
    autoAddGroups: boolean = false;
    autoAddChannels: boolean = false;
    public readonly handleError = (message: unknown) => this.error(message);

    async onInit() {
      const {settings} = this.homey;
      this.logger = new Logger(settings);
      migrateSettings(settings, this.handleError);
      this.data = new SavedData(settings, this.handleError);
      this.loadSettings();
      settings.on('set', (key: string) => {
        if (key === 'bot-token') {
          void this.restartBot();
        } else if (key === 'useBll') {
          void this.startBll();
        } else {
          this.loadSettings();
        }
      });
      registerFlowCards(this);

      await this.startBot();
      // Not awaited: BLL can take up to two minutes to become ready.
      void this.startBll();
    }

    private async restartBot() {
      if (this.bot !== null) {
        const oldBot = this.bot;
        this.bot = null;
        await oldBot.stop().catch(this.handleError);
      }
      this.changeBotState(false);
      await this.startBot();
    }

    private async startBot() {
      this.log('Telegram Notifications app is starting...');
      const token = this.homey.settings.get('bot-token') as string | null;
      if (!token || token.length < 43) {
        this.log('Telegram Notifications has no token. Please enter a Token in the Settings!');
        this.changeBotState(false);
        this.bot = null;
        return;
      }
      this.bot = new Bot(token);

      const throttler = apiThrottler();
      this.bot.api.config.use(throttler);
      this.bot.use(this.botHandlers);

      this.bot.catch((err) => {
        this.error(err);
      });

      try {
        await this.bot.init();
        this.homey.settings.set('bot-username', this.bot.botInfo.username);
        this.log('Telegram Notifications app is initialized.');
        await registerCommands(this.bot.api, (key) => this.homey.__(key));
        this.changeBotState(true);
        void this.bot.start({
          // Telegram does not send reactions by default.
          allowed_updates: [...API_CONSTANTS.DEFAULT_UPDATE_TYPES, 'message_reaction']
        }).catch((err) => {
          this.error(err);
          this.changeBotState(false);
        });
      } catch (err) {
        this.error(err);
        this.log('Failed to start. Token most likely wrong.');
        this.changeBotState(false);
        this.bot = null;
      }
    }

    public log(message: unknown) {
      this.logger.write(message, LogType.Info);
      this.homey.log(message);
    }

    public error(message: unknown) {
      this.logger.write(message, LogType.Error);
      this.homey.error(message);
    }

    private changeBotState(bool: boolean) {
      this.homey.settings.set('bot-running', bool);
      this.homey.api.realtime('com.spkes.telegram.state', {
        state: bool
      });
    }

    /** The Telegram API. Throws if the bot does not run. */
    public get telegram(): Api {
      if (this.bot === null) {
        throw new Error('The bot is not running. Check the token in the app settings.');
      }
      return this.bot.api;
    }

    public handleTelegramError(err: unknown, chatId?: number): boolean {
      if (!this.isTelegramForbiddenError(err)) {
        return false;
      }

      if (chatId !== undefined) {
        const removed = this.data.unregisterChat(chatId);
        this.log(`Telegram delivery failed for chat ${chatId}: bot was blocked or forbidden.${removed ? ' Chat was unregistered.' : ''}`);
      } else {
        this.log('Telegram delivery failed: bot was blocked or forbidden.');
      }

      return true;
    }

    private isTelegramForbiddenError(err: unknown): boolean {
      const telegramError = err as { error_code?: number; description?: string; message?: string };
      const description = telegramError?.description ?? telegramError?.message ?? '';
      return telegramError?.error_code === 403 || description.includes('403: Forbidden');
    }

    private async startBll() {
      if (this.homey.settings.get('useBll') ?? false) {
        this.log('Using BLL, starting initialization');
        await BL.init({
          homey: this.homey
        }).catch((err) => {
          this.error(err);
        });
      } else {
        this.log('BLL NOT used');
      }
    }

    private loadSettings() {
      const {settings} = this.homey;
      const markdown = settings.get('markdown');
      this.markdown = markdown === 'none' ? undefined : markdown;
      this.disableWebPagePreview = settings.get('disableWebPagePreview') ?? false;
      this.privacyCommand = settings.get('privacyCommand') ?? false;
      this.autoAddChats = settings.get('autoAddChats') ?? false;
      this.autoAddGroups = settings.get('autoAddGroups') ?? false;
      this.autoAddChannels = settings.get('autoAddChannels') ?? false;
    }

    public async editMessage(chatId: number, messageId: number, text: string) {
      try {
        await this.telegram.editMessageText(chatId, messageId, text, this.createSendOptions({includeTextFormatting: true}));
      } catch (err) {
        if (!(err instanceof GrammyError)) {
          throw err;
        }
        if (err.description.includes('message is not modified')) {
          return;
        }
        // Images and videos have a caption instead of a text.
        if (!err.description.includes('there is no text in the message to edit')) {
          throw err;
        }
        await this.telegram.editMessageCaption(chatId, messageId, {caption: text, parse_mode: this.markdown});
      }
    }

    public createSendOptions(opts?: {
      topic?: number,
      disableNotification?: boolean,
      includeTextFormatting?: boolean,
    }) {
      const sendOptions: {
        disable_notification?: boolean,
        message_thread_id?: number,
        parse_mode?: ParseMode,
        link_preview_options?: {
          is_disabled: boolean,
        },
      } = {};

      if (opts?.disableNotification !== undefined) {
        sendOptions.disable_notification = opts.disableNotification;
      }
      if (opts?.topic !== undefined) {
        sendOptions.message_thread_id = opts.topic;
      }
      if (opts?.includeTextFormatting) {
        sendOptions.parse_mode = this.markdown;
        sendOptions.link_preview_options = {
          is_disabled: this.disableWebPagePreview
        };
      }

      return sendOptions;
    }
}

module.exports = TelegramNotifications;
