import {App} from 'homey';
import Utils from '../utils';

/** Copies the 2.X arrays to their new keys once. The old values stay unchanged, so a downgrade is possible. */
export function migrateSettings(settings: App['homey']['settings'], onError: (message: string) => void) {
  for (const [oldKey, newKey] of [['users', 'chats'], ['questions', 'questionList'], ['logs', 'logEntries']]) {
    const oldValue = settings.get(oldKey) ?? null;
    if (oldValue === null || (settings.get(newKey) ?? null) !== null) {
      continue;
    }
    let json = typeof oldValue === 'string' ? oldValue : JSON.stringify(oldValue);
    if (oldKey === 'users') {
      // Very old versions stored the chat ID as userId.
      json = json.replace(/"userId":/g, '"chatId":');
    }
    const migrated = Utils.parseArraySetting(json);
    if (migrated === null) {
      onError(`Setting "${oldKey}" is invalid and was not migrated.`);
      continue;
    }
    settings.set(newKey, migrated);
  }
}
