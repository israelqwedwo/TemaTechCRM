// Sticker avatars everyone can pick. Students and customers are limited to these (no photos).
export const STICKER_GROUPS = [
  { name: 'People', items: ['😀', '😎', '🤓', '😊', '🥳', '😇', '🤠', '🧑🏾‍💻', '👩🏾‍💻', '🧑🏾‍🔧', '👩🏾‍🔧', '🧑🏾‍🎓', '👩🏾‍🎓', '🧑🏾‍🏫', '👩🏾‍🏫', '👨🏾‍💼', '👩🏾‍💼', '🧑🏾‍🍳', '👩🏾‍🎨', '🧑🏾‍🚀'] },
  { name: 'Tools & trades', items: ['🔧', '🛠️', '🔨', '⚙️', '🔌', '💡', '⚡', '🔥', '🪚', '🧰', '🏗️', '🚜', '🚗', '🔩', '📐', '🧵', '✂️', '📷', '🖥️', '🔋'] },
  { name: 'School & goals', items: ['📚', '🎓', '✏️', '🧪', '🔬', '🧠', '🎯', '🏆', '🥇', '🚀', '🌟', '✨', '📈', '💼', '🧭', '🏫', '📝', '🎨', '🎵', '🥁'] },
  { name: 'Animals & nature', items: ['🦁', '🐘', '🦅', '🐆', '🦉', '🐢', '🦋', '🐝', '🌍', '🌴', '🌻', '🌈', '☀️', '🌊', '🍀', '🐬', '🦒', '🦓', '🐍', '🐙'] },
  { name: 'Fun', items: ['⚽', '🏀', '🏃🏾', '🎮', '🎧', '🎸', '🍉', '🍍', '🥭', '🍕', '🇬🇭', '❤️', '💪🏾', '🙌🏾', '🔥', '😂', '🤝🏾', '👑', '🎉', '🦾'] },
];
export const STICKER_SET = new Set(STICKER_GROUPS.flatMap((g) => g.items));
// Roles that may use an uploaded photo as their profile picture.
export const PHOTO_ROLES = ['super_admin', 'Principal', 'Registrar', 'Staff', 'Instructor', 'Teacher', 'Employer', 'Parent', 'Graduate', 'PastStudent', 'editor', 'author', 'moderator'];
