import {
  Article,
  AssetCategory,
  DepartmentId,
  DigitalAsset,
  LifecycleStage,
  Project,
  PublishStatus,
} from '../types/studio';

export interface ProjectFilterOptions {
  search?: string;
  departmentId?: DepartmentId | 'all';
  status?: PublishStatus | 'all';
  lifecycle?: LifecycleStage | 'all';
  sort?: 'newest' | 'oldest' | 'title';
}

export function filterAndSortProjects(
  projects: Project[],
  options: ProjectFilterOptions = {},
): Project[] {
  const {
    search = '',
    departmentId = 'all',
    status = 'published',
    lifecycle = 'all',
    sort = 'newest',
  } = options;

  const query = search.trim().toLowerCase();

  const filtered = projects.filter((project) => {
    if (status !== 'all' && project.status !== status) return false;
    if (departmentId !== 'all' && project.departmentId !== departmentId) return false;
    if (lifecycle !== 'all' && project.lifecycleStage !== lifecycle) return false;

    if (!query) return true;
    return (
      project.title.toLowerCase().includes(query) ||
      project.summary.toLowerCase().includes(query) ||
      project.projectType.toLowerCase().includes(query) ||
      project.tools.some((tool) => tool.toLowerCase().includes(query)) ||
      project.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'title') {
      return a.title.localeCompare(b.title);
    }
    const timeA = Date.parse(a.updatedAt) || 0;
    const timeB = Date.parse(b.updatedAt) || 0;
    return sort === 'oldest' ? timeA - timeB : timeB - timeA;
  });
}

export interface AssetFilterOptions {
  search?: string;
  category?: AssetCategory | 'All';
  sort?: 'newest' | 'title' | 'type';
}

export function filterAndSortAssets(
  assets: DigitalAsset[],
  options: AssetFilterOptions = {},
): DigitalAsset[] {
  const { search = '', category = 'All', sort = 'newest' } = options;
  const query = search.trim().toLowerCase();

  const filtered = assets.filter((asset) => {
    if (category !== 'All' && asset.category !== category) return false;
    if (!query) return true;
    return (
      asset.title.toLowerCase().includes(query) ||
      asset.fileType.toLowerCase().includes(query) ||
      asset.description.toLowerCase().includes(query) ||
      asset.compatibility.toLowerCase().includes(query)
    );
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title);
    if (sort === 'type') return a.fileType.localeCompare(b.fileType);
    return (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0);
  });
}

export function filterPublishedArticles(articles: Article[], includeDrafts = false): Article[] {
  return includeDrafts ? articles : articles.filter((a) => a.status === 'published');
}

export function stripUndefined<T extends object>(obj: T): T {
  const entries: Array<[string, unknown]> = [];
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      entries.push([
        key,
        value.map((item) =>
          item && typeof item === 'object' && !Array.isArray(item)
            ? stripUndefined(item as Record<string, unknown>)
            : item,
        ),
      ]);
    } else if (
      value &&
      typeof value === 'object' &&
      !(value instanceof Date) &&
      Object.getPrototypeOf(value) === Object.prototype
    ) {
      entries.push([key, stripUndefined(value as Record<string, unknown>)]);
    } else {
      entries.push([key, value]);
    }
  }
  return Object.fromEntries(entries) as T;
}

export function buildAssetDownloadPackage(asset: DigitalAsset): {
  filename: string;
  mimeType: string;
  content: string;
} {
  const safeSlug = asset.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  if (asset.fileType.toUpperCase().includes('SVG')) {
    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" fill="none">
  <rect width="1200" height="800" fill="#08090D"/>
  <rect x="48" y="48" width="1104" height="704" rx="20" stroke="#282D3E" stroke-width="1.5"/>
  <g opacity="0.72">
    <path d="M96 420 Q 340 240 600 420 T 1104 420" stroke="#E9E9ED" stroke-width="1.6"/>
    <path d="M96 450 Q 340 270 600 450 T 1104 450" stroke="#9D8BFF" stroke-width="1.4"/>
    <path d="M96 480 Q 340 300 600 480 T 1104 480" stroke="#777B89" stroke-width="1.1"/>
  </g>
  <circle cx="600" cy="400" r="148" stroke="#9D8BFF" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="6 6"/>
  <text x="80" y="106" fill="#E9E9ED" font-family="monospace" font-size="18">${asset.title.replace(/[<>&]/g, '')}</text>
  <text x="80" y="136" fill="#777B89" font-family="monospace" font-size="13">Ryt_Nao Studio · ${asset.version} · ${asset.dimensions}</text>
</svg>`;
    return {
      filename: `${safeSlug || asset.id}.svg`,
      mimeType: 'image/svg+xml;charset=utf-8',
      content: svgContent,
    };
  }

  const specPayload = {
    studio: 'Ryt_Nao® — Independent Creative Technology Studio',
    assetId: asset.id,
    title: asset.title,
    category: asset.category,
    version: asset.version,
    fileType: asset.fileType,
    dimensions: asset.dimensions,
    compatibility: asset.compatibility,
    license: asset.license,
    description: asset.description,
    tokens: {
      surfaces: {
        void: '#08090D',
        obsidian: '#11131B',
        graphite: '#1B1E29',
        border: '#282D3E',
      },
      accents: {
        silver: '#E9E9ED',
        mutedSlate: '#777B89',
        electricViolet: '#9D8BFF',
      },
      scaleUnitPx: 8,
    },
    exportedAt: new Date().toISOString(),
  };

  return {
    filename: `${safeSlug || asset.id}-spec.json`,
    mimeType: 'application/json;charset=utf-8',
    content: JSON.stringify(specPayload, null, 2),
  };
}
