import { describe, expect, it } from 'vitest';
import {
  driveFileId,
  driveOpenUrl,
  drivePreviewUrl,
  isDriveLink,
} from './book-library';

const id = '1AbCdEfGhIjKlMnOpQrStUvWxYz';

describe('driveFileId', () => {
  it('reads file view links', () => {
    expect(driveFileId(`https://drive.google.com/file/d/${id}/view?usp=sharing`)).toBe(id);
  });

  it('reads preview links', () => {
    expect(driveFileId(`https://drive.google.com/file/d/${id}/preview`)).toBe(id);
  });

  it('reads open links with an id query', () => {
    expect(driveFileId(`https://drive.google.com/open?id=${id}`)).toBe(id);
  });

  it('reads uc links with an id query', () => {
    expect(driveFileId(`https://drive.google.com/uc?export=download&id=${id}`)).toBe(id);
  });

  it('rejects invalid links', () => {
    expect(driveFileId('https://example.com/file')).toBeNull();
    expect(driveFileId('https://drive.google.com/file/d/short/view')).toBeNull();
    expect(driveFileId('not a url')).toBeNull();
    expect(driveFileId(null)).toBeNull();
  });
});

describe('drive URLs', () => {
  it('normalizes preview and open links', () => {
    expect(drivePreviewUrl(`https://drive.google.com/open?id=${id}`)).toBe(
      `https://drive.google.com/file/d/${id}/preview`,
    );
    expect(driveOpenUrl(`https://drive.google.com/file/d/${id}/preview`)).toBe(
      `https://drive.google.com/file/d/${id}/view`,
    );
  });

  it('validates only public Google Drive files', () => {
    expect(isDriveLink(`https://drive.google.com/file/d/${id}/view`)).toBe(true);
    expect(isDriveLink('https://docs.google.com/document/d/abc')).toBe(false);
  });
});
