import React, { useState } from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { categoryInputSchema, slugify } from '../../lib/validation';
import { studioRepo } from '../../services/studioRepository';
import { Category } from '../../types/studio';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export function AdminCategoriesPage() {
  const { db, pushToast } = useStudio();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [scope, setScope] = useState<Category['scope']>('project');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setScope('project');
    setDescription('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = categoryInputSchema.safeParse({
      name,
      slug: slug || slugify(name),
      scope,
      description,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid category data.');
      return;
    }

    try {
      studioRepo.upsertCategory({
        id: editingId ?? undefined,
        ...parsed.data,
      });
      pushToast({
        tone: 'success',
        title: editingId ? 'Category updated' : 'Category added',
      });
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save category.');
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setScope(cat.scope);
    setDescription(cat.description);
    setError('');
  };

  return (
    <AdminShell title="Category Manager">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6 lg:col-span-5"
        >
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            {editingId ? 'Edit Category' : 'Add Category'}
          </h2>
          {error && (
            <p role="alert" className="rounded-lg bg-[#ED777F]/10 p-3 text-xs text-[#ED777F]">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="cat-name" className="block text-xs font-medium text-[#E9E9ED]">
              Name *
            </label>
            <input
              id="cat-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) setSlug(slugify(e.target.value));
              }}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <div>
            <label htmlFor="cat-slug" className="block text-xs font-medium text-[#E9E9ED]">
              Slug *
            </label>
            <input
              id="cat-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 font-mono-tech text-xs text-[#E9E9ED]"
            />
          </div>
          <div>
            <label htmlFor="cat-scope" className="block text-xs font-medium text-[#E9E9ED]">
              Scope
            </label>
            <select
              id="cat-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as Category['scope'])}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            >
              <option value="project">Projects</option>
              <option value="asset">Assets</option>
              <option value="publication">Publications</option>
            </select>
          </div>
          <div>
            <label htmlFor="cat-desc" className="block text-xs font-medium text-[#E9E9ED]">
              Description *
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="min-h-10 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D]"
            >
              {editingId ? 'Save Category' : 'Add Category'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-10 rounded-lg border border-white/12 px-4 py-2 text-xs text-[#E9E9ED]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 lg:col-span-7">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Taxonomy Categories ({db.categories.length})
          </h2>
          <div className="mt-4 divide-y divide-white/8">
            {db.categories.map((cat) => (
              <div key={cat.id} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-semibold text-[#E9E9ED]">
                    {cat.name}{' '}
                    <span className="ml-2 font-mono-tech text-xs text-[#9D8BFF]">
                      {cat.scope}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#777B89]">{cat.description}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    aria-label={`Edit ${cat.name}`}
                    className="rounded-lg border border-white/10 p-2 text-[#E9E9ED]"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="rounded-lg border border-white/10 p-2 text-[#ED777F]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={
          deleteTarget ? `Remove "${deleteTarget.name}" from studio taxonomy?` : ''
        }
        confirmLabel="Delete Category"
        onConfirm={() => {
          if (deleteTarget) {
            studioRepo.deleteCategory(deleteTarget.id);
            pushToast({ tone: 'info', title: 'Category deleted' });
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
