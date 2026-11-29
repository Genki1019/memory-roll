export const photoPrefix = (albumId: string) => `albums/${albumId}/`;

export async function deleteAlbumPhotos(bucket: R2Bucket, albumId: string) {
  const listed = await bucket.list({ prefix: photoPrefix(albumId) });
  if (listed.objects.length > 0) await bucket.delete(listed.objects.map((o) => o.key));
}
