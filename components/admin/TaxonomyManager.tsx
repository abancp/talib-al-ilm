'use client';

import { useState } from 'react';
import { useRouter, Link } from '@/lib/i18n/routing';

export interface TaxonomyField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select';
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: Array<{ value: string; label: string }>;
  colSpan?: 1 | 2 | 3;
}

export interface TaxonomyRecord {
  id: string;
  slug: string;
  [key: string]: string | number | null;
}

interface TaxonomyManagerProps {
  kind: 'subject' | 'scholar' | 'book' | 'tag';
  singular: string;
  plural: string;
  description: string;
  records: TaxonomyRecord[];
  fields: TaxonomyField[];
  primaryField: string;
  secondaryField?: string;
  emptyMessage: string;
  previewBase?: string;
}

function emptyValues(fields: TaxonomyField[]): Record<string, string> {
  return Object.fromEntries(fields.map((field) => [field.name, '']));
}

export function TaxonomyManager({
  kind,
  singular,
  plural,
  description,
  records,
  fields,
  primaryField,
  secondaryField,
  emptyMessage,
  previewBase,
}: TaxonomyManagerProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>(() => emptyValues(fields));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function openCreate() {
    setValues(emptyValues(fields));
    setEditingId(null);
    setFormOpen(true);
    setError('');
    setMessage('');
  }

  function openEdit(record: TaxonomyRecord) {
    const next = emptyValues(fields);
    for (const field of fields) {
      const value = record[field.name];
      next[field.name] = value === null || value === undefined ? '' : String(value);
    }
    setValues(next);
    setEditingId(record.id);
    setFormOpen(true);
    setError('');
    setMessage('');
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const payload: Record<string, unknown> = { kind, ...values };
    if (editingId) payload.id = editingId;
    if (values.position !== undefined) {
      payload.position = values.position === '' ? 0 : Number(values.position);
    }
    if (values.subjectId === '') payload.subjectId = null;

    try {
      const res = await fetch('/api/admin/taxonomy', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? `Failed to save ${singular.toLowerCase()}.`);
        return;
      }

      setMessage(editingId ? `${singular} updated.` : `${singular} created.`);
      setFormOpen(false);
      setEditingId(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(record: TaxonomyRecord) {
    const label = String(record[primaryField] ?? singular);
    if (!window.confirm(`Delete “${label}”? This cannot be undone.`)) return;

    setError('');
    setMessage('');

    try {
      const params = new URLSearchParams({ kind, id: record.id });
      const res = await fetch(`/api/admin/taxonomy?${params.toString()}`, { method: 'DELETE' });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? `Failed to delete ${singular.toLowerCase()}.`);
        return;
      }

      setMessage(`${singular} deleted.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-en-display text-2xl font-semibold text-ink">{plural}</h1>
          <p className="max-w-2xl text-sm text-ink-muted">{description}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          + New {singular}
        </button>
      </div>

      {message && (
        <p className="rounded-lg border border-green/30 bg-green/10 p-3 text-sm text-ink">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-lg border border-red-500/50 bg-red-500/10 p-3 text-sm text-ink">
          {error}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink">
              {editingId ? `Edit ${singular}` : `New ${singular}`}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="text-sm text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {fields.map((field) => {
              const spanClass =
                field.colSpan === 3
                  ? 'sm:col-span-3'
                  : field.colSpan === 2
                    ? 'sm:col-span-2'
                    : '';
              const inputClass =
                'w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none';
              const fieldId = `taxonomy-${field.name}`;

              return (
                <div key={field.name} className={`space-y-1.5 ${spanClass}`}>
                  <label htmlFor={fieldId} className="block text-sm font-medium text-ink">
                    {field.label}
                    {field.required ? ' *' : ''}
                  </label>

                  {field.type === 'textarea' ? (
                    <textarea
                      id={fieldId}
                      dir="auto"
                      rows={3}
                      required={field.required}
                      value={values[field.name] ?? ''}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className={inputClass}
                    />
                  ) : field.type === 'select' ? (
                    <select
                      id={fieldId}
                      value={values[field.name] ?? ''}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className={inputClass}
                    >
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={fieldId}
                      type={field.type === 'number' ? 'number' : 'text'}
                      dir={field.type === 'number' ? undefined : 'auto'}
                      required={field.required}
                      value={values[field.name] ?? ''}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className={inputClass}
                    />
                  )}

                  {field.help && <p className="text-xs text-ink-muted">{field.help}</p>}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : editingId ? 'Save changes' : `Create ${singular}`}
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-muted">
          {records.length} {records.length === 1 ? singular.toLowerCase() : plural.toLowerCase()}
        </p>
      </div>

      {records.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-line bg-surface p-8 text-center text-sm text-ink-muted">
          {emptyMessage}
        </div>
      ) : (
        <div className="divide-y divide-line rounded-[var(--radius)] border border-line bg-surface">
          {records.map((record) => {
            const primary = String(record[primaryField] ?? '');
            const secondary = secondaryField ? String(record[secondaryField] ?? '') : '';
            return (
              <div
                key={record.id}
                className="flex flex-wrap items-start justify-between gap-3 p-4 sm:px-5"
              >
                <div className="min-w-0 space-y-1">
                  <p dir="auto" className="text-base font-medium text-ink">
                    {primary}
                  </p>
                  {secondary && (
                    <p dir="auto" className="text-sm text-ink-muted">
                      {secondary}
                    </p>
                  )}
                  <p className="text-xs text-ink-muted">/{record.slug}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  {previewBase && (
                    <Link
                      href={`${previewBase}/${record.slug}`}
                      className="text-ink-muted hover:text-ink"
                    >
                      View
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(record)}
                    className="rounded-lg border border-line px-3 py-1.5 text-ink hover:border-gold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(record)}
                    className="rounded-lg border border-red-500/40 px-3 py-1.5 text-ink hover:border-red-500"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
