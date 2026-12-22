import {App as HomeyApp} from 'homey';
import {API_CONSTANTS, Bot, Composer, GrammyError} from 'grammy';
import Question from './question';
import Chat from './chat';
import SendMessage from './flow/actions/sendMessage';
import SendImage from './flow/actions/sendImage';
import ReceiveMessage from './flow/triggers/receiveMessage';
import SendTagImage from './flow/actions/sendTagImage';
import SendImageWithMessage from './flow/actions/sendImageWithMessage';
import SendTagImageWithMessage from './flow/actions/sendTagImageWithMessage';
import SendQuestion from './flow/actions/sendQuestion';
import HandleQuestions from './flow/triggers/handleQuestions';
import HandleNewUsers from './flow/triggers/handleNewUsers';
import SendSilentMessage from './flow/actions/sendSilentMessage';
import SendLocation from './flow/actions/sendLocation';
import {BL} from 'betterlogiclibrary';
import ReceiveMessageFromChat from './flow/triggers/receiveMessageFromChat';
import DeleteById from './flow/actions/deleteById';
import DeleteByIdAndChatId from './flow/actions/deleteByIdAndChatId';
import DeleteByCustomId from './flow/actions/deleteByCustomId';
import HandleTopics from './flow/triggers/handleTopics';
import HandleMyChatMember from './events/handleMyChatMember';
import ReceiveMessageFromTopic from './flow/triggers/receiveMessageFromTopic';
import {ParseMode} from 'grammy/types';
import {defaultQuestions} from './assets/defaultQuestions';
import {apiThrottler} from '@grammyjs/transformer-throttler';
import PrivacyCommand from "./privacyCommand";
import SendMessageById from "./flow/actions/sendMessageById";
import SetReaction from './flow/actions/setReaction';
import SendPoll from './flow/actions/sendPoll';
import StopPoll from './flow/actions/stopPoll';
import SendChecklist from './flow/actions/sendChecklist';
import ReceiveReaction from './flow/triggers/receiveReaction';
import ReceivePollAnswer from './flow/triggers/receivePollAnswer';
import ReceiveChecklistTask from './flow/triggers/receiveChecklistTask';
import HandleBusinessConnection from './events/handleBusinessConnection';
import AskQuestion from './flow/actions/askQuestion';
import ReceiveCommand from './flow/triggers/receiveCommand';
import ReceivePhoto from './flow/triggers/receivePhoto';
import ReceiveLocation from './flow/triggers/receiveLocation';
import SendMessageWithId from './flow/actions/sendMessageWithId';
import EditById from './flow/actions/editById';
import EditByCustomId from './flow/actions/editByCustomId';
import SendVideo from "./flow/actions/sendVideo";
import SendVideoWithMessage from "./flow/actions/sendVideoWithMessage";
import Utils from './utils';


const MAX_CUSTOM_ID_MESSAGES = 200;
const MAX_POLLS = 50;

export type QuestionAnswer = { answer: string; from: string; username: string; id: number; chatId: number; };

type Poll = { pollId: string; chatId: number; messageId: number; question: string; options: string[]; customId: string; };

type BusinessConnection = { id: string; userId: number; name: string; };

type CustomIdMessage = { message_id: number; chat_id: number; customId: string; };

export class TelegramNotifications extends HomeyApp {

    public chats: Chat[] = [];
    public questions: Question[] = defaultQuestions;
    public bot: Bot | null = null;
    /** Update handlers, registered once and shared by every bot instance. */
    public readonly botHandlers = new Composer();
    private token: string | null = null;
    private startSuccess = true;
    private registerFlowHandler = false;
    customIdMessages: CustomIdMessage[] = [];
    polls: Poll[] = [];
    businessConnections: BusinessConnection[] = [];
    /** Flow cards that wait for an answer. The key is chatId:messageId. */
    public readonly pendingAnswers = new Map<string, (answer: QuestionAnswer) => void>();
    markdown: ParseMode | undefined = undefined;
    disableWebPagePreview = false;
    privacyCommand: boolean = false;
    autoAddChats: boolean = false;
    autoAddGroups: boolean = false;
    autoAddChannels: boolean = false;
    private debugMode: boolean = false;
    public readonly handleError = (message: unknown) => this.error(message);

