import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Play,
  Plus,
  Share2,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  MODE_LABELS,
  detectCategoryFromInput,
  extractYouTubeId,
  formatIndex,
  sanitizeExternalUrl,
} from '../data/splitPresets';
import {
  PaneCategory,
  PaneItem,
  PaneMode,
  SplitCount,
  SplitPane,
  VirtualMouseConfig,
} from '../types/splitWindow';

interface SplitPaneCardProps {
  pane: SplitPane;
  slotIndex: number;
  splitCount: SplitCount;
  scrollPercent: number;
  isAutoScrolling: boolean;
  spawnedMice: VirtualMouseConfig[];
  registerScrollRef: (paneId: string, el: HTMLDivElement | null) => void;
  onPaneScroll: (
    paneId: string,
    scrollTop: number,
    scrollHeight: number,
    clientHeight: number
  ) => void;
  onChangeMode: (paneId: string, mode: PaneMode) => void;
  onAddItem: (paneId: string, item: Omit<PaneItem, 'id'>) => void;
  onRemoveItem: (paneId: string, itemId: string) => void;
  onScrollToTop: (paneId: string) => void;
}

const MODES: PaneMode[] = ['mix', 'text', 'youtube', 'facebook'];
const CATEGORIES: PaneCategory[] = ['text', 'youtube', 'facebook'];

function getGridPlacementClass(slotIndex: number, splitCount: SplitCount): string {
  if (splitCount === 2) {
    return slotIndex === 0
      ? 'lg:col-start-1 lg:row-start-1'
      : 'lg:col-start-2 lg:row-start-1';
  }
  if (splitCount === 4) {
    switch (slotIndex) {
      case 0:
        return 'lg:col-start-1 lg:row-start-1';
      case 1:
        return 'lg:col-start-2 lg:row-start-1';
      case 2:
        return 'lg:col-start-2 lg:row-start-2';
      case 3:
      default:
        return 'lg:col-start-1 lg:row-start-2';
    }
  }
  switch (slotIndex) {
    case 0:
      return 'lg:col-start-1 lg:row-start-1';
    case 1:
      return 'lg:col-start-2 lg:row-start-1';
    case 2:
      return 'lg:col-start-3 lg:row-start-1';
    case 3:
      return 'lg:col-start-3 lg:row-start-2';
    case 4:
      return 'lg:col-start-2 lg:row-start-2';
    case 5:
    default:
      return 'lg:col-start-1 lg:row-start-2';
  }
}

