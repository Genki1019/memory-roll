export async function fetchBlob(src: string) {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`photo ${res.status}`);
  return res.blob();
}
