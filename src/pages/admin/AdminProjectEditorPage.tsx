import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { SEED_IMAGE_PATHS } from '../../data/seed';
import { projectInputSchema, slugify } from '../../lib/validation';
import { upsertProjectInFirestore } from '../../services/firestoreStudioService';
import { DepartmentId, LifecycleStage, PublishStatus } from '../../types/studio';

const MEDIA_PRESETS = [
  { label: 'Metallic Sculpture (Hero)', value: SEED_IMAGE_PATHS.heroSculpture },
  { label: 'Editorial Glass Web', value: SEED_IMAGE_PATHS.kineticWeb },
  { label: 'Obsidian & Prism 3D', value: SEED_IMAGE_PATHS.spatialShader },
  { label: 'Causeway Game World', value: SEED_IMAGE_PATHS.tactileGame },
  { label: 'Monograph Book Cover', value: SEED_IMAGE_PATHS.digitalMonograph },
  { label: 'Aluminum Optical Grid', value: SEED_IMAGE_PATHS.journalSystems },
];

export function AdminProjectEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { db, pushToast } = useStudio();

  const existing = id ? db.projects.find((p) => p.id === id) : undefined;
  const isEditing = Boolean(id);
  const loadedIdRef = useRef<string | null>(null);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [slug, setSlug] = useState(existing?.slug ?? '');
  const [summary, setSummary] = useState(existing?.summary ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [process, setProcess] = useState(existing?.process ?? '');
  const [departmentId, setDepartmentId] = useState<DepartmentId>(
    existing?.departmentId ?? 'web',
  );
  const [projectType, setProjectType] = useState(existing?.projectType ?? 'Web Experience');
  const [role, setRole] = useState(existing?.role ?? 'Creative Engineering');
  const [timeline, setTimeline] = useState(existing?.timeline ?? 'Studio Release');
  const [thumbnail, setThumbnail] = useState(
    existing?.thumbnail ?? SEED_IMAGE_PATHS.kineticWeb,
  );
  const [heroMedia, setHeroMedia] = useState(
    existing?.heroMedia ?? SEED_IMAGE_PATHS.kineticWeb,
  );
  const [liveDemoUrl, setLiveDemoUrl] = useState(existing?.liveDemoUrl ?? '');
  const [sourceUrl, setSourceUrl] = useState(existing?.sourceUrl ?? '');
  const [toolsText, setToolsText] = useState((existing?.tools ?? ['TypeScript', 'React']).join(', '));
  const [tagsText, setTagsText] = useState((existing?.tags ?? ['Interactive']).join(', '));
  const [featured, setFeatured] = useState(existing?.featured ?? false);
  const [status, setStatus] = useState<PublishStatus>(existing?.status ?? 'draft');
  const [lifecycleStage, setLifecycleStage] = useState<LifecycleStage>(
    existing?.lifecycleStage ?? 'prototype',
  );
  const [seoTitle, setSeoTitle] = useState(existing?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(existing?.seoDescription ?? '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existing && loadedIdRef.current !== existing.id) {
      loadedIdRef.current = existing.id;
      setTitle(existing.title);
      setSlug(existing.slug);
      setSummary(existing.summary);
      setDescription(existing.description);
      setProcess(existing.process);
      setDepartmentId(existing.departmentId);
      setProjectType(existing.projectType);
      setRole(existing.role);
      setTimeline(existing.timeline ?? '');
      setThumbnail(existing.thumbnail);
      setHeroMedia(existing.heroMedia);
      setLiveDemoUrl(existing.liveDemoUrl ?? '');
      setSourceUrl(existing.sourceUrl ?? '');
      setToolsText(existing.tools.join(', '));
      setTagsText(existing.tags.join(', '));
      setFeatured(existing.featured);
      setStatus(existing.status);
      setLifecycleStage(existing.lifecycleStage);
      setSeoTitle(existing.seoTitle);
      setSeoDescription(existing.seoDescription);
    }
  }, [existing]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing && !slug) {
      setSlug(slugify(val));
    }
    if (!isEditing && !seoTitle) {
      setSeoTitle(`${val} — Ryt_Nao®`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const tools = toolsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const candidate = {
      title,
      slug: slug || slugify(title),
      summary,
      description,
      process,
      departmentId,
      projectType,
      role,
      timeline,
      thumbnail,
      heroMedia,
      liveDemoUrl,
      sourceUrl,
      tools,
      tags,
      featured,
      status,
      lifecycleStage,
      seoTitle: seoTitle || `${title} — Ryt_Nao®`,
      seoDescription: seoDescription || summary,
    };

    const parsed = projectInputSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      pushToast({
        tone: 'error',
        title: 'Validation failed',
        description: 'Unsaved edits were preserved. Please fix highlighted fields.',
      });
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await upsertProjectInFirestore({
        id: existing?.id,
        createdAt: existing?.createdAt,
        ...parsed.data,
        liveDemoUrl: parsed.data.liveDemoUrl || undefined,
        sourceUrl: parsed.data.sourceUrl || undefined,
        visualKind: existing?.visualKind ?? 'image',
        gallery: existing?.gallery ?? [],
      });
      pushToast({
        tone: 'success',
        title: isEditing ? 'Project updated' : 'Project created',
        description: `"${parsed.data.title}" saved in Cloud Firestore (${parsed.data.status}).`,
      });
      navigate('/admin/projects');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save project.';
      setErrors({ slug: msg });
      pushToast({ tone: 'error', title: 'Save failed', description: msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title={existing ? `Edit: ${existing.title}` : isEditing ? 'Edit Project' : 'Create New Project'}>
      <div className="mb-6">
        <Link
          to="/admin/projects"
          className="inline-flex items-center gap-2 text-xs text-[#777B89] hover:text-[#E9E9ED]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Projects</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} noValidate className="max-w-4xl space-y-6">
        <section className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">Core Details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-title" className="block text-xs font-medium text-[#E9E9ED]">
                Title *
              </label>
              <input
                id="proj-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
              {errors.title && <p className="mt-1 text-xs text-[#ED777F]">{errors.title}</p>}
            </div>

            <div>
              <label htmlFor="proj-slug" className="block text-xs font-medium text-[#E9E9ED]">
                Slug *
              </label>
              <input
                id="proj-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 font-mono-tech text-xs text-[#E9E9ED]"
              />
              {errors.slug && <p className="mt-1 text-xs text-[#ED777F]">{errors.slug}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="proj-dept" className="block text-xs font-medium text-[#E9E9ED]">
                Department *
              </label>
              <select
                id="proj-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value as DepartmentId)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              >
                {db.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-status" className="block text-xs font-medium text-[#E9E9ED]">
                Visibility Status
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PublishStatus)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>

            <div>
              <label htmlFor="proj-lifecycle" className="block text-xs font-medium text-[#E9E9ED]">
                Lifecycle Stage
              </label>
              <select
                id="proj-lifecycle"
                value={lifecycleStage}
                onChange={(e) => setLifecycleStage(e.target.value as LifecycleStage)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              >
                <option value="concept">Concept</option>
                <option value="in_development">In Development</option>
                <option value="prototype">Prototype</option>
                <option value="review">Review &amp; Testing</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="proj-summary" className="block text-xs font-medium text-[#E9E9ED]">
              Short Summary *
            </label>
            <input
              id="proj-summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            {errors.summary && <p className="mt-1 text-xs text-[#ED777F]">{errors.summary}</p>}
          </div>

          <div>
            <label htmlFor="proj-description" className="block text-xs font-medium text-[#E9E9ED]">
              Full Project Content / Description *
            </label>
            <textarea
              id="proj-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[#ED777F]">{errors.description}</p>
            )}
          </div>

          <div>
            <label htmlFor="proj-process" className="block text-xs font-medium text-[#E9E9ED]">
              Process Notes *
            </label>
            <textarea
              id="proj-process"
              rows={3}
              value={process}
              onChange={(e) => setProcess(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            {errors.process && <p className="mt-1 text-xs text-[#ED777F]">{errors.process}</p>}
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Media, Tools &amp; Metadata
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-thumb" className="block text-xs font-medium text-[#E9E9ED]">
                Thumbnail Visual
              </label>
              <select
                id="proj-thumb"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              >
                {MEDIA_PRESETS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="proj-hero" className="block text-xs font-medium text-[#E9E9ED]">
                Hero Media
              </label>
              <select
                id="proj-hero"
                value={heroMedia}
                onChange={(e) => setHeroMedia(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              >
                {MEDIA_PRESETS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-tools" className="block text-xs font-medium text-[#E9E9ED]">
                Tools (comma-separated) *
              </label>
              <input
                id="proj-tools"
                type="text"
                value={toolsText}
                onChange={(e) => setToolsText(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
              {errors.tools && <p className="mt-1 text-xs text-[#ED777F]">{errors.tools}</p>}
            </div>

            <div>
              <label htmlFor="proj-tags" className="block text-xs font-medium text-[#E9E9ED]">
                Tags (comma-separated)
              </label>
              <input
                id="proj-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="proj-type" className="block text-xs font-medium text-[#E9E9ED]">
                Project Type
              </label>
              <input
                id="proj-type"
                type="text"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
            <div>
              <label htmlFor="proj-role" className="block text-xs font-medium text-[#E9E9ED]">
                Role
              </label>
              <input
                id="proj-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
            <div>
              <label htmlFor="proj-timeline" className="block text-xs font-medium text-[#E9E9ED]">
                Timeline (Optional)
              </label>
              <input
                id="proj-timeline"
                type="text"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-live-url" className="block text-xs font-medium text-[#E9E9ED]">
                Live Experience URL (Optional)
              </label>
              <input
                id="proj-live-url"
                type="url"
                value={liveDemoUrl}
                onChange={(e) => setLiveDemoUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
            <div>
              <label htmlFor="proj-src-url" className="block text-xs font-medium text-[#E9E9ED]">
                Repository / Documentation URL (Optional)
              </label>
              <input
                id="proj-src-url"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#9D8BFF]"
            />
            <span className="text-sm text-[#E9E9ED]">Feature on Homepage</span>
          </label>
        </section>

        <section className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">SEO Metadata</h2>
          <div>
            <label htmlFor="proj-seo-title" className="block text-xs font-medium text-[#E9E9ED]">
              SEO Title *
            </label>
            <input
              id="proj-seo-title"
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            {errors.seoTitle && <p className="mt-1 text-xs text-[#ED777F]">{errors.seoTitle}</p>}
          </div>
          <div>
            <label htmlFor="proj-seo-desc" className="block text-xs font-medium text-[#E9E9ED]">
              SEO Description *
            </label>
            <input
              id="proj-seo-desc"
              type="text"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            {errors.seoDescription && (
              <p className="mt-1 text-xs text-[#ED777F]">{errors.seoDescription}</p>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] hover:bg-[#b1a2ff] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isEditing ? 'Save Changes' : 'Create Project'}</span>
          </button>
          <Link
            to="/admin/projects"
            className="inline-flex min-h-11 items-center rounded-lg border border-white/12 bg-[#1B1E29] px-5 py-2.5 text-xs font-medium text-[#E9E9ED]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </AdminShell>
  );
}
