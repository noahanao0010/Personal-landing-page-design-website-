import React, { useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { assetInputSchema } from '../../lib/validation';
import { studioRepo } from '../../services/studioRepository';
import { AssetCategory, AssetDownloadStatus, DigitalAsset } from '../../types/studio';
import { VisualArtwork } from '../../components/ui/VisualArtwork';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

const ALLOWED_DEMO_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'glb', 'pdf', 'fig', 'zip'];

export function AdminAssetsPage() {
  const { db, pushToast } = useStudio();
  const [selectedAsset, setSelectedAsset] = useState<DigitalAsset | null>(db.assets[0] ?? null);
  const [deleteTarget, setDeleteTarget] = useState<DigitalAsset | null>(null);

  // Local Demo Upload Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssetCategory>('3D Models');
  const [fileType, setFileType] = useState('GLB');
  const [dimensions, setDimensions] = useState('12,000 tris');
  const [fileSize, setFileSize] = useState('1.6 MB (Demo)');
  const [compatibility, setCompatibility] = useState('Three.js, Blender');
  const [version, setVersion] = useState('v1.0');
  const [license, setLicense] = useState('Demo Preview License — Non-Commercial');
  const [downloadStatus, setDownloadStatus] =
    useState<AssetDownloadStatus>('demo_preview_only');
  const [description, setDescription] = useState('');
  const [uploadError, setUploadError] = useState('');

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_DEMO_EXTENSIONS.includes(ext)) {
      setUploadError(
        `Unsupported file extension ".${ext}". Allowed demo extensions: ${ALLOWED_DEMO_EXTENSIONS.join(', ')}.`,
      );
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('File exceeds the 15 MB local demo validation cap.');
      return;
    }

    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    setFileType(ext.toUpperCase());
    setFileSize(`${Math.max(1, Math.round(file.size / 1024))} KB (Local Demo)`);
  };

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');

    const parsed = assetInputSchema.safeParse({
      title,
      category,
      fileType,
      dimensions,
      fileSize,
      compatibility,
      version,
      license,
      downloadStatus,
      description,
    });

    if (!parsed.success) {
      setUploadError(parsed.error.issues[0]?.message || 'Invalid asset metadata.');
      return;
    }

    const created = studioRepo.createAsset({
      ...parsed.data,
      visualKind: category === '3D Models' ? 'orbital_rings' : 'wireframe_grid',
    });
    setSelectedAsset(created);
    setTitle('');
    setDescription('');
    pushToast({
      tone: 'success',
      title: 'Demo asset registered',
      description: `"${created.title}" added locally (no external cloud upload performed).`,
    });
  };

  const handleUpdateSelected = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;
    studioRepo.updateAsset(selectedAsset.id, {
      version: selectedAsset.version,
      license: selectedAsset.license,
      downloadStatus: selectedAsset.downloadStatus,
      description: selectedAsset.description,
    });
    pushToast({ tone: 'success', title: 'Asset metadata updated' });
  };

  return (
    <AdminShell title="Asset Manager">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Local Demo Asset Uploader */}
        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-5">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Register Demo Asset (Local Validation)
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#777B89]">
            Validates file extensions and metadata locally. Binary files are never uploaded to
            external storage in preview mode.
          </p>

          <form onSubmit={handleCreateAsset} className="mt-5 space-y-4">
            {uploadError && (
              <div
                role="alert"
                className="rounded-lg border border-[#ED777F]/40 bg-[#ED777F]/10 p-3 text-xs text-[#ED777F]"
              >
                {uploadError}
              </div>
            )}

            <div>
              <label
                htmlFor="demo-file-picker"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#08090D] p-4 text-xs text-[#E9E9ED] hover:border-[#9D8BFF]"
              >
                <Upload className="h-4 w-4 text-[#9D8BFF]" aria-hidden="true" />
                <span>Validate local sample file (.glb, .png, .svg, .pdf...)</span>
              </label>
              <input
                id="demo-file-picker"
                type="file"
                onChange={handleFilePick}
                className="sr-only"
              />
            </div>

            <div>
              <label htmlFor="asset-title" className="block text-xs font-medium text-[#E9E9ED]">
                Asset Title *
              </label>
              <input
                id="asset-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Obsidian Wireframe Grid"
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="asset-cat" className="block text-xs font-medium text-[#E9E9ED]">
                  Category
                </label>
                <select
                  id="asset-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AssetCategory)}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
                >
                  {[
                    '2D Graphics',
                    'Textures',
                    'Icons',
                    '3D Models',
                    'Templates',
                    'AR Resources',
                    'Fonts',
                    'Project Files',
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="asset-ver" className="block text-xs font-medium text-[#E9E9ED]">
                  Version
                </label>
                <input
                  id="asset-ver"
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="asset-license" className="block text-xs font-medium text-[#E9E9ED]">
                License
              </label>
              <input
                id="asset-license"
                type="text"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>

            <div>
              <label htmlFor="asset-desc" className="block text-xs font-medium text-[#E9E9ED]">
                Description *
              </label>
              <textarea
                id="asset-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>

            <button
              type="submit"
              className="min-h-10 w-full rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] hover:bg-[#b1a2ff]"
            >
              Add to Asset Library
            </button>
          </form>
        </section>

        {/* Asset List & Metadata Editor */}
        <section className="space-y-6 xl:col-span-7">
          <div className="rounded-xl border border-white/10 bg-[#11131B] p-6">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Catalog ({db.assets.length})
            </h2>
            <div className="mt-4 divide-y divide-white/8">
              {db.assets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedAsset(asset)}
                    className="text-left hover:text-[#9D8BFF]"
                  >
                    <p className="text-sm font-medium text-[#E9E9ED]">{asset.title}</p>
                    <p className="text-xs text-[#777B89]">
                      {asset.category} · {asset.fileType} · {asset.version}
                    </p>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAsset(asset)}
                      className="rounded-md border border-white/12 px-2.5 py-1 text-xs text-[#E9E9ED]"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(asset)}
                      aria-label={`Delete ${asset.title}`}
                      className="rounded-md border border-white/12 p-1.5 text-[#ED777F]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedAsset && (
            <form
              onSubmit={handleUpdateSelected}
              className="rounded-xl border border-white/10 bg-[#11131B] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-[#E9E9ED]">
                  Edit Metadata: {selectedAsset.title}
                </h3>
              </div>
              <div className="aspect-[16/8] overflow-hidden rounded-lg border border-white/10">
                <VisualArtwork
                  imageUrl={selectedAsset.previewImage}
                  visualKind={selectedAsset.visualKind}
                  alt={selectedAsset.title}
                  className="h-full w-full"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-asset-ver" className="block text-xs text-[#777B89]">
                    Version
                  </label>
                  <input
                    id="edit-asset-ver"
                    type="text"
                    value={selectedAsset.version}
                    onChange={(e) =>
                      setSelectedAsset({ ...selectedAsset, version: e.target.value })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-1.5 text-sm text-[#E9E9ED]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-asset-status" className="block text-xs text-[#777B89]">
                    Download Status
                  </label>
                  <select
                    id="edit-asset-status"
                    value={selectedAsset.downloadStatus}
                    onChange={(e) =>
                      setSelectedAsset({
                        ...selectedAsset,
                        downloadStatus: e.target.value as AssetDownloadStatus,
                      })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-1.5 text-sm text-[#E9E9ED]"
                  >
                    <option value="demo_preview_only">Demo Preview Only</option>
                    <option value="license_verification_required">License Verification Required</option>
                    <option value="restricted_internal">Restricted Internal</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="edit-asset-lic" className="block text-xs text-[#777B89]">
                  License
                </label>
                <input
                  id="edit-asset-lic"
                  type="text"
                  value={selectedAsset.license}
                  onChange={(e) =>
                    setSelectedAsset({ ...selectedAsset, license: e.target.value })
                  }
                  className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-1.5 text-sm text-[#E9E9ED]"
                />
              </div>
              <button
                type="submit"
                className="min-h-10 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D]"
              >
                Save Metadata
              </button>
            </form>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete demo asset?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.title}" from the local demonstration asset catalog?`
            : ''
        }
        confirmLabel="Delete Asset"
        onConfirm={() => {
          if (deleteTarget) {
            studioRepo.deleteAsset(deleteTarget.id);
            if (selectedAsset?.id === deleteTarget.id) setSelectedAsset(null);
            pushToast({ tone: 'info', title: 'Asset deleted' });
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
