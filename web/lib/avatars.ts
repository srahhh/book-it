// The 130 portraits from the Figma "Avatar portrait" set (public/assets/avatars/<key>.webp), in Figma's order.
// Keys from the first set were kept and given new pictures, so pictures people already chose still resolve.
export const AVATARS = ['ana', 'a02', 'a03', 'rosa', 'a05', 'a06', 'kim', 'a08', 'a09', 'a10', 'a11', 'a12', 'bea', 'a14', 'theo', 'a17', 'sam', 'nia', 'a20', 'a21', 'gus', 'a23', 'a24', 'you', 'a25', 'a26', 'a27', 'june', 'a29', 'priya', 'a30', 'a32', 'omar', 'a35', 'a36', 'lou', 'lena', 'a38', 'a39', 'hope', 'a41', 'a42', 'hayley', 'a44', 'extra9', 'ariel', 'extra7', 'a61', 'a62', 'a63', 'a64', 'a66', 'extra5', 'a47', 'a68', 'a69', 'a70', 'a48', 'a71', 'a72', 'a73', 'a74', 'a75', 'ardelle', 'a76', 'extra4', 'a78', 'a50', 'extra8', 'jenna', 'a54', 'staci', 'a56', 'extra6', 'a58', 'a59', 'a60', 'p191', 'p192', 'p193', 'p194', 'p195', 'p196', 'dana', 'p198', 'p199', 'p201', 'p202', 'p203', 'p204', 'p205', 'p206', 'p207', 'p208', 'p209', 'p210', 'p211', 'p212', 'p213', 'p214', 'p216', 'p217', 'p218', 'p219', 'p220', 'p221', 'p222', 'p223', 'p224', 'p225', 'p226', 'p227', 'p229', 'p230', 'a80', 'extra3', 'jo', 'a82', 'extra2', 'a85', 'a86', 'extra1', 'p239', 'p240', 'p242', 'p243', 'p244', 'maya', 'p246', 'p247'] as const;

/** "Animals and treats"; everything else is "People". */
export const ANIMALS: readonly string[] = ['extra7', 'a61', 'a62', 'a63', 'a64', 'a66', 'extra5', 'a68', 'a69', 'a70', 'a71', 'a72', 'a73', 'a74', 'a75', 'a76', 'extra4', 'a78', 'a80', 'extra3', 'jo', 'a82', 'extra2', 'a85', 'a86', 'extra1', 'p239', 'p240', 'p242', 'p243', 'p244', 'maya', 'p246', 'p247'];

/** The quick-pick row on Start and Join. */
export const QUICK = ['a26', 'you', 'a64', 'maya', 'a27', 'ariel', 'sam', 'jo', 'dana'];

export type AvatarFilter = 'all' | 'people' | 'animals';
export const filterAvatars = (f: AvatarFilter) =>
  AVATARS.filter((k) => f === 'all' || (f === 'animals') === ANIMALS.includes(k));

export const isAvatar = (k: string | null | undefined): k is string => !!k && (AVATARS as readonly string[]).includes(k);
