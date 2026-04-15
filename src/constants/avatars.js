/**
 * Avatar catalog — 24 unique personality avatars
 * Each avatar has: id, emoji, name, tagline, color (primary),
 * gradient (background pastel gradient), textColor (for contrast)
 */

export const AVATARS = [
  { id: 'party',    emoji: '🥳', name: 'Party Legend',  tagline: 'Life of the party',   color: '#EC4899', gradient: ['#FCE7F3', '#FBCFE8'] },
  { id: 'unicorn',  emoji: '🦄', name: 'Magic Horn',    tagline: 'Pure rainbow magic',  color: '#8B5CF6', gradient: ['#EDE9FE', '#DDD6FE'] },
  { id: 'bot',      emoji: '🤖', name: 'Cyber Beep',    tagline: 'Tech wizardry',       color: '#3B82F6', gradient: ['#DBEAFE', '#BFDBFE'] },
  { id: 'alien',    emoji: '👽', name: 'Space Buddy',   tagline: 'From beyond',         color: '#10B981', gradient: ['#D1FAE5', '#A7F3D0'] },
  { id: 'wizard',   emoji: '🧙', name: 'Moon Wizard',   tagline: 'Master of spells',    color: '#6366F1', gradient: ['#E0E7FF', '#C7D2FE'] },
  { id: 'fox',      emoji: '🦊', name: 'Sly Foxie',     tagline: 'Crafty hustler',      color: '#F97316', gradient: ['#FFEDD5', '#FED7AA'] },
  { id: 'octo',     emoji: '🐙', name: 'Octo Pal',      tagline: 'Eight hugs ready',    color: '#EC4899', gradient: ['#FCE7F3', '#FBCFE8'] },
  { id: 'artist',   emoji: '🎨', name: 'Mini Monet',    tagline: 'Born to create',      color: '#F59E0B', gradient: ['#FEF3C7', '#FDE68A'] },
  { id: 'flame',    emoji: '🔥', name: 'Flame Vibe',    tagline: 'On fire today',       color: '#EF4444', gradient: ['#FEE2E2', '#FECACA'] },
  { id: 'pizza',    emoji: '🍕', name: 'Pizza Hero',    tagline: 'Slice of life',       color: '#F59E0B', gradient: ['#FEF3C7', '#FCD34D'] },
  { id: 'vampire',  emoji: '🧛', name: 'Night Prince',  tagline: 'Sip happens',         color: '#DC2626', gradient: ['#FEE2E2', '#FCA5A5'] },
  { id: 'hero',     emoji: '🦸', name: 'Super You',     tagline: 'Cape mode: ON',       color: '#3B82F6', gradient: ['#DBEAFE', '#93C5FD'] },
  { id: 'mermaid',  emoji: '🧜', name: 'Sea Vibes',     tagline: 'Tail of tales',       color: '#06B6D4', gradient: ['#CFFAFE', '#A5F3FC'] },
  { id: 'dragon',   emoji: '🐉', name: 'Tiny Dragon',   tagline: 'Breathes fire',       color: '#10B981', gradient: ['#D1FAE5', '#6EE7B7'] },
  { id: 'ghost',    emoji: '👻', name: 'Boo Crew',      tagline: 'Spooky but cute',     color: '#A78BFA', gradient: ['#F3F0FF', '#DDD6FE'] },
  { id: 'cowboy',   emoji: '🤠', name: 'Cowpoke',       tagline: 'Yeehaw vibes',        color: '#D97706', gradient: ['#FEF3C7', '#FCD34D'] },
  { id: 'dino',     emoji: '🦖', name: 'Dino Bro',      tagline: 'R A W R',              color: '#14B8A6', gradient: ['#CCFBF1', '#99F6E4'] },
  { id: 'gamer',    emoji: '🎮', name: 'Gamer OP',      tagline: 'High score always',   color: '#8B5CF6', gradient: ['#EDE9FE', '#C4B5FD'] },
  { id: 'ninja',    emoji: '🥷', name: 'Stealth One',   tagline: 'Swift and silent',    color: '#475569', gradient: ['#E2E8F0', '#CBD5E1'] },
  { id: 'taco',     emoji: '🌮', name: 'Taco Tuesday',  tagline: 'Extra spicy',         color: '#F59E0B', gradient: ['#FEF3C7', '#FDE68A'] },
  { id: 'butterfly',emoji: '🦋', name: 'Butter Fly',    tagline: 'Free spirit',         color: '#EC4899', gradient: ['#FCE7F3', '#DBEAFE'] },
  { id: 'donut',    emoji: '🍩', name: 'Sweet Tooth',   tagline: 'Donut worry',         color: '#F472B6', gradient: ['#FCE7F3', '#FBCFE8'] },
  { id: 'rockstar', emoji: '🎸', name: 'Rock Star',     tagline: 'Amplified mood',      color: '#BE185D', gradient: ['#FCE7F3', '#F9A8D4'] },
  { id: 'moon',     emoji: '🌙', name: 'Moon Child',    tagline: 'Dreamy soul',         color: '#6366F1', gradient: ['#E0E7FF', '#C7D2FE'] },
];

// Helper: find an avatar by id (or by emoji+color fallback for legacy data)
export function findAvatar(id, emoji) {
  if (id) {
    const byId = AVATARS.find(a => a.id === id);
    if (byId) return byId;
  }
  if (emoji) {
    return AVATARS.find(a => a.emoji === emoji) || null;
  }
  return null;
}

// First 4 avatars shown as a preview in EditProfileScreen
export const FEATURED_AVATARS = AVATARS.slice(0, 4);
