import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import {
  deleteProjectInFirestore,
  toggleProjectStatusInFirestore,
} from '../../services/firestoreStudioService';
import { filterAndSortProjects } from '../../services/studioRepository';
import { DepartmentId, Project, PublishStatus } from '../../types/studio';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { formatLifecycleStage } from '../../components/ui/ProjectCard';

export function AdminProjectsPage() {
  const { db, pushToast } = useStudio();
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<DepartmentId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<PublishStatus | 'all'>('all');
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);

  const projects = useMemo(
    () =>
      filterAndSortProjects(db.projects, {
        search,
        departmentId: departmentFilter,
        status: statusFilter,
        sort: 'newest',
      }),
    [db.projects, search, departmentFilter, statusFilter],
  );

  const confirmDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    try {
      await deleteProjectInFirestore(deleteTarget, db.siteSettings);
      pushToast({
        tone: 'info',
        title: 'Project deleted',
        description: `"${deleteTarget.title}" removed from Cloud Firestore.`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete project.',
      });
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  const confirmToggleStatus = async () => {
    if (!toggleTarget || saving) return;
    setSaving(true);
    try {
      const nextStatus = await toggleProjectStatusInFirestore(toggleTarget);
      pushToast({
        tone: 'success',
        title: nextStatus === 'published' ? 'Project published' : 'Moved to draft',
        description: `"${toggleTarget.title}" is now ${nextStatus}.`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Could not update project status.',
      });
    } finally {
      setSaving(false);
      setToggleTarget(null);
    }
  };

  return (
    <AdminShell title="Projects Manager">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#777B89]">
          Manage public exhibition works, drafts, and lifecycle stages ({projects.length} shown).
        </p>
        <Link
          to="/admin/projects/new"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Project</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#11131B] p-4 sm:grid-cols-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777B89]"
            aria-hidden="true"
          />
          <label htmlFor="admin-proj-search" className="sr-only">
            Search projects
          </label>
          <input
            id="admin-proj-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] py-2 pl-9 pr-3 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="admin-dept-filter" className="sr-only">
            Filter by department
          </label>
          <select
            id="admin-dept-filter"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value as DepartmentId | 'all')}
            className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
          >
            <option value="all">All Departments</option>
            {db.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="admin-status-filter" className="sr-only">
            Filter by publish status
          </label>
          <select
            id="admin-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PublishStatus | 'all')}
            className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="mt-6 hidden overflow-x-auto rounded-xl border border-white/10 bg-[#11131B] md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#777B89]">
              <th className="px-5 py-3.5 font-medium">Project</th>
              <th className="px-5 py-3.5 font-medium">Department</th>
              <th className="px-5 py-3.5 font-medium">Lifecycle</th>
              <th className="px-5 py-3.5 font-medium">Status</th>
              <th className="px-5 py-3.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {projects.map((project) => {
              const dept = db.departments.find((d) => d.id === project.departmentId);
              return (
                <tr key={project.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-4">
                    <p className="font-medium text-[#E9E9ED]">{project.title}</p>
                    <p className="font-mono-tech text-xs text-[#777B89]">/works/{project.slug}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-[#E9E9ED]/85">
                    {dept?.name ?? project.departmentId}
                  </td>
                  <td className="px-5 py-4 text-xs text-[#777B89]">
                    {formatLifecycleStage(project.lifecycleStage)}
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => setToggleTarget(project)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                        project.status === 'published'
                          ? 'bg-[#5FC99A]/15 text-[#5FC99A]'
                          : 'bg-[#E8B65D]/15 text-[#E8B65D]'
                      }`}
                    >
                      {project.status === 'published' ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {project.status === 'published' && (
                        <Link
                          to={`/works/${project.slug}`}
                          aria-label={`Preview ${project.title}`}
                          className="rounded-lg border border-white/10 p-2 text-[#777B89] hover:text-[#E9E9ED]"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                      <Link
                        to={`/admin/projects/${project.id}/edit`}
                        aria-label={`Edit ${project.title}`}
                        className="rounded-lg border border-white/10 p-2 text-[#E9E9ED] hover:border-[#9D8BFF]"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(project)}
                        aria-label={`Delete ${project.title}`}
                        className="rounded-lg border border-white/10 p-2 text-[#ED777F] hover:bg-[#ED777F]/10"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="mt-6 space-y-4 md:hidden">
        {projects.map((project) => {
          const dept = db.departments.find((d) => d.id === project.departmentId);
          return (
            <article
              key={project.id}
              className="rounded-xl border border-white/10 bg-[#11131B] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
                    {project.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#777B89]">
                    {dept?.shortName} · {formatLifecycleStage(project.lifecycleStage)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setToggleTarget(project)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    project.status === 'published'
                      ? 'bg-[#5FC99A]/15 text-[#5FC99A]'
                      : 'bg-[#E8B65D]/15 text-[#E8B65D]'
                  }`}
                >
                  {project.status === 'published' ? 'Published' : 'Draft'}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={`/admin/projects/${project.id}/edit`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-[#E9E9ED]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Link>
                {project.status === 'published' && (
                  <Link
                    to={`/works/${project.slug}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-[#E9E9ED]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(project)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#ED777F]/30 px-3 py-1.5 text-xs text-[#ED777F]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.title}" from Cloud Firestore.`
            : ''
        }
        confirmLabel="Delete Project"
        tone="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.status === 'published'
            ? 'Unpublish project to Draft?'
            : 'Publish project to Exhibition?'
        }
        description={
          toggleTarget
            ? toggleTarget.status === 'published'
              ? `"${toggleTarget.title}" will be hidden from public routes until republished.`
              : `"${toggleTarget.title}" will become visible on Works and its department page.`
            : ''
        }
        confirmLabel={
          toggleTarget?.status === 'published' ? 'Move to Draft' : 'Publish Project'
        }
        tone="primary"
        onConfirm={confirmToggleStatus}
        onCancel={() => setToggleTarget(null)}
      />
    </AdminShell>
  );
}
