'use client';

import { useState } from 'react';
import { BookCover } from '@/components/BookCover';
import { CloseIcon, PdfIcon } from '@/components/Icons';
import { MultiSelectDropdown } from '@/components/admin/MultiSelectDropdown';
import { useRouter } from '@/lib/i18n/routing';
import { createClient } from '@/lib/supabase/client';
import { cardGlow, cardSurface, primaryButton, secondaryButton } from '@/lib/ui';
import {
  BOOK_PDF_LANGUAGES,
  formatBookPdfLanguage,
  type Book,
  type BookAuthorLink,
  type BookExplanationLink,
  type BookPdf,
  type Scholar,
  type Subject,
} from '@/lib/types/database';

interface BookManagerProps {
  books: Book[];
  subjects: Pick<Subject, 'id' | 'name_en'>[];
  scholars: Pick<Scholar, 'id' | 'name_en'>[];
  authorLinks: BookAuthorLink[];
  explanationLinks: BookExplanationLink[];
  bookPdfs: BookPdf[];
}

interface PdfDraft {
  key: string;
  language: string;
  label: string;
  pdfUrl: string;
}

interface FormState {
  id: string;
  titleEn: string;
  titleMl: string;
  titleAr: string;
  author: string;
  slug: string;
  originalLanguage: string;
  subjectId: string;
  description: string;
  pdfs: PdfDraft[];
  thumbnailUrl: string;
  authorIds: string[];
  translatorIds: string[];
  explanationIds: string[];
  sourceIds: string[];
}

const inputClass =
  'w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none';

