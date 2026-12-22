import {FlowCardTrigger, Image} from 'homey';
import {get} from 'https';
import {pipeline} from 'stream';
import {TelegramNotifications} from '../../app';
import Utils from '../../utils';

const MAX_IMAGES = 10;

export default class ReceivePhoto {
  private images: Image[] = [];

  constructor(private app: TelegramNotifications, card: FlowCardTrigger) {
    app.botHandlers.on('message:photo', async (ctx, next) => {
      if (app.data.isRegisteredChat(ctx.chat.id)) {
        // The last size is the largest one.
        const fileId = ctx.message.photo[ctx.message.photo.length - 1].file_id;
        const photo = await this.createImage(fileId);
        card.trigger({
          photo,
          caption: ctx.message.caption ?? '',
          ...Utils.messageTokens(ctx.message)
        }).catch(app.handleError);
      }
      return next();
    });
  }

  private async createImage(fileId: string): Promise<Image> {
    const image = await this.app.homey.images.createImage();
    // Do not use setUrl: the Telegram file URL contains the bot token.
    image.setStream((stream) => this.download(fileId, stream));

    this.images.push(image);
    if (this.images.length > MAX_IMAGES) {
      await this.images.shift()?.unregister();
    }
    return image;
  }

  private async download(fileId: string, stream: NodeJS.WritableStream): Promise<void> {
    if (this.app.bot === null) {
      throw new Error('Bot has failed to initialize');
    }
    const {token, api} = this.app.bot;
    const file = await api.getFile(fileId);
    return new Promise((resolve, reject) => {
      get(`https://api.telegram.org/file/bot${token}/${file.file_path}`, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`Photo download failed with status ${res.statusCode}`));
          return;
        }
        // Resolve when the download starts. Homey reads the stream while it is written.
        resolve();
        pipeline(res, stream, (err) => {
          if (err) this.app.error(err);
        });
      }).on('error', reject);
    });
  }
}
