// The 87 pictures from the Figma avatar set (public/assets/avatars/<key>.webp), in the prototype's order.
export const AVATARS = ['ana', 'a02', 'a03', 'rosa', 'a05', 'a06', 'kim', 'a08', 'a09', 'a10', 'a11', 'a12', 'bea', 'a14', 'lena', 'theo', 'a17', 'priya', 'nia', 'a20', 'a21', 'gus', 'a23', 'a24', 'a25', 'a26', 'a27', 'june', 'a29', 'a30', 'sam', 'a32', 'jo', 'omar', 'a35', 'a36', 'lou', 'a38', 'a39', 'hope', 'a41', 'a42', 'hayley', 'a44', 'extra9', 'ariel', 'a47', 'a48', 'ardelle', 'a50', 'extra8', 'jenna', 'extra7', 'a54', 'staci', 'a56', 'extra6', 'a58', 'a59', 'a60', 'a61', 'a62', 'a63', 'a64', 'you', 'a66', 'extra5', 'a68', 'a69', 'a70', 'a71', 'a72', 'a73', 'a74', 'a75', 'a76', 'extra4', 'a78', 'maya', 'a80', 'extra3', 'a82', 'extra2', 'dana', 'a85', 'a86', 'extra1'] as const;

/** "Animals and treats"; everything else is "People". */
export const ANIMALS: readonly string[] = ['a61', 'a62', 'a63', 'a64', 'you', 'a66', 'extra5', 'a68', 'a69', 'a70', 'a71', 'a72', 'a73', 'a74', 'a75', 'a76', 'extra4', 'a78', 'maya', 'a80', 'extra3', 'a82', 'extra2', 'dana', 'a85', 'a86', 'extra1', 'extra7'];

/** The quick-pick row on Start and Join. */
export const QUICK = ['you', 'extra9', 'sam', 'hope', 'extra2', 'lena', 'a03', 'dana', 'extra5'];

export type AvatarFilter = 'all' | 'people' | 'animals';
export const filterAvatars = (f: AvatarFilter) =>
  AVATARS.filter((k) => f === 'all' || (f === 'animals') === ANIMALS.includes(k));

export const isAvatar = (k: string | null | undefined): k is string => !!k && (AVATARS as readonly string[]).includes(k);
