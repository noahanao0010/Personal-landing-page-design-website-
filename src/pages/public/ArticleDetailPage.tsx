import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { VisualArtwork } from '../../components/ui/VisualArtwork';

function ArticleDiagram({
  diagramKey,
  title,
  caption,
}: {
  diagramKey: 'architecture' | 'render_budget' | 'pipeline';
  title: string;
  caption: string;
}) {
  return (
    <figure className="my-8 overflow-hidden rounded-2xl border border-white/10 bg-[#11131B] p-6">
      <p className="font-mono-tech text-xs uppercase tracking-widest text-[#9D8BFF]">{title}</p>
      <svg viewBox="0 0 720 190" className="mt-4 w-full" aria-label={title}>
        {diagramKey === 'architecture' && (
          <g>
            {[
              { x: 20, label: '01 Exhibition', sub: 'Public Views' },
              { x: 255, label: '02 Laboratory', sub: 'Departments & Demos' },
              { x: 490, label: '03 Control Room', sub: 'Repository CMS' },
            ].map((node, i) => (
              <g key={node.label}>
                <rect
                  x={node.x}
                  y="35"
                  width="210"
                  height="95"
                  rx="12"
                  fill="#171922"
                  stroke={i === 1 ? '#9D8BFF' : 'rgba(233,233,237,0.22)'}
                  strokeWidth="1.5"
                />
                <text x={node.x + 20} y="75" fill="#E9E9ED" fontSize="15" fontWeight="600">
                  {node.label}
                </text>
                <text x={node.x + 20} y="100" fill="#777B89" fontSize="12">
                  {node.sub}
                </text>
              </g>
            ))}
            <line x1="230" y1="82" x2="255" y2="82" stroke="#9D8BFF" strokeWidth="2" />
            <line x1="465" y1="82" x2="490" y2="82" stroke="#9D8BFF" strokeWidth="2" />
          </g>
        )}

        {diagramKey === 'render_budget' && (
          <g>
            {[
              { x: 20, label: 'Hardware Check', sub: 'GPU / Reduced Motion' },
              { x: 255, label: 'WebGL Canvas', sub: 'Damped 3D Centerpiece' },
              { x: 490, label: 'Static Poster', sub: 'Immediate Fallback' },
            ].map((node, i) => (
              <g key={node.label}>
                <rect
                  x={node.x}
                  y="35"
                  width="210"
                  height="95"
                  rx="12"
                  fill="#171922"
                  stroke={i === 0 ? '#78A9F8' : 'rgba(233,233,237,0.22)'}
                  strokeWidth="1.5"
                />
                <text x={node.x + 20} y="75" fill="#E9E9ED" fontSize="15" fontWeight="600">
                  {node.label}
                </text>
                <text x={node.x + 20} y="100" fill="#777B89" fontSize="12">
                  {node.sub}
                </text>
              </g>
            ))}
            <line x1="230" y1="82" x2="255" y2="82" stroke="#78A9F8" strokeWidth="2" />
            <line x1="465" y1="82" x2="490" y2="82" stroke="#5FC99A" strokeWidth="2" strokeDasharray="4 4" />
          </g>
        )}

        {diagramKey === 'pipeline' && (
          <g>
            {[
              { x: 20, label: 'React UI', sub: 'Stateless Presentation' },
              { x: 255, label: 'Zod Schemas', sub: 'Input Validation' },
              { x: 490, label: 'Repository', sub: 'Storage / Future API' },
            ].map((node, i) => (
              <g key={node.label}>
                <rect
                  x={node.x}
                  y="35"
                  width="210"
                  height="95"
                  rx="12"
                  fill="#171922"
                  stroke={i === 2 ? '#5FC99A' : 'rgba(233,233,237,0.22)'}
                  strokeWidth="1.5"
                />
                <text x={node.x + 20} y="75" fill="#E9E9ED" fontSize="15" fontWeight="600">
                  {node.label}
                </text>
                <text x={node.x + 20} y="100" fill="#777B89" fontSize="12">
                  {node.sub}
                </text>
              </g>
            ))}
            <line x1="230" y1="82" x2="255" y2="82" stroke="#9D8BFF" strokeWidth="2" />
            <line x1="465" y1="82" x2="490" y2="82" stroke="#5FC99A" strokeWidth="2" />
          </g>
        )}
      </svg>
      <figcaption className="mt-3 text-xs text-[#777B89]">{caption}</figcaption>
    </figure>
  );
}

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { db } = useStudio();
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const article = db.articles.find((a) => a.slug === slug && a.status === 'published');

  if (!article) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#E9E9ED]">Article not found</h1>
        <p className="mt-3 text-sm text-[#777B89]">
          This publication may be in Draft state or does not exist.
        </p>
        <Link
          to="/journal"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold text-[#08090D]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Journal</span>
        </Link>
      </div>
    );
  }

  const headings = article.blocks.filter(
    (b): b is Extract<typeof b, { type: 'heading' }> => b.type === 'heading',
  );
  const relatedArticles = db.articles
    .filter((a) => a.id !== article.id && a.status === 'published')
    .slice(0, 2);

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <article className="bg-[#08090D] pb-24 pt-10 sm:pt-14">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-8">
          <Link
            to="/journal"
            className="inline-flex min-h-10 items-center gap-2 text-xs text-[#E9E9ED] hover:text-[#9D8BFF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Journal</span>
          </Link>
        </nav>

        <header className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#777B89]">
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>{article.author}</span>
            <span aria-hidden="true">·</span>
            <span>{article.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readingTime}</span>
          </div>
          <h1 className="mt-4 font-display text-[36px] font-bold leading-[1.05] tracking-[-0.03em] text-[#E9E9ED] sm:text-[56px] [text-wrap:balance]">
            {article.title}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#777B89] sm:text-xl">
            {article.subtitle}
          </p>
        </header>

        <div className="mx-auto mt-10 aspect-[16/9] max-w-5xl overflow-hidden rounded-2xl border border-white/10">
          <VisualArtwork
            imageUrl={article.coverImage}
            visualKind={article.visualKind}
            alt={article.title}
            priority
            className="h-full w-full"
          />
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl grid-cols-1 gap-12 lg:grid-cols-12">
          {headings.length > 0 && (
            <aside className="lg:col-span-4">
              <div className="rounded-xl border border-white/10 bg-[#11131B] p-5 lg:sticky lg:top-28">
                <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
                  Contents
                </p>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {headings.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="text-[#E9E9ED]/85 hover:text-[#9D8BFF]">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}

          <div className={headings.length > 0 ? 'lg:col-span-8' : 'lg:col-span-10 lg:col-start-2'}>
            <div className="max-w-[68ch] space-y-6">
              {article.blocks.map((block, index) => {
                if (block.type === 'heading') {
                  return (
                    <h2
                      key={block.id}
                      id={block.id}
                      className="scroll-mt-28 pt-4 font-heading text-2xl font-semibold text-[#E9E9ED]"
                    >
                      {block.text}
                    </h2>
                  );
                }
                if (block.type === 'paragraph') {
                  return (
                    <p key={index} className="text-[16px] leading-[1.7] text-[#E9E9ED]/85">
                      {block.text}
                    </p>
                  );
                }
                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={index}
                      className="rounded-xl border border-white/10 bg-[#11131B] p-6"
                    >
                      <p className="font-heading text-lg italic leading-relaxed text-[#E9E9ED]">
                        &ldquo;{block.text}&rdquo;
                      </p>
                      {block.attribution && (
                        <footer className="mt-3 text-xs text-[#777B89]">
                          — {block.attribution}
                        </footer>
                      )}
                    </blockquote>
                  );
                }
                if (block.type === 'code') {
                  return (
                    <div
                      key={index}
                      className="overflow-hidden rounded-xl border border-white/10 bg-[#11131B]"
                    >
                      <div className="flex items-center justify-between border-b border-white/8 px-4 py-2.5 text-xs text-[#777B89]">
                        <span className="font-mono-tech">{block.filename || block.language}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(block.code)}
                          className="inline-flex items-center gap-1.5 text-xs text-[#E9E9ED] hover:text-[#9D8BFF]"
                        >
                          {copiedCode === block.code ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono-tech text-xs leading-relaxed text-[#E9E9ED]">
                        <code>{block.code}</code>
                      </pre>
                    </div>
                  );
                }
                return (
                  <ArticleDiagram
                    key={index}
                    diagramKey={block.diagramKey}
                    title={block.title}
                    caption={block.caption}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <section className="mx-auto mt-20 max-w-5xl border-t border-white/10 pt-12">
            <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
              Continue Reading
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/journal/${rel.slug}`}
                  className="rounded-2xl border border-white/10 bg-[#11131B] p-6 transition-colors hover:border-white/25"
                >
                  <p className="text-xs text-[#777B89]">
                    {rel.category} · {rel.readingTime}
                  </p>
                  <h3 className="mt-2 font-heading text-lg font-semibold text-[#E9E9ED]">
                    {rel.title}
                  </h3>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
