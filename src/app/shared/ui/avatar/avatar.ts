// Helpers for initials avatars (`.avatar` in styles/components). Presentation only: moved here when
// Students became the third feature to need them (B1).

/** "Amelia Hart" → "AH", for initials avatars. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase())
    .join('');
}

// Soft tones for initials avatars. Danger is left out, so a colour never reads as a warning.
const avatarTones = ['bg-label-primary', 'bg-label-success', 'bg-label-info', 'bg-label-warning'] as const;

/** A stable soft tone per id, so the same person keeps one colour on every page. */
export function avatarTone(id: string): string {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return avatarTones[Math.abs(hash) % avatarTones.length];
}
