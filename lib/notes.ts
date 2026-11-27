import { NOTE_PUBLIC_STATE_LABELS, type NotePublicState } from '@/lib/types/database';

export const PUBLIC_DESCRIPTION_MIN = 3;
export const PUBLIC_DESCRIPTION_MAX = 160;

export function validatePublicDescription(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < PUBLIC_DESCRIPTION_MIN) {
    return `Add a short description (at least ${PUBLIC_DESCRIPTION_MIN} characters).`;
  }
  if (trimmed.length > PUBLIC_DESCRIPTION_MAX) {
    return `Keep the description under ${PUBLIC_DESCRIPTION_MAX} characters.`;
  }
  return null;
}

export function noteStateLabel(state: NotePublicState): string {
  return NOTE_PUBLIC_STATE_LABELS[state] ?? 'Private';
}

export function shareUrl(token: string, origin = ''): string {
  return `${origin}/notes/share/${token}`;
}
