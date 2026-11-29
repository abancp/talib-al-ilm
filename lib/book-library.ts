const DRIVE_HOST = 'drive.google.com';

function cleanFileId(value: string | null): string | null {
  const id = decodeURIComponent(value ?? '').trim();
  return /^[A-Za-z0-9_-]{10,}$/.test(id) ? id : null;
}

export function driveFileId(input: string | null | undefined): string | null {
  if (!input?.trim()) return null;

  try {
    const url = new URL(input.trim());
    if (url.protocol !== 'https:' || url.hostname !== DRIVE_HOST) return null;

    const segments = url.pathname.split('/').filter(Boolean);
    const fileIndex = segments.indexOf('d');
    if (fileIndex >= 0) {
      const fromPath = cleanFileId(segments[fileIndex + 1] ?? null);
      if (fromPath) return fromPath;
    }

    return cleanFileId(url.searchParams.get('id'));
  } catch {
    return null;
  }
}

export function drivePreviewUrl(input: string | null | undefined): string | null {
  const id = driveFileId(input);
  return id ? `https://drive.google.com/file/d/${id}/preview` : null;
}

export function driveOpenUrl(input: string | null | undefined): string | null {
  const id = driveFileId(input);
  return id ? `https://drive.google.com/file/d/${id}/view` : null;
}

export function isDriveLink(input: string | null | undefined): boolean {
  return driveFileId(input) !== null;
}
