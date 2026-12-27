// "Save" for a file made in the app: Android's own page or its gallery, the laptop's "Save as", or a download.
import { isAndroid } from './native';
import { savePhoneFile, savePhonePicture } from './phone';

/** 'saved': the file is there. 'asked': the browser was asked to download it, and doesn't tell. 'no': he went back. */
export type FileSaved = 'saved' | 'asked' | 'no';
type SavePicker = (o: object) => Promise<{ createWritable(): Promise<{ write(d: Blob | string): Promise<void>; close(): Promise<void> }> }>;
interface Kind {
  about: string;
  type: `${string}/${string}`;
  end: `.${string}`;
}

export async function saveText(name: string, text: string, kind: Kind): Promise<FileSaved> {
  if (isAndroid()) return (await savePhoneFile(name, text)) ? 'saved' : 'no';
  return saveHere(name, text, kind);
}
/** On the phone it goes straight to the gallery. */
export async function savePicture(name: string, picture: Blob): Promise<FileSaved> {
  if (isAndroid()) return (await savePhonePicture(name, await base64(picture))) ? 'saved' : 'no';
  return saveHere(name, picture, { about: 'Picture', type: 'image/png', end: '.png' });
}

async function saveHere(name: string, file: Blob | string, { about, type, end }: Kind): Promise<FileSaved> {
  const pick = (window as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  if (pick) {
    try {
      const out = await (await pick.call(window, { suggestedName: name, startIn: 'downloads', types: [{ description: about, accept: { [type]: [end] } }] })).createWritable();
      await out.write(file);
      await out.close();
      return 'saved';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'no';
      // Not allowed here: download it instead.
    }
  }
  const url = URL.createObjectURL(typeof file === 'string' ? new Blob([file], { type }) : file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'asked';
}
async function base64(b: Blob): Promise<string> {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}
