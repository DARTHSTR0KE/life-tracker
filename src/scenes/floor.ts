// The last row of a picture is the floor (or the street): its colour goes on below it.
const known = new Map<string, Promise<string | undefined>>();

export function floorOf(src: string): Promise<string | undefined> {
  let p = known.get(src);
  if (!p) known.set(src, (p = read(src)));
  return p;
}

async function read(src: string): Promise<string | undefined> {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, img.naturalHeight - 6, img.naturalWidth, 6, 0, 0, 1, 1);
    const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
    return `rgb(${r} ${gr} ${b})`;
  } catch {
    return undefined;
  }
}
