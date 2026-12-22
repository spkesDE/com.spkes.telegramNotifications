import {App} from 'homey';
import Chat from '../chat';
import Question from '../question';
import Utils from '../utils';
import {defaultQuestions} from '../assets/defaultQuestions';

const MAX_CUSTOM_ID_MESSAGES = 200;
const MAX_POLLS = 50;

type Poll = { pollId: string; chatId: number; messageId: number; question: string; options: string[]; customId: string; };

export type PollTemplate = { UUID: string; question: string; options: string[]; multiple: boolean; disable_notification: boolean; };

export type ChecklistTemplate = { UUID: string; title: string; tasks: string[]; disable_notification: boolean; };

type BusinessConnection = { id: string; userId: number; name: string; };

type CustomIdMessage = { message_id: number; chat_id: number; customId: string; };

/** The lists in the app settings. They reload when the settings page or the app changes them. */
export default class SavedData {
  chats: Chat[] = [];
  questions: Question[] = defaultQuestions;
  customIdMessages: CustomIdMessage[] = [];
  /** Sent polls. */
  polls: Poll[] = [];
  /** Polls and checklists from the settings page. */
  pollTemplates: PollTemplate[] = [];
  checklistTemplates: ChecklistTemplate[] = [];
  businessConnections: BusinessConnection[] = [];

  private readonly loaders: Record<string, () => void> = {
    chats: () => this.chats = this.read<Chat>('chats') ?? this.chats,
    questionList: () => this.questions = this.read<Question>('questionList') ?? this.questions,
    customIdMessages: () => this.customIdMessages = this.read<CustomIdMessage>('customIdMessages') ?? [],
    polls: () => this.polls = this.read<Poll>('polls') ?? [],
    pollTemplates: () => this.pollTemplates = this.read<PollTemplate>('pollTemplates') ?? [],
    checklistTemplates: () => this.checklistTemplates = this.read<ChecklistTemplate>('checklistTemplates') ?? [],
    businessConnections: () => this.businessConnections = this.read<BusinessConnection>('businessConnections') ?? [],
  };

  constructor(private readonly settings: App['homey']['settings'], private readonly onError: (message: string) => void) {
    Object.values(this.loaders).forEach((load) => load());
    if (this.questions.length === 0) {
      this.questions = defaultQuestions;
      settings.set('questionList', this.questions);
    }
    settings.on('set', (key: string) => this.loaders[key]?.());
  }

  private read<T>(key: string): T[] | null {
    const stored = this.settings.get(key) ?? null;
    const list = Utils.parseArraySetting<T>(stored);
    if (stored !== null && list === null) {
      this.onError(`Setting "${key}" is invalid and was ignored.`);
    }
    return list;
  }

  saveChats() {
    this.settings.set('chats', this.chats);
  }

  isRegisteredChat(chatId: number): boolean {
    return this.chats.some((c) => c.chatId === chatId);
  }

  registerChat(chat: Chat): boolean {
    if (this.isRegisteredChat(chat.chatId)) {
      return false;
    }
    this.chats.push(chat);
    this.saveChats();
    return true;
  }

  unregisterChat(chatId: number): boolean {
    const index = this.chats.findIndex((c) => c.chatId === chatId);
    if (index === -1) {
      return false;
    }
    this.chats.splice(index, 1);
    this.saveChats();
    return true;
  }

  getQuestion(questionId: string): Question | undefined {
    return this.questions.find((q) => q.UUID === questionId);
  }

  addCustomIdMessage(message: CustomIdMessage) {
    this.settings.set('customIdMessages', [...this.customIdMessages, message].slice(-MAX_CUSTOM_ID_MESSAGES));
  }

  removeCustomIdMessage(message: CustomIdMessage) {
    this.settings.set('customIdMessages', this.customIdMessages.filter(m => m.message_id !== message.message_id || m.chat_id !== message.chat_id));
  }

  addPoll(poll: Poll) {
    this.settings.set('polls', [...this.polls, poll].slice(-MAX_POLLS));
  }

  removePoll(pollId: string) {
    this.settings.set('polls', this.polls.filter(p => p.pollId !== pollId));
  }

  addBusinessConnection(connection: BusinessConnection) {
    const others = this.businessConnections.filter(c => c.userId !== connection.userId);
    this.settings.set('businessConnections', [...others, connection]);
  }

  removeBusinessConnection(userId: number) {
    this.settings.set('businessConnections', this.businessConnections.filter(c => c.userId !== userId));
  }
}
