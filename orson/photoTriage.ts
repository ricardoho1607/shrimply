export type OrsonPhotoCategory = 'shrimp' | 'feed_tray' | 'water_color' | 'microscope';

export type OrsonPhotoAttachment = {
  uploadId: string;
  category: OrsonPhotoCategory;
  fileName?: string;
  mimeType?: string;
};

export const ORSON_PHOTO_CATEGORIES: ReadonlyArray<{
  id: OrsonPhotoCategory;
  labelEn: string;
  labelId: string;
  defaultPromptEn: string;
  defaultPromptId: string;
}> = [
  {
    id: 'shrimp',
    labelEn: 'Shrimp check',
    labelId: 'Cek udang',
    defaultPromptEn: 'Inspect this shrimp photo (gut, hepatopancreas, gills, shell) alongside this pond history and tell me what to check next.',
    defaultPromptId: 'Periksa foto udang ini (usus, hepatopankreas, insang, cangkang) bersama riwayat kolam dan beri tahu langkah cek selanjutnya.',
  },
  {
    id: 'feed_tray',
    labelEn: 'Feed tray (anco)',
    labelId: 'Anco pakan',
    defaultPromptEn: 'Review this feed tray (anco) photo with recent feed and water trends and tell me what to check before the next feeding.',
    defaultPromptId: 'Tinjau foto anco pakan ini bersama tren pakan dan air terbaru, lalu beri tahu apa yang harus dicek sebelum pemberian pakan berikutnya.',
  },
  {
    id: 'water_color',
    labelEn: 'Water color',
    labelId: 'Warna air',
    defaultPromptEn: 'Inspect this pond water color and surface photo alongside recent transparency, pH, and DO readings.',
    defaultPromptId: 'Periksa foto warna air dan permukaan kolam ini bersama catatan kecerahan, pH, dan DO terbaru.',
  },
  {
    id: 'microscope',
    labelEn: 'Microscope',
    labelId: 'Mikroskop',
    defaultPromptEn: 'Review this microscope photo alongside recent lab and water records, and note what requires lab confirmation.',
    defaultPromptId: 'Tinjau foto mikroskop ini bersama data lab dan air terbaru, serta sebutkan hal yang perlu konfirmasi lab.',
  },
];

export const getPhotoCategoryMeta = (category: OrsonPhotoCategory) =>
  ORSON_PHOTO_CATEGORIES.find((item) => item.id === category) ?? ORSON_PHOTO_CATEGORIES[0];

export const isAllowedTriageImage = (mimeType: string, sizeBytes: number): boolean =>
  ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType.toLowerCase()) &&
  sizeBytes > 0 &&
  sizeBytes <= 10 * 1024 * 1024;
