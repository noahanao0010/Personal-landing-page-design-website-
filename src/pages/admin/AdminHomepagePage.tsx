import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Loader2, Save } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { homepageSettingsSchema } from '../../lib/validation';
import { updateSiteSettingsInFirestore } from '../../services/firestoreStudioService';
import { DepartmentId } from '../../types/studio';

export function AdminHomepagePage() {
  const { db, cloudSynced, pushToast } = useStudio();
  const s = db.siteSettings;
  const hydratedRef = useRef(false);

  const [heroHeadline, setHeroHeadline] = useState(s.heroHeadline);
  const [heroSupportingCopy, setHeroSupportingCopy] = useState(s.heroSupportingCopy);
  const [primaryCtaLabel, setPrimaryCtaLabel] = useState(s.primaryCtaLabel);
  const [secondaryCtaLabel, setSecondaryCtaLabel] = useState(s.secondaryCtaLabel);
  const [heroArtworkMode, setHeroArtworkMode] = useState(s.heroArtworkMode);
  const [featuredProjectIds, setFeaturedProjectIds] = useState<string[]>(s.featuredProjectIds);
  const [visibleDepartmentIds, setVisibleDepartmentIds] = useState<DepartmentId[]>(
    s.visibleDepartmentIds,
  );
  const [journalPreviewCount, setJournalPreviewCount] = useState(s.journalPreviewCount);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cloudSynced && !hydratedRef.current) {
      hydratedRef.current = true;
      setHeroHeadline(s.heroHeadline);
      setHeroSupportingCopy(s.heroSupportingCopy);
      setPrimaryCtaLabel(s.primaryCtaLabel);
      setSecondaryCtaLabel(s.secondaryCtaLabel);
      setHeroArtworkMode(s.heroArtworkMode);
      setFeaturedProjectIds(s.featuredProjectIds);
      setVisibleDepartmentIds(s.visibleDepartmentIds);
      setJournalPreviewCount(s.journalPreviewCount);
    }
  }, [cloudSynced, s]);

  const toggleFeatured = (id: string) => {
    setFeaturedProjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const moveFeatured = (id: string, delta: -1 | 1) => {
    setFeaturedProjectIds((prev) => {
      const idx = prev.indexOf(id);
      if (idx < 0) return prev;
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  const toggleDept = (id: DepartmentId) => {
    setVisibleDepartmentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    const parsed = homepageSettingsSchema.safeParse({
      heroHeadline,
      heroSupportingCopy,
      primaryCtaLabel,
      secondaryCtaLabel,
      heroArtworkMode,
      featuredProjectIds,
      visibleDepartmentIds,
      journalPreviewCount: Number(journalPreviewCount),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid homepage settings.');
      return;
    }

    setSaving(true);
    try {
      await updateSiteSettingsInFirestore(db.siteSettings, parsed.data, db.departments);
      pushToast({
        tone: 'success',
        title: 'Homepage configuration updated',
        description: 'Changes synced live to the Public Exhibition.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save homepage configuration.');
    } finally {
      setSaving(false);
    }
  };

  const publishedProjects = db.projects.filter((p) => p.status === 'published');

  return (
    <AdminShell title="Homepage Editor">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#777B89]">
          Structured control over Hero copy, featured creations, department visibility, and artwork mode.
        </p>
        <Link
          to="/"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/12 px-3.5 py-2 text-xs text-[#E9E9ED] hover:border-white/25"
        >
          <span>View Homepage</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <form onSubmit={handleSave} className="max-w-4xl space-y-6">
        {error && (
          <div role="alert" className="rounded-lg bg-[#ED777F]/10 p-3 text-xs text-[#ED777F]">
            {error}
          </div>
        )}

        <section className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">Hero &amp; Artwork</h2>
          <div>
            <label htmlFor="hp-headline" className="block text-xs font-medium text-[#E9E9ED]">
              Hero Headline
            </label>
            <input
              id="hp-headline"
              type="text"
              value={heroHeadline}
              onChange={(e) => setHeroHeadline(e.target.value)}
              className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <div>
            <label htmlFor="hp-copy" className="block text-xs font-medium text-[#E9E9ED]">
              Supporting Copy
            </label>
            <textarea
              id="hp-copy"
              rows={3}
              value={heroSupportingCopy}
              onChange={(e) => setHeroSupportingCopy(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="hp-cta1" className="block text-xs font-medium text-[#E9E9ED]">
                Primary CTA Label
              </label>
              <input
                id="hp-cta1"
                type="text"
                value={primaryCtaLabel}
                onChange={(e) => setPrimaryCtaLabel(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
            <div>
              <label htmlFor="hp-cta2" className="block text-xs font-medium text-[#E9E9ED]">
                Secondary CTA Label
              </label>
              <input
                id="hp-cta2"
                type="text"
                value={secondaryCtaLabel}
                onChange={(e) => setSecondaryCtaLabel(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
            <div>
              <label htmlFor="hp-art" className="block text-xs font-medium text-[#E9E9ED]">
                Homepage Artwork Mode
              </label>
              <select
                id="hp-art"
                value={heroArtworkMode}
                onChange={(e) =>
                  setHeroArtworkMode(e.target.value as 'interactive_3d' | 'static_poster')
                }
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              >
                <option value="interactive_3d">Interactive 3D Sculpture (Desktop)</option>
                <option value="static_poster">Static Studio Poster</option>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Featured Works Selection &amp; Order
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {publishedProjects.map((project) => {
              const orderIndex = featuredProjectIds.indexOf(project.id);
              const isSelected = orderIndex >= 0;
              return (
                <div
                  key={project.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#08090D] p-3 text-sm"
                >
                  <label className="flex min-w-0 flex-1 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleFeatured(project.id)}
                      className="h-4 w-4 shrink-0 accent-[#9D8BFF]"
                    />
                    <span className="truncate text-[#E9E9ED]">{project.title}</span>
                  </label>
                  {isSelected && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveFeatured(project.id, -1)}
                        disabled={orderIndex === 0}
                        aria-label={`Move ${project.title} earlier`}
                        className="rounded border border-white/12 px-2 py-1 text-xs text-[#E9E9ED] disabled:opacity-35"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFeatured(project.id, 1)}
                        disabled={orderIndex === featuredProjectIds.length - 1}
                        aria-label={`Move ${project.title} later`}
                        className="rounded border border-white/12 px-2 py-1 text-xs text-[#E9E9ED] disabled:opacity-35"
                      >
                        ↓
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 rounded-xl border border-white/10 bg-[#11131B] p-6 sm:grid-cols-2">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Department Visibility
            </h2>
            <div className="mt-4 space-y-2">
              {db.departments.map((dept) => (
                <label key={dept.id} className="flex items-center gap-3 text-sm text-[#E9E9ED]">
                  <input
                    type="checkbox"
                    checked={visibleDepartmentIds.includes(dept.id)}
                    onChange={() => toggleDept(dept.id)}
                    className="h-4 w-4 accent-[#9D8BFF]"
                  />
                  <span>{dept.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Journal Preview Count
            </h2>
            <label htmlFor="hp-journal-count" className="mt-3 block text-xs text-[#777B89]">
              Number of recent articles displayed on Homepage (1–6)
            </label>
            <input
              id="hp-journal-count"
              type="number"
              min={1}
              max={6}
              value={journalPreviewCount}
              onChange={(e) => setJournalPreviewCount(Number(e.target.value))}
              className="mt-2 min-h-10 w-32 rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Save Homepage Configuration</span>
        </button>
      </form>
    </AdminShell>
  );
}