    async onInit() {
      this.migrateSettings();
      this.token = await this.homey.settings.get('bot-token');
      this.homey.settings.on('set', key => {
        if (key !== 'logEntries') {
          this.debug('Updated Settings for ' + key);
        }
        if (key === 'bot-token') {
          this.token = this.homey.settings.get('bot-token');
          void this.restartBot();
        }
        if (key === 'chats') {
          this.loadUsers();
        }
        if (key === 'customIdMessages') {
          this.loadCustomIdMessages();
        }
        if (key === 'polls') {
          this.loadPolls();
        }
        if (key === 'businessConnections') {
          this.loadBusinessConnections();
        }
        if (key === 'useBll') {
          void this.startBll();
        }
          if (key === 'privacyCommand') {
              this.privacyCommand = this.homey.settings.get('privacyCommand') ?? false;
          }
        if (key === 'markdown') {
          const markdown = this.homey.settings.get('markdown');
          if (markdown === 'none') {
            this.markdown = undefined;
          } else {
            this.markdown = markdown;
          }
        }
        if (key === 'disableWebPagePreview') {
          this.disableWebPagePreview = this.homey.settings.get('disableWebPagePreview') ?? false;
        }
        if (key === 'autoAddChats') {
          this.autoAddChats = this.homey.settings.get('autoAddChats') ?? false;
        }
        if (key === 'autoAddGroups') {
          this.autoAddGroups = this.homey.settings.get('autoAddGroups') ?? false;
        }
        if (key === 'autoAddChannels') {
          this.autoAddChannels = this.homey.settings.get('autoAddChannels') ?? false;
        }

      });

      this.loadSettings();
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
      if (this.token === null || this.token === '' || this.token.length < 43) {
        this.log('Telegram Notifications has no token. Please enter a Token in the Settings!');
        this.changeBotState(false);
        this.bot = null;
        return;
      }
      this.bot = new Bot(this.token);

      const throttler = apiThrottler();
      this.bot.api.config.use(throttler);
      this.bot.use(this.botHandlers);

      this.loadSavedArrays();

      if (!this.registerFlowHandler) {
        this._initializeFlowCards();
        this.registerFlowHandler = true;
      }

      this.bot.catch((err) => {
        this.error(err);
      });

      try {
        await this.bot.init();
        this.homey.settings.set('bot-username', this.bot.botInfo.username);
        this.log('Telegram Notifications app is initialized.');
        await this.registerCommands();
        this.debug('Debug => Total-Users ' + this.chats.length + ', Question-Size: ' + this.questions.length +
                ', Log-Size: ' + this.getLogSize() + ' and start was ' + (this.startSuccess ? 'successful' : 'unsuccessful'));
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

    private async registerCommands() {
      if (this.bot == null) {
        return;
      }

      const commands = await this.bot.api.getMyCommands();
      const prevSize = commands.length;
      if (!commands.some((command) => command.command === 'start')) {
        commands.push({
          command: 'start',
          description: this.homey.__('commands.start')
        });
      }
      if (!commands.some((command) => command.command === 'registertopic')) {
        commands.push({
          command: 'registertopic',
          description: this.homey.__('commands.registertopic')
        });
      }
      if (prevSize !== commands.length) {
        await this.bot.api.setMyCommands(commands);
      }
    }

    private _initializeFlowCards() {
      this.debug('Initialize Flow cards...');
      //Trigger cards
      new HandleNewUsers(this, this.homey.flow.getTriggerCard('newUser'));
      new ReceiveMessage(this, this.homey.flow.getTriggerCard('receiveMessage'));
      new ReceiveMessageFromChat(this, this.homey.flow.getTriggerCard('receive-message-from-chat'));
      new ReceiveMessageFromTopic(this, this.homey.flow.getTriggerCard('receive-message-from-topic'));
      new ReceiveCommand(this, this.homey.flow.getTriggerCard('receive-command'));
      new ReceivePhoto(this, this.homey.flow.getTriggerCard('receive-photo'));
      new ReceiveLocation(this, this.homey.flow.getTriggerCard('receive-location'));
      new ReceiveReaction(this, this.homey.flow.getTriggerCard('receive-reaction'));
      new ReceivePollAnswer(this, this.homey.flow.getTriggerCard('receive-poll-answer'));
      new ReceiveChecklistTask(this, this.homey.flow.getTriggerCard('receive-checklist-task'));
      new HandleBusinessConnection(this);
      new HandleQuestions(this);
      new HandleTopics(this);
      new HandleMyChatMember(this);
      new PrivacyCommand(this);

      //Action Cards
      new SendMessage(this, this.homey.flow.getActionCard('sendNotification'));
        new SendMessageById(this, this.homey.flow.getActionCard('send-notification-with-chat-id'));
      new SendMessageWithId(this, this.homey.flow.getActionCard('send-message-return-id'));
      new SendMessageWithId(this, this.homey.flow.getActionCard('send-message-with-custom-id'));
      new SendSilentMessage(this, this.homey.flow.getActionCard('send-message-silent'));
      new SendQuestion(this, this.homey.flow.getActionCard('send-a-question'));
      new SendQuestion(this, this.homey.flow.getActionCard('send-a-question-with-custom-text'));
      new SendQuestion(this, this.homey.flow.getActionCard('send-a-question-with-custom-id'));
      new SendQuestion(this, this.homey.flow.getActionCard('send-a-question-with-optionals'));

      new SetReaction(this, this.homey.flow.getActionCard('set-reaction'));
      new SendPoll(this, this.homey.flow.getActionCard('send-poll'));
      new StopPoll(this, this.homey.flow.getActionCard('stop-poll'));
      new SendChecklist(this, this.homey.flow.getActionCard('send-checklist'));
      new AskQuestion(this, this.homey.flow.getActionCard('ask-question'));

      new EditById(this, this.homey.flow.getActionCard('edit-message-with-id-and-chatId'));
      new EditByCustomId(this, this.homey.flow.getActionCard('edit-message-with-custom-id'));

      new DeleteById(this, this.homey.flow.getActionCard('delete-message-with-id'));
      new DeleteByIdAndChatId(this, this.homey.flow.getActionCard('delete-message-with-id-and-chatId'));
      new DeleteByCustomId(this, this.homey.flow.getActionCard('delete-message-with-customId'));

      new SendImage(this, this.homey.flow.getActionCard('send-a-image'));
      new SendImageWithMessage(this, this.homey.flow.getActionCard('send-a-image-with-message'));
      new SendVideo(this, this.homey.flow.getActionCard('send-a-video'));
      new SendVideoWithMessage(this, this.homey.flow.getActionCard('send-a-video-with-message'));
      new SendTagImage(this, this.homey.flow.getActionCard('send-a-image-with-tag'));
      new SendTagImageWithMessage(this, this.homey.flow.getActionCard('send-a-image-with-message-and-tag'));

        new SendLocation(this, this.homey.flow.getActionCard('send-location'));
        new SendLocation(this, this.homey.flow.getActionCard('send-location-as-one'));

      this.debug('Flow cards initialized');
    }

    //region Logging
    //0 Info, 1 Error, 2 Debug
    public log(message: unknown) {
      this.writeLog(message, 0).then();
      this.homey.log(message);
    }

    public debug(message: unknown) {
        if (!this.debugMode) return
      this.writeLog(message, 2).then();
      this.homey.log(message);
    }

    public error(message: unknown) {
      this.writeLog(message, 1).then();
      this.homey.error(message);
    }

    private async writeLog(message: unknown, type = 0) {
      if (message instanceof Error) {
        message = message.stack;
      }
      const newMessage = {
        date: new Date().toLocaleString('en-GB'), type: type, message
      };
      const savedHistory = Utils.parseArraySetting<unknown>(this.homey.settings.get('logEntries')) ?? [];
      if (savedHistory.length >= 100) {
        savedHistory.pop();
      }
      savedHistory.unshift(newMessage);
      this.homey.settings.set('logEntries', savedHistory);
    }

    private getLogSize(): number {
      return Utils.parseArraySetting(this.homey.settings.get('logEntries'))?.length ?? 0;
    }

    //endregion

    //region Utils
    private changeBotState(bool: boolean) {
      this.startSuccess = bool;
      this.homey.settings.set('bot-running', bool);
      this.homey.api.realtime('com.spkes.telegram.state', {
        state: bool
      });
    }

    public saveChats() {
        this.debug('Saving chats..');
        this.homey.settings.set('chats', this.chats);
    }

    public isRegisteredChat(chatId: number): boolean {
        return this.chats.some((c) => c.chatId === chatId);
    }

    public registerChat(chat: Chat): boolean {
        if (!this.chats.some((c) => c.chatId === chat.chatId)) {
            this.chats.push(chat);
            this.saveChats();
            return true;
        }
        return false;
    }

    public unregisterChat(chatId: number): boolean {
        const index = this.chats.findIndex((c) => c.chatId === chatId);
        if (index !== -1) {
            this.chats.splice(index, 1);
            this.saveChats();
            return true;
        }
        return false;
    }

    public handleTelegramError(err: unknown, chatId?: number): boolean {
      if (!this.isTelegramForbiddenError(err)) {
        return false;
      }

      if (chatId !== undefined) {
        const removed = this.unregisterChat(chatId);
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

    loadQuestions(onStart = false) {
      this.debug('Loading Questions..');
      const stored = this.homey.settings.get('questionList');
      if (stored === null || stored === undefined) {
        return;
      }
      const questions = Utils.parseArraySetting<Question>(stored);
      if (questions === null) {
        this.error('Setting "questionList" is invalid and was ignored.');
        return;
      }
      this.questions = questions;
      if (this.questions.length === 0 && onStart) {
        this.questions = defaultQuestions;
        this.homey.settings.set('questionList', this.questions);
      }
    }

    getQuestion(questionId: string): Question | undefined {
      return this.questions.find((q) => q.UUID === questionId);
    }

    /** Copies the 2.X arrays to their new keys once. The old values stay unchanged, so a downgrade is possible. */
    private migrateSettings() {
      for (const [oldKey, newKey] of [['users', 'chats'], ['questions', 'questionList'], ['logs', 'logEntries']]) {
        const oldValue = this.homey.settings.get(oldKey) ?? null;
        if (oldValue === null || (this.homey.settings.get(newKey) ?? null) !== null) {
          continue;
        }
        let json = typeof oldValue === 'string' ? oldValue : JSON.stringify(oldValue);
        if (oldKey === 'users') {
          // Very old versions stored the chat ID as userId.
          json = json.replace(/"userId":/g, '"chatId":');
        }
        const migrated = Utils.parseArraySetting(json);
        if (migrated === null) {
          this.error(`Setting "${oldKey}" is invalid and was not migrated.`);
          continue;
        }
        this.homey.settings.set(newKey, migrated);
      }
    }

    private loadSavedArrays() {
      this.debug('Loading Data...');
      this.loadUsers();
      this.loadQuestions(true);
      this.loadCustomIdMessages();
      this.loadPolls();
      this.loadBusinessConnections();
    }

    private loadCustomIdMessages() {
      this.customIdMessages = Utils.parseArraySetting<CustomIdMessage>(this.homey.settings.get('customIdMessages')) ?? [];
    }

    public addCustomIdMessage(message: CustomIdMessage) {
      this.homey.settings.set('customIdMessages', [...this.customIdMessages, message].slice(-MAX_CUSTOM_ID_MESSAGES));
    }

    public removeCustomIdMessage(message: CustomIdMessage) {
      this.homey.settings.set('customIdMessages', this.customIdMessages.filter(m => m.message_id !== message.message_id || m.chat_id !== message.chat_id));
    }

    private loadPolls() {
      this.polls = Utils.parseArraySetting<Poll>(this.homey.settings.get('polls')) ?? [];
    }

    public addPoll(poll: Poll) {
      this.homey.settings.set('polls', [...this.polls, poll].slice(-MAX_POLLS));
    }

    public removePoll(pollId: string) {
      this.homey.settings.set('polls', this.polls.filter(p => p.pollId !== pollId));
    }

    private loadBusinessConnections() {
      this.businessConnections = Utils.parseArraySetting<BusinessConnection>(this.homey.settings.get('businessConnections')) ?? [];
    }

    public addBusinessConnection(connection: BusinessConnection) {
      const others = this.businessConnections.filter(c => c.userId !== connection.userId);
      this.homey.settings.set('businessConnections', [...others, connection]);
    }

    public removeBusinessConnection(userId: number) {
      this.homey.settings.set('businessConnections', this.businessConnections.filter(c => c.userId !== userId));
    }

    private loadUsers() {
      this.debug('Loading Users..');
      const stored = this.homey.settings.get('chats');
      if (stored === null || stored === undefined) {
        return;
      }
      const chats = Utils.parseArraySetting<Chat>(stored);
      if (chats === null) {
        this.error('Setting "chats" is invalid and was ignored.');
        return;
      }
      this.chats = chats;
    }

    //endregion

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
      const markdown = this.homey.settings.get('markdown');
      if (markdown === 'none') {
        this.markdown = undefined;
      } else {
        this.markdown = markdown;
      }
        this.disableWebPagePreview = this.homey.settings.get('disableWebPagePreview') ?? false;
        this.privacyCommand = this.homey.settings.get('privacyCommand') ?? false;
        this.autoAddChats = this.homey.settings.get('autoAddChats') ?? false;
        this.autoAddGroups = this.homey.settings.get('autoAddGroups') ?? false;
        this.autoAddChannels = this.homey.settings.get('autoAddChannels') ?? false;
    }

    public async editMessage(chatId: number, messageId: number, text: string) {
      if (this.bot === null) {
        throw new Error('Bot has failed to initialize');
      }
      try {
        await this.bot.api.editMessageText(chatId, messageId, text, this.createSendOptions({includeTextFormatting: true}));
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
        await this.bot.api.editMessageCaption(chatId, messageId, {caption: text, parse_mode: this.markdown});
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
