import {Image} from 'homey';
import {InputFile} from 'grammy';
import {TelegramNotifications} from '../app';
import Utils from '../utils';

/** Loads the image of a Flow tag. Uses the URLs of the image only if Homey does not deliver its data. */
export async function loadTagImage(app: TelegramNotifications, image: Image): Promise<InputFile> {
  try {
    const chunks: Buffer[] = [];
    for await (const chunk of await image.getStream()) {
      chunks.push(Buffer.from(chunk));
    }
    const data = Buffer.concat(chunks);
    if (data.length > 0) {
      return new InputFile(data, 'image.jpg');
    }
    app.log('The image of the Flow tag is empty. Trying its URLs.');
  } catch (err) {
    app.log('Homey did not deliver the image of the Flow tag. Trying its URLs. ' + err);
  }

  const cloudUrl = image.cloudUrl ?? 'https://' + await app.homey.cloud.getHomeyId() + '.connect.athom.com/api/image/' + image.id;
  for (const url of [image.localUrl, cloudUrl]) {
    if (url && await Utils.isImageValid(url)) {
      return new InputFile({url}, '');
    }
  }
  throw new Error('The image of the Flow tag is not available');
}