export const SplitPaneCard: React.FC<SplitPaneCardProps> = ({
  pane,
  slotIndex,
  splitCount,
  scrollPercent,
  isAutoScrolling,
  spawnedMice,
  registerScrollRef,
  onPaneScroll,
  onChangeMode,
  onAddItem,
  onRemoveItem,
  onScrollToTop,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCategory, setNewCategory] = useState<PaneCategory>(
    pane.mode === 'mix' ? 'text' : pane.mode
  );
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredItems =
    pane.mode === 'mix'
      ? pane.items
      : pane.items.filter((item) => item.category === pane.mode);

  const handleOpenAdd = () => {
    setNewCategory(pane.mode === 'mix' ? 'text' : pane.mode);
    setFormError(null);
    setShowAddForm((prev) => !prev);
  };

  const handleUrlChange = (val: string) => {
    setNewUrl(val);
    setFormError(null);
    if (pane.mode === 'mix') {
      const detected = detectCategoryFromInput(newTitle, val);
      if (detected !== 'text') {
        setNewCategory(detected);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      setFormError('Entrez un titre pour cet élément.');
      return;
    }

    const rawUrl = newUrl.trim();
    const safeUrl = rawUrl ? sanitizeExternalUrl(rawUrl) : null;
    if (rawUrl && !safeUrl) {
      setFormError('Lien invalide (exemple : https://www.youtube.com/watch?v=...).');
      return;
    }

    onAddItem(pane.id, {
      category: newCategory,
      title: cleanTitle,
      content:
        newContent.trim() ||
        (newCategory === 'youtube'
          ? 'Vidéo YouTube ajoutée à cette fenêtre.'
          : newCategory === 'facebook'
            ? 'Lien Facebook ajouté à cette fenêtre.'
            : cleanTitle),
      url: safeUrl ?? undefined,
    });

    setNewTitle('');
    setNewContent('');
    setNewUrl('');
    setFormError(null);
    setShowAddForm(false);
  };

  const handleCopy = async (item: PaneItem) => {
    const safe = sanitizeExternalUrl(item.url);
    const text = safe ? `${item.title} — ${safe}` : `${item.title}\n${item.content}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const placementClass = getGridPlacementClass(slotIndex, splitCount);
  const hasSpawned = spawnedMice.length > 0;
  const heightClass =
    splitCount === 6
      ? 'h-[330px] lg:h-[340px]'
      : splitCount === 4
        ? 'h-[350px] lg:h-[360px]'
        : 'h-[500px] lg:h-[calc(100vh-285px)] lg:min-h-[420px]';

  return (
    <motion.section
      layout
      transition={{ type: 'spring', stiffness: 280, damping: 30 }}
      data-pane-id={pane.id}
      aria-label={pane.name}
      className={`${placementClass} relative flex flex-col overflow-hidden rounded-xl border bg-slate-900/90 ${
        hasSpawned
          ? 'border-emerald-500/80'
          : isAutoScrolling
            ? 'border-amber-500/60'
            : 'border-slate-800'
      } ${heightClass}`}
    >
      {/* Pane Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/80 px-3 py-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-semibold text-white">{pane.name}</span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-amber-400">
            {scrollPercent}%
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-400">
            {filteredItems.length}
          </span>
          {hasSpawned && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-emerald-400">
                {spawnedMice.length} souris (clic gauche = effacer)
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <div
            role="group"
            aria-label={`Filtre de ${pane.name}`}
            className="flex items-center gap-0.5 rounded-md border border-slate-800 bg-slate-900 p-0.5"
          >
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeMode(pane.id, m)}
                className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pane.mode === m
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onScrollToTop(pane.id)}
            title="Remonter en haut de cette fenêtre"
            aria-label={`Remonter ${pane.name} en haut`}
            className="rounded-md border border-slate-800 bg-slate-900 p-1 text-slate-400 transition-colors hover:text-white cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showAddForm ? (
              <X className="h-3 w-3" />
            ) : (
              <Plus className="h-3 w-3" />
            )}
            <span>{showAddForm ? 'Fermer' : 'Ajouter'}</span>
          </button>
        </div>
      </div>

      {/* Inline Add Drawer */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="border-b border-slate-800 bg-slate-950/60 p-3 space-y-2 shrink-0"
        >
          {pane.mode === 'mix' && (
            <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 p-0.5 w-fit">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewCategory(cat)}
                  className={`rounded px-2 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                    newCategory === cat
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                setFormError(null);
              }}
              placeholder="Titre…"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="text"
              value={newUrl}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="Lien YouTube / Facebook (optionnel)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <textarea
            rows={2}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Texte ou note (optionnel)…"
            className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <button
            type="submit"
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            Ajouter à {pane.name}
          </button>
        </form>
      )}

      {/* Scrollable Feed Viewport */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={(el) => registerScrollRef(pane.id, el)}
          onScroll={(e) => {
            const target = e.currentTarget;
            onPaneScroll(
              pane.id,
              target.scrollTop,
              target.scrollHeight,
              target.clientHeight
            );
          }}
          className="pane-scroll flex-1 overflow-y-auto p-3.5 space-y-3"
        >
          {filteredItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-800 px-4 py-8 text-center text-xs text-slate-400">
              Aucun élément {MODE_LABELS[pane.mode]} dans cette fenêtre.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const safeUrl = sanitizeExternalUrl(item.url);
              const ytId =
                item.category === 'youtube' ? extractYouTubeId(item.url) : null;
              const isPlayerOpen = Boolean(openVideoIds[item.id]);

              const CategoryIcon =
                item.category === 'youtube'
                  ? Play
                  : item.category === 'facebook'
                    ? Share2
                    : Type;

              return (
                <article
                  key={item.id}
                  className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono tabular-nums text-amber-400">
                        #{formatIndex(idx)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <CategoryIcon className="h-3 w-3" aria-hidden="true" />
                        {CATEGORY_LABELS[item.category]}
                      </span>
                    </div>

                    {pane.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveItem(pane.id, item.id)}
                        aria-label={`Supprimer ${item.title}`}
                        className="rounded p-1 text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="mt-1 font-display text-sm font-semibold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-slate-300 whitespace-pre-line">
                    {item.content}
                  </p>

                  {ytId && isPlayerOpen && (
                    <div className="mt-2.5 overflow-hidden rounded-lg border border-slate-800 bg-black aspect-video">
                      <iframe
                        className="h-full w-full"
                        src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                        title={item.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}

                  {safeUrl && (
                    <p className="mt-2 truncate font-mono text-[11px] text-slate-500">
                      {safeUrl}
                    </p>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {ytId && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenVideoIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-rose-600/90 px-2 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="h-3 w-3" />
                        <span>{isPlayerOpen ? 'Masquer' : 'Lire'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copier</span>
                        </>
                      )}
                    </button>

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                      >
                        <span>Ouvrir</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Pinned Virtual Mice SVG reticles inside this pane */}
        {spawnedMice.some(
          (m) => m.anchorPos && m.anchorPos.paneId === pane.id
        ) && (
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            aria-hidden="true"
          >
            {spawnedMice.map((vm) => {
              if (!vm.anchorPos || vm.anchorPos.paneId !== pane.id) return null;
              return (
                <g
                  key={vm.id}
                  transform={`translate(${vm.anchorPos.x}, ${vm.anchorPos.y})`}
                >
                  <circle
                    cx="0"
                    cy="0"
                    r="21"
                    fill="#0B1120"
                    fillOpacity="0.92"
                    stroke="#10B981"
                    strokeWidth="2"
                  />
                  <rect
                    x="-6.5"
                    y="-10.5"
                    width="13"
                    height="19"
                    rx="6.5"
                    fill="#0F172A"
                    stroke="#94A3B8"
                    strokeWidth="1.25"
                  />
                  <rect
                    x="-2"
                    y="-7"
                    width="4"
                    height="5.5"
                    rx="2"
                    fill="#10B981"
                  />
                  <polygon
                    points="0,15 -4,10 4,10"
                    fill={vm.direction === 'down' ? '#10B981' : '#64748B'}
                  />
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </motion.section>
  );
};
