import {Api} from 'grammy';

/** Adds the commands of the app to the command menu of the bot. Commands that the user added stay unchanged. */
export async function registerCommands(api: Api, translate: (key: string) => string) {
  const commands = await api.getMyCommands();
  const missing = ['start', 'registertopic'].filter((name) => !commands.some(({command}) => command === name));
  if (missing.length > 0) {
    await api.setMyCommands([
      ...commands,
      ...missing.map((command) => ({command, description: translate(`commands.${command}`)}))
    ]);
  }
}
