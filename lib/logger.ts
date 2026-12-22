import {App} from 'homey';
import Utils from '../utils';

const MAX_ENTRIES = 100;

export enum LogType { Info, Error }

/** Stores the latest log entries for the settings page. */
export default class Logger {
  constructor(private readonly settings: App['homey']['settings']) {
  }

  write(message: unknown, type: LogType) {
    const entry = {
      date: new Date().toLocaleString('en-GB'),
      type,
      message: message instanceof Error ? message.stack : message
    };
    const history = Utils.parseArraySetting<unknown>(this.settings.get('logEntries')) ?? [];
    this.settings.set('logEntries', [entry, ...history].slice(0, MAX_ENTRIES));
  }
}
