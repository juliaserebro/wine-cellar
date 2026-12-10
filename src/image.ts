/** Shrinks a phone photo to at most `max` px on the long side and returns JPEG. */
export async function shrinkPhoto(file: File, max = 1600): Promise<{ blob: Blob; base64: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not read photo"))), "image/jpeg", 0.85)
  );
  const base64 = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
  return { blob, base64 };
}
