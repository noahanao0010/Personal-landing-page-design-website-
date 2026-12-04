import React, { useEffect, useState } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { assetInputSchema } from '../../lib/validation';
import {
  createAssetInFirestore,
  deleteAssetInFirestore,
  updateAssetInFirestore,
} from '../../services/firestoreStudioService';
import { AssetCategory, AssetDownloadStatus, DigitalAsset } from '../../types/studio';
import { VisualArtwork } from '../../components/ui/VisualArtwork';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'glb', 'pdf', 'fig', 'zip', 'json'];

export function AdminAssetsPage() {
  const { db, pushToast } = useStudio();
  const [selectedAsset, setSelectedAsset] = useState<DigitalAsset | null>(db.assets[0] ?? null);
  const [deleteTarget, setDeleteTarget] = useState<DigitalAsset | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssetCategory>('3D Models');
  const [fileType, setFileType] = useState('GLB');
  const [dimensions, setDimensions] = useState('12,000 tris');
  const [fileSize, setFileSize] = useState('1.6 MB');
  const [compatibility, setCompatibility] = useState('Three.js, Blender');
  const [version, setVersion] = useState('v1.0');
  const [license, setLicense] = useState('Ryt_Nao Studio License — Commercial & Editorial');
  const [downloadStatus, setDownloadStatus] = useState<AssetDownloadStatus>('available');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [description, setDescription] = useState('');
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (!selectedAsset && db.assets.length > 0) {
      setSelectedAsset(db.assets[0]);
    }
  }, [db.assets, selectedAsset]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError(
        `Unsupported extension ".${ext}". Allowed: ${ALLOWED_EXTENSIONS.join(', ')}.`,
      );
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('File exceeds the 25 MB metadata registration limit.');
      return;
    }

    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    setFileType(ext.toUpperCase());
    setFileSize(`${Math.max(1, Math.round(file.size / 1024))} KB`);
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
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
      downloadUrl,
      description,
    });

    if (!parsed.success) {
      setUploadError(parsed.error.issues[0]?.message || 'Invalid asset metadata.');
      return;
    }

    setSaving(true);
    try {
      const created = await createAssetInFirestore({
        ...parsed.data,
        downloadUrl: parsed.data.downloadUrl || undefined,
        visualKind: category === '3D Models' ? 'orbital_rings' : 'wireframe_grid',
      });
      setSelectedAsset(created);
      setTitle('');
      setDownloadUrl('');
      setDescription('');
      pushToast({
        tone: 'success',
        title: 'Asset published to catalog',
        description: `"${created.title}" synced to Cloud Firestore.`,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to register asset.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset || saving) return;
    setSaving(true);
    try {
      await updateAssetInFirestore(selectedAsset.id, {
        version: selectedAsset.version,
        license: selectedAsset.license,
        downloadStatus: selectedAsset.downloadStatus,
        downloadUrl: selectedAsset.downloadUrl || undefined,
        description: selectedAsset.description,
      });
      pushToast({ tone: 'success', title: 'Asset metadata updated' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Could not update asset.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    try {
      await deleteAssetInFirestore(deleteTarget);
      if (selectedAsset?.id === deleteTarget.id) setSelectedAsset(null);
      pushToast({ tone: 'info', title: 'Asset removed from catalog' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete asset.',
      });
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  return (
    <AdminShell title="Asset Manager">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Asset Registration Form */}
        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-5">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Register Studio Asset
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#777B89]">
            Inspect a local file for format and sizing, link an external package URL if desired,
            and publish structured specifications to Cloud Firestore.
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
                htmlFor="asset-file-picker"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#08090D] p-4 text-xs text-[#E9E9ED] hover:border-[#9D8BFF]"
              >
                <Upload className="h-4 w-4 text-[#9D8BFF]" aria-hidden="true" />
                <span>Inspect file metadata (.glb, .png, .svg, .pdf, .zip...)</span>
              </label>
              <input
                id="asset-file-picker"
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="asset-status" className="block text-xs font-medium text-[#E9E9ED]">
                  Distribution Status
                </label>
                <select
                  id="asset-status"
                  value={downloadStatus}
                  onChange={(e) => setDownloadStatus(e.target.value as AssetDownloadStatus)}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
                >
                  <option value="available">Direct Package Download</option>
                  <option value="license_required">Commercial License Enquiry</option>
                  <option value="internal_only">Internal Archive Only</option>
                </select>
              </div>
              <div>
                <label htmlFor="asset-filetype" className="block text-xs font-medium text-[#E9E9ED]">
                  Format
                </label>
                <input
                  id="asset-filetype"
                  type="text"
                  value={fileType}
                  onChange={(e) => setFileType(e.target.value)}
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
              <label htmlFor="asset-url" className="block text-xs font-medium text-[#E9E9ED]">
                Package Download URL (Optional)
              </label>
              <input
                id="asset-url"
                type="url"
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://... (uses built-in spec/SVG generator if blank)"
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
              disabled={saving}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] hover:bg-[#b1a2ff] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>Add to Asset Library</span>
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
              className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6"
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
                    <option value="available">Direct Package Download</option>
                    <option value="license_required">License Required</option>
                    <option value="internal_only">Internal Archive Only</option>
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
              <div>
                <label htmlFor="edit-asset-url" className="block text-xs text-[#777B89]">
                  Download URL (Optional)
                </label>
                <input
                  id="edit-asset-url"
                  type="url"
                  value={selectedAsset.downloadUrl ?? ''}
                  onChange={(e) =>
                    setSelectedAsset({ ...selectedAsset, downloadUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-1.5 text-sm text-[#E9E9ED]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>Save Metadata</span>
              </button>
            </form>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete studio asset?"
        description={
          deleteTarget
            ? `Permanently remove "${deleteTarget.title}" from the Cloud Firestore asset catalog?`
            : ''
        }
        confirmLabel="Delete Asset"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
