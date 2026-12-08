/**
 * Strip pictorial emoji characters and zero-width joiners/variation selectors
 * while preserving English, numbers, and Tamil Unicode characters.
 */
export const stripEmojis = (text) => {
  if (typeof text !== 'string') return '';
  return text
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