function newId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `book-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function newPdfRow(language = 'ar', pdfUrl = '', label = ''): PdfDraft {
  return {
    key: newId(),
    language,
    label,
    pdfUrl,
  };
}

function blankForm(): FormState {
  return {
    id: newId(),
    titleEn: '',
    titleMl: '',
    titleAr: '',
    author: '',
    slug: '',
    originalLanguage: 'ar',
    subjectId: '',
    description: '',
    pdfs: [],
    thumbnailUrl: '',
    authorIds: [],
    translatorIds: [],
    explanationIds: [],
    sourceIds: [],
  };
}

export function BookManager({
  books,
  subjects,
  scholars,
  authorLinks,
  explanationLinks,
  bookPdfs,
}: BookManagerProps) {
  const router = useRouter();
  const [form, setForm] = useState<FormState | null>(null);
  const [editing, setEditing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const scholarOptions = scholars.map((scholar) => ({ id: scholar.id, name: scholar.name_en }));
  const bookOptions = books.map((book) => ({ id: book.id, name: book.title_en }));

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => (previous ? { ...previous, [key]: value } : previous));
  }

  function addPdfRow() {
    setForm((previous) =>
      previous
        ? { ...previous, pdfs: [...previous.pdfs, newPdfRow(previous.originalLanguage || 'ar')] }
        : previous,
    );
  }

  function updatePdfRow(key: string, patch: Partial<Omit<PdfDraft, 'key'>>) {
    setForm((previous) =>
      previous
        ? {
            ...previous,
            pdfs: previous.pdfs.map((row) => (row.key === key ? { ...row, ...patch } : row)),
          }
        : previous,
    );
  }

  function removePdfRow(key: string) {
    setForm((previous) =>
      previous
        ? { ...previous, pdfs: previous.pdfs.filter((row) => row.key !== key) }
        : previous,
    );
  }

  function openCreate() {
    setForm(blankForm());
    setEditing(false);
    setFile(null);
    setError('');
    setMessage('');
  }

  function openEdit(book: Book) {
    const authors = authorLinks
      .filter((link) => link.book_id === book.id && link.role === 'author')
      .map((link) => link.scholar_id);
    const translators = authorLinks
      .filter((link) => link.book_id === book.id && link.role === 'translator')
      .map((link) => link.scholar_id);
    const explanations = explanationLinks
      .filter((link) => link.source_book_id === book.id)
      .map((link) => link.explanation_book_id);
    const sources = explanationLinks
      .filter((link) => link.explanation_book_id === book.id)
      .map((link) => link.source_book_id);

    const existingPdfs = bookPdfs
      .filter((pdf) => pdf.book_id === book.id)
      .map((pdf) => newPdfRow(pdf.language, pdf.pdf_url, pdf.label ?? ''));
    const fallbackPdfs =
      existingPdfs.length > 0
        ? existingPdfs
        : book.pdf_url
          ? [newPdfRow(book.original_language || 'ar', book.pdf_url, '')]
          : [];

    setForm({
      id: book.id,
      titleEn: book.title_en,
      titleMl: book.title_ml ?? '',
      titleAr: book.title_ar ?? '',
      author: book.author ?? '',
      slug: book.slug,
      originalLanguage: book.original_language,
      subjectId: book.subject_id ?? '',
      description: book.description ?? '',
      pdfs: fallbackPdfs,
      thumbnailUrl: book.thumbnail_url ?? '',
      authorIds: authors,
      translatorIds: translators,
      explanationIds: explanations,
      sourceIds: sources,
    });
    setEditing(true);
    setFile(null);
    setError('');
    setMessage('');
  }

  function closeForm() {
    setForm(null);
    setFile(null);
  }

  async function uploadThumbnail(bookId: string): Promise<string | null> {
    if (!file) return null;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw new Error('Use a JPG, PNG, or WebP image.');
    }
    if (file.size > 5 * 1024 * 1024) throw new Error('Thumbnail must be under 5 MB.');

    const supabase = createClient();
    const path = `books/${bookId}/thumbnail`;
    const { error: uploadError } = await supabase.storage
      .from('book-thumbnails')
      .upload(path, file, { upsert: true, contentType: file.type });
    if (uploadError) {
      if (/bucket not found/i.test(uploadError.message)) {
        throw new Error(
          'Storage bucket "book-thumbnails" not found. Run supabase/migrations/0013_book_library.sql in your Supabase SQL Editor.',
        );
      }
      throw uploadError;
    }

    return supabase.storage.from('book-thumbnails').getPublicUrl(path).data.publicUrl;
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const thumbnailUrl = (await uploadThumbnail(form.id)) ?? form.thumbnailUrl;
      const cleanedPdfs = form.pdfs
        .filter((row) => row.pdfUrl.trim().length > 0)
        .map((row) => ({
          language: row.language.trim() || 'ar',
          label: row.label.trim() || null,
          pdfUrl: row.pdfUrl.trim(),
        }));

      const response = await fetch('/api/admin/books', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          pdfUrl: cleanedPdfs[0]?.pdfUrl ?? null,
          pdfs: cleanedPdfs,
          thumbnailUrl,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not save book.');

      update('thumbnailUrl', thumbnailUrl);
      setFile(null);
      setMessage('Book saved.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save book.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(book: Book) {
    if (!window.confirm(`Delete ${book.title_en}? This cannot be undone.`)) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/books?id=${book.id}`, { method: 'DELETE' });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not delete book.');
      if (form?.id === book.id) closeForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete book.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">{books.length} kitab(s) in the library.</p>
        <button type="button" onClick={openCreate} className={primaryButton}>
          Add book
        </button>
      </div>

      {form && (
        <section className={`${cardSurface} ${cardGlow} space-y-5 p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-en-display text-xl font-semibold text-ink">
              {editing ? 'Edit book' : 'New book'}
            </h2>
            <button type="button" onClick={closeForm} className="text-sm text-ink-muted hover:text-ink">
              Close
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-ink">
              English title *
              <input
                dir="auto"
                value={form.titleEn}
                onChange={(event) => update('titleEn', event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink">
              Arabic title
              <input
                dir="rtl"
                lang="ar"
                value={form.titleAr}
                onChange={(event) => update('titleAr', event.target.value)}
                className={`${inputClass} font-ar-display`}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink">
              Malayalam title
              <input
                dir="ltr"
                lang="ml"
                value={form.titleMl}
                onChange={(event) => update('titleMl', event.target.value)}
                className={`${inputClass} font-ml-display`}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink">
              Legacy author text
              <input
                dir="auto"
                value={form.author}
                onChange={(event) => update('author', event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink">
              Slug
              <input
                value={form.slug}
                onChange={(event) => update('slug', event.target.value)}
                placeholder="Auto-generated when blank"
                className={inputClass}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink">
              Original language
              <input
                value={form.originalLanguage}
                onChange={(event) => update('originalLanguage', event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink">
              Subject
              <select
                value={form.subjectId}
                onChange={(event) => update('subjectId', event.target.value)}
                className={inputClass}
              >
                <option value="">No subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name_en}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-ink">
              Thumbnail image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink sm:col-span-2 lg:col-span-3">
              Description
              <textarea
                dir="auto"
                rows={3}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <div className="space-y-3 rounded-xl border border-line bg-bg/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-ink">PDF Editions (Multiple Languages)</h3>
                <p className="text-[11px] text-ink-muted">
                  Add public Google Drive PDF links for Arabic, Malayalam, English, or other editions.
                </p>
              </div>
              <button type="button" onClick={addPdfRow} className={`${secondaryButton} px-3 py-1.5 text-xs`}>
                + Add PDF
              </button>
            </div>

            {form.pdfs.length === 0 ? (
              <p className="text-xs text-ink-muted">No PDFs linked yet. Click &ldquo;+ Add PDF&rdquo; to attach one.</p>
            ) : (
              <div className="space-y-2.5">
                {form.pdfs.map((row, idx) => (
                  <div
                    key={row.key}
                    className="grid gap-2 rounded-lg border border-line bg-surface p-3 sm:grid-cols-[8.5rem_10rem_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <select
                      aria-label={`PDF ${idx + 1} language`}
                      value={row.language}
                      onChange={(event) => updatePdfRow(row.key, { language: event.target.value })}
                      className={inputClass}
                    >
                      {BOOK_PDF_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label={`PDF ${idx + 1} edition label`}
                      value={row.label}
                      onChange={(event) => updatePdfRow(row.key, { label: event.target.value })}
                      placeholder="Label (optional)"
                      className={inputClass}
                    />
                    <div className="flex items-center gap-2">
                      <PdfIcon className="h-4 w-4 shrink-0 text-gold" />
                      <input
                        aria-label={`PDF ${idx + 1} Google Drive URL`}
                        value={row.pdfUrl}
                        onChange={(event) => updatePdfRow(row.key, { pdfUrl: event.target.value })}
                        placeholder="https://drive.google.com/file/d/.../view"
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removePdfRow(row.key)}
                      aria-label="Remove PDF"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-ink-muted hover:border-red-400/60 hover:text-red-600"
                    >
                      <CloseIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {form.thumbnailUrl && (
            <div className="w-28">
              <BookCover src={form.thumbnailUrl} title={form.titleEn} />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <MultiSelectDropdown
              label="Authors"
              options={scholarOptions}
              selected={form.authorIds}
              onChange={(ids) => update('authorIds', ids)}
              placeholder="Select authors…"
            />
            <MultiSelectDropdown
              label="Translators"
              options={scholarOptions}
              selected={form.translatorIds}
              onChange={(ids) => update('translatorIds', ids)}
              placeholder="Select translators…"
            />
            <MultiSelectDropdown
              label="Explanation books"
              options={bookOptions.filter((option) => option.id !== form.id)}
              selected={form.explanationIds}
              onChange={(ids) => update('explanationIds', ids)}
              placeholder="Select sharh books…"
              help="Sharhs that explain this kitab."
            />
            <MultiSelectDropdown
              label="Explains these kitabs"
              options={bookOptions.filter((option) => option.id !== form.id)}
              selected={form.sourceIds}
              onChange={(ids) => update('sourceIds', ids)}
              placeholder="Select source kitabs…"
              help="Source texts this book explains."
            />
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}
          {message && (
            <p className="text-xs text-green" aria-live="polite">
              {message}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void save()} disabled={saving} className={primaryButton}>
              {saving ? 'Saving…' : 'Save book'}
            </button>
            <button type="button" onClick={closeForm} className={secondaryButton}>
              Cancel
            </button>
          </div>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {books.map((book) => {
          const pdfs = bookPdfs.filter((p) => p.book_id === book.id);
          const pdfCount = pdfs.length > 0 ? pdfs.length : book.pdf_url ? 1 : 0;
          return (
            <article key={book.id} className={`${cardSurface} flex flex-col gap-3 p-4`}>
              <div className="flex gap-3">
                <div className="w-20 shrink-0">
                  <BookCover src={book.thumbnail_url} title={book.title_en} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p dir="auto" className="truncate font-en-display text-sm font-semibold text-ink">
                    {book.title_en}
                  </p>
                  <p className="text-[11px] text-ink-muted">{book.slug}</p>
                  {pdfCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-green">
                      <PdfIcon className="h-3 w-3" />
                      {pdfs.length > 1
                        ? `${pdfs.length} PDFs (${pdfs.map((p) => formatBookPdfLanguage(p.language)).join(', ')})`
                        : pdfs.length === 1
                          ? `${formatBookPdfLanguage(pdfs[0].language)} PDF`
                          : 'PDF linked'}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-auto flex flex-wrap gap-2">
                <button type="button" onClick={() => openEdit(book)} className={secondaryButton}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void remove(book)}
                  disabled={saving}
                  className="rounded-full border border-line px-4 py-2 text-sm text-ink-muted hover:border-gold/60 hover:text-ink disabled:opacity-60"
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
