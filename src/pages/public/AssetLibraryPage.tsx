import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Download, Info, Lock, Search, X } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { buildAssetDownloadPackage, filterAndSortAssets } from '../../services/studioRepository';
import { AssetCategory, AssetDownloadStatus, DigitalAsset } from '../../types/studio';
import { VisualArtwork } from '../../components/ui/VisualArtwork';

const ASSET_CATEGORIES: Array<AssetCategory | 'All'> = [
  'All',
  '2D Graphics',
  'Textures',
  'Icons',
  '3D Models',
  'Templates',
  'AR Resources',
  'Fonts',
  'Project Files',
];

function formatDownloadStatus(status: AssetDownloadStatus): string {
  switch (status) {
    case 'available':
      return 'Available for Download';
    case 'license_required':
      return 'License Verification Required';
    case 'internal_only':
      return 'Internal Studio Archive';
  }
}

export function AssetLibraryPage() {
  const { db, pushToast } = useStudio();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AssetCategory | 'All'>('All');
  const [sort, setSort] = useState<'newest' | 'title' | 'type'>('newest');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(
    db.assets[0]?.id ?? null,
  );

  const filteredAssets = useMemo(
    () => filterAndSortAssets(db.assets, { search, category, sort }),
    [db.assets, search, category, sort],
  );

  const selectedAsset: DigitalAsset | undefined =
    filteredAssets.find((a) => a.id === selectedAssetId) ?? filteredAssets[0];

  const handleDownloadAsset = (asset: DigitalAsset) => {
    if (asset.downloadStatus === 'available') {
      if (asset.downloadUrl && /^https?:\/\//i.test(asset.downloadUrl)) {
        const link = document.createElement('a');
        link.href = asset.downloadUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.click();
      } else {
        const pkg = buildAssetDownloadPackage(asset);
        const blob = new Blob([pkg.content], { type: pkg.mimeType });
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = pkg.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
      pushToast({
        tone: 'success',
        title: 'Resource Downloaded',
        description: `Exported "${asset.title}" (${asset.version}) package.`,
      });
      return;
    }

    pushToast({
      tone: 'info',
      title: 'Internal Studio Archive',
      description: `"${asset.title}" is an internal reference asset. Contact the studio desk for licensed access.`,
    });
  };

  return (
    <div className="bg-[#08090D] pb-24 pt-10 sm:pt-14">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-3 text-xs text-[#777B89]">
          <Link
            to="/studio"
            className="inline-flex min-h-10 items-center gap-2 text-[#E9E9ED] hover:text-[#9D8BFF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Studio Directory</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span>Digital Asset Library</span>
        </nav>

        <header className="border-b border-white/10 pb-10">
          <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
            The Laboratory · Creative Resource Repository
          </p>
          <h1 className="mt-4 font-display text-[38px] font-bold leading-none tracking-[-0.03em] text-[#E9E9ED] sm:text-[64px]">
            Digital Asset Library
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#777B89]">
            Curated studio catalog of vector plates, design token systems, 3D geometry specs,
            PBR shaders, icons, and AR optical overlays.
          </p>
        </header>

        {/* Controls */}
        <section className="mt-8 space-y-5 border-b border-white/10 pb-8">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Asset categories">
            {ASSET_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                onClick={() => setCategory(cat)}
                className={`min-h-10 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-[#E9E9ED] text-[#08090D]'
                    : 'bg-[#11131B] text-[#777B89] hover:text-[#E9E9ED]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777B89]"
                aria-hidden="true"
              />
              <label htmlFor="asset-search" className="sr-only">
                Search digital assets
              </label>
              <input
                id="asset-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search asset name, format, compatibility..."
                className="min-h-11 w-full rounded-[10px] border border-white/12 bg-[#11131B] py-2 pl-10 pr-10 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear asset search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#777B89] hover:text-[#E9E9ED]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="asset-sort" className="text-xs text-[#777B89]">
                Sort by
              </label>
              <select
                id="asset-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as 'newest' | 'title' | 'type')}
                className="min-h-11 rounded-[10px] border border-white/12 bg-[#11131B] px-3.5 py-2 text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
              >
                <option value="newest">Recently Updated</option>
                <option value="title">Title (A–Z)</option>
                <option value="type">File Type</option>
              </select>
            </div>
          </div>
        </section>

        {/* Grid + Detail Inspector */}
        {filteredAssets.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-white/10 bg-[#11131B] p-12 text-center">
            <h2 className="font-heading text-xl font-semibold text-[#E9E9ED]">
              No studio assets match this filter
            </h2>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
              }}
              className="mt-5 min-h-11 rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold text-[#08090D]"
            >
              Show All Assets
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
              {filteredAssets.map((asset) => {
                const isSelected = selectedAsset?.id === asset.id;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedAssetId(asset.id)}
                    aria-pressed={isSelected}
                    className={`flex flex-col overflow-hidden rounded-2xl border text-left transition-colors ${
                      isSelected
                        ? 'border-[#9D8BFF] bg-[#171A26]'
                        : 'border-white/10 bg-[#11131B] hover:border-white/25'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#1B1E29]">
                      <VisualArtwork
                        imageUrl={asset.previewImage}
                        visualKind={asset.visualKind}
                        alt={asset.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#777B89]">
                        {asset.category} · {asset.fileType} · {asset.version}
                      </p>
                      <h2 className="mt-2 font-heading text-lg font-semibold text-[#E9E9ED]">
                        {asset.title}
                      </h2>
                      <p className="mt-1.5 text-xs text-[#777B89]">{asset.dimensions}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedAsset && (
              <aside
                aria-label="Asset specifications"
                className="h-fit rounded-2xl border border-white/10 bg-[#11131B] p-6 lg:sticky lg:top-28 lg:col-span-5"
              >
                <div className="aspect-[16/10] overflow-hidden rounded-xl border border-white/10">
                  <VisualArtwork
                    imageUrl={selectedAsset.previewImage}
                    visualKind={selectedAsset.visualKind}
                    alt={selectedAsset.title}
                    className="h-full w-full"
                  />
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-[#9D8BFF]">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Studio Resource · {selectedAsset.version}</span>
                </div>

                <h2 className="mt-2 font-heading text-2xl font-semibold text-[#E9E9ED]">
                  {selectedAsset.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#777B89]">
                  {selectedAsset.description}
                </p>

                <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#777B89]">File Type</dt>
                    <dd className="font-mono-tech text-xs text-[#E9E9ED]">
                      {selectedAsset.fileType}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#777B89]">Dimensions / Spec</dt>
                    <dd className="font-mono-tech text-xs text-[#E9E9ED]">
                      {selectedAsset.dimensions}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#777B89]">File Size</dt>
                    <dd className="font-mono-tech text-xs text-[#E9E9ED]">
                      {selectedAsset.fileSize}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#777B89]">Compatibility</dt>
                    <dd className="text-right text-xs text-[#E9E9ED]">
                      {selectedAsset.compatibility}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#777B89]">License</dt>
                    <dd className="text-right text-xs text-[#E9E9ED]">{selectedAsset.license}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#777B89]">Availability</dt>
                    <dd
                      className={`text-right text-xs font-medium ${
                        selectedAsset.downloadStatus === 'available'
                          ? 'text-[#5FC99A]'
                          : selectedAsset.downloadStatus === 'license_required'
                            ? 'text-[#E8B65D]'
                            : 'text-[#777B89]'
                      }`}
                    >
                      {formatDownloadStatus(selectedAsset.downloadStatus)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 border-t border-white/10 pt-5">
                  {selectedAsset.downloadStatus === 'available' ? (
                    <button
                      type="button"
                      onClick={() => handleDownloadAsset(selectedAsset)}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#9D8BFF] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] transition-colors hover:bg-[#b1a2ff]"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>DOWNLOAD RESOURCE PACKAGE</span>
                    </button>
                  ) : selectedAsset.downloadStatus === 'license_required' ? (
                    <Link
                      to="/contact"
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-[#9D8BFF]/50 bg-[#1B1E29] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#E9E9ED] transition-colors hover:border-[#9D8BFF]"
                    >
                      <span>REQUEST COMMERCIAL LICENSE</span>
                      <ArrowUpRight className="h-4 w-4 text-[#9D8BFF]" aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDownloadAsset(selectedAsset)}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-white/15 bg-[#1B1E29] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#777B89]"
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>INTERNAL STUDIO ARCHIVE</span>
                    </button>
                  )}
                </div>
              </aside>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
