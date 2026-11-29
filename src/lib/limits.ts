export const ALBUM_CAPACITY = 48;

export const WORD_LIMITS = { note: 24, title: 16, subtitle: 24, albumTitle: 16, opening: 80, closing: 80 } as const;

export const TONES = [1, 2, 3, 4, 5, 6] as const;
export type Tone = (typeof TONES)[number];
export const isTone = (v: unknown): v is Tone => TONES.includes(v as Tone);

export const NAME_LIMIT = 20;
export const GROUP_NAME_LIMIT = 30;
export const DRAFT_TITLE_LIMIT = 24;
export const DRAFT_LIMIT = 3;

export const INVITE_DAYS = 14;
export const RETENTION_DAYS = 30;

export const PHOTO_MAX_EDGE_PX = 2048;
export const PHOTO_JPEG_QUALITY = 0.85;
