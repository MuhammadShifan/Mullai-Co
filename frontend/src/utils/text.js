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

/**
 * Generates uppercase initials from a user's display name:
 * - Single-word name -> first letter ("F")
 * - Multi-word name -> first letter of first two words ("MS")
 * - Returns "" if no valid name is present
 */
export const getUserInitials = (name) => {
  const cleaned = String(name || '').trim();
  if (!cleaned || cleaned.startsWith('Customer (')) return '';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0][0].toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

