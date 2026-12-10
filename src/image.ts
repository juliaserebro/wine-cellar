/** Shrinks a phone photo to at most `max` px on the long side and returns JPEG plus the canvas. */
export async function shrinkPhoto(file: File, max = 1600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await toJpeg(canvas);
  const base64 = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
  return { blob, base64, canvas };
}

export type Box = { x: number; y: number; width: number; height: number };

/** Cuts one bottle out of a shelf photo, with a little margin around it. */
export async function cropBox(src: HTMLCanvasElement, box: Box): Promise<Blob> {
  const padX = box.width * 0.12, padY = box.height * 0.04;
  const x = Math.max(0, Math.round(box.x - padX));
  const y = Math.max(0, Math.round(box.y - padY));
  const w = Math.min(src.width - x, Math.round(box.width + 2 * padX));
  const h = Math.min(src.height - y, Math.round(box.height + 2 * padY));
  if (w < 20 || h < 20) return toJpeg(src);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(src, x, y, w, h, 0, 0, w, h);
  return toJpeg(c);
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not read photo"))), "image/jpeg", 0.85));
}
