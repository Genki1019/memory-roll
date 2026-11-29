const DROP = new Set([0xe1, 0xed, 0xfe]);

export function stripJpegMetadata(src: Buffer): Buffer | null {
  if (src[0] !== 0xff || src[1] !== 0xd8) return null;
  const parts: Buffer[] = [src.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= src.length) {
    if (src[i] !== 0xff) return null;
    const marker = src[i + 1];
    if (marker === 0xda) {
      parts.push(src.subarray(i));
      return Buffer.concat(parts);
    }
    const end = i + 2 + src.readUInt16BE(i + 2);
    if (end > src.length) return null;
    if (!DROP.has(marker)) parts.push(src.subarray(i, end));
    i = end;
  }
  return null;
}
