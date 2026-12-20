import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { FestiveSheetCanvas } from './components/FestiveSheetCanvas';
import type {
  FestivalId,
  HostContext,
  HostTier,
  LayoutMode,
  MakerFormState,
  PaperSize,
  PersonalizeMode,
  SlotContent,
  ThemeId,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_FORM_STATE,
  FESTIVAL_LIST,
  FESTIVAL_PRESETS,
  FIELD_LIMITS,
  LAYOUT_BY_ID,
  LAYOUT_OPTIONS,
  THEME_OPTIONS,
  TOOL_SLUG,
  TOOL_SUBTITLE,
  TOOL_TITLE,
  VALID_FESTIVAL_IDS,
  VALID_LAYOUT_MODES,
  VALID_THEME_IDS,
  createDefaultSlot,
  isPresetDefaultCopy,
} from './data/festivals';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

function sanitizeSlot(
  raw: unknown,
  fallbackFestival: FestivalId,
  fallbackSlot: SlotContent
): SlotContent {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...fallbackSlot };
  }
  const obj = raw as Record<string, unknown>;
  const festival: FestivalId =
    typeof obj.festival === 'string' &&
    VALID_FESTIVAL_IDS.has(obj.festival as FestivalId)
      ? (obj.festival as FestivalId)
      : fallbackFestival;
  const greeting =
    typeof obj.greeting === 'string'
      ? obj.greeting.slice(0, FIELD_LIMITS.greeting)
      : fallbackSlot.greeting;
  const message =
    typeof obj.message === 'string'
      ? obj.message.slice(0, FIELD_LIMITS.message)
      : fallbackSlot.message;
  const to =
    typeof obj.to === 'string'
      ? obj.to.slice(0, FIELD_LIMITS.to)
      : fallbackSlot.to;
  const from =
    typeof obj.from === 'string'
      ? obj.from.slice(0, FIELD_LIMITS.from)
      : fallbackSlot.from;
  const insideMessage =
    typeof obj.insideMessage === 'string'
      ? obj.insideMessage.slice(0, FIELD_LIMITS.insideMessage)
      : fallbackSlot.insideMessage;

  return {
    festival,
    greeting,
    message,
    to,
    from,
    insideMessage,
  };
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: MakerFormState
): MakerFormState {
  const paperSize: PaperSize =
    raw.paperSize === 'a4' || raw.paperSize === 'letter'
      ? raw.paperSize
      : defaults.paperSize;

  const festival: FestivalId =
    typeof raw.festival === 'string' &&
    VALID_FESTIVAL_IDS.has(raw.festival as FestivalId)
      ? (raw.festival as FestivalId)
      : defaults.festival;

  const layoutMode: LayoutMode =
    typeof raw.layoutMode === 'string' &&
    VALID_LAYOUT_MODES.has(raw.layoutMode as LayoutMode)
      ? (raw.layoutMode as LayoutMode)
      : defaults.layoutMode;

  const personalizeMode: PersonalizeMode =
    raw.personalizeMode === 'same' || raw.personalizeMode === 'per-slot'
      ? raw.personalizeMode
      : defaults.personalizeMode;

  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  const shared = sanitizeSlot(
    raw.shared,
    festival,
    createDefaultSlot(festival, '')
  );

  const rawSlots = Array.isArray(raw.slots) ? raw.slots : [];
  const slots = Array.from({ length: 8 }, (_, idx) => {
    const fallback = defaults.slots[idx] ?? createDefaultSlot(festival, '');
    return sanitizeSlot(rawSlots[idx], festival, fallback);
  });

  const showCutGuides =
    typeof raw.showCutGuides === 'boolean'
      ? raw.showCutGuides
      : defaults.showCutGuides;

  const showPunchHoles =
    typeof raw.showPunchHoles === 'boolean'
      ? raw.showPunchHoles
      : defaults.showPunchHoles;

  const includeInsidePage =
    typeof raw.includeInsidePage === 'boolean'
      ? raw.includeInsidePage
      : defaults.includeInsidePage;

  return {
    paperSize,
    festival,
    layoutMode,
    personalizeMode,
    shared,
    slots,
    showCutGuides,
    showPunchHoles,
    includeInsidePage,
    themeId,
  };
}

function buildExportFilename(festival: FestivalId, layoutMode: LayoutMode): string {
  const layoutSlug =
    layoutMode === 'tags-8up'
      ? '8up-gift-tags'
      : layoutMode === 'flat-4up'
        ? '4up-flat-cards'
        : '2up-folded-cards';
  const combined = `singapore-${festival}-${layoutSlug}`
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);
  return `${combined || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );

  const {
    paperSize,
    festival,
    layoutMode,
    personalizeMode,
    shared,
    slots,
    showCutGuides,
    showPunchHoles,
    includeInsidePage,
    themeId,
  } = formState;

  const [activeSlotIndex, setActiveSlotIndex] = useState(0);

  const layoutMeta = LAYOUT_BY_ID[layoutMode];
  const visibleSlotCount = layoutMeta.slotCount;
  const safeSlotIndex = Math.min(activeSlotIndex, visibleSlotCount - 1);
  const pageCount = layoutMode === 'folded-2up' && includeInsidePage ? 2 : 1;

  useEffect(() => {
    if (activeSlotIndex >= visibleSlotCount) {
      setActiveSlotIndex(0);
    }
  }, [activeSlotIndex, visibleSlotCount]);

  const updateFormField = useCallback(
    <K extends keyof MakerFormState>(field: K, value: MakerFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const handleSelectFestival = useCallback(
    (nextFestival: FestivalId) => {
      const preset = FESTIVAL_PRESETS[nextFestival];
      setFormState((prev) => {
        const updateSharedCopy = isPresetDefaultCopy(prev.shared);
        const nextShared: SlotContent = {
          ...prev.shared,
          festival: nextFestival,
          ...(updateSharedCopy
            ? {
                greeting: preset.defaultGreeting,
                message: preset.defaultMessage,
                insideMessage: preset.defaultInsideMessage,
              }
            : {}),
        };

        const nextSlots = prev.slots.map((slot) => {
          const updateSlotCopy = isPresetDefaultCopy(slot);
          return {
            ...slot,
            festival: nextFestival,
            ...(updateSlotCopy
              ? {
                  greeting: preset.defaultGreeting,
                  message: preset.defaultMessage,
                  insideMessage: preset.defaultInsideMessage,
                }
              : {}),
          };
        });

        return {
          ...prev,
          festival: nextFestival,
          shared: nextShared,
          slots: nextSlots,
        };
      });
    },
    [setFormState]
  );

  const updateSharedField = useCallback(
    <K extends keyof SlotContent>(field: K, value: SlotContent[K]) => {
      setFormState((prev) => ({
        ...prev,
        shared: {
          ...prev.shared,
          [field]: value,
        },
      }));
    },
    [setFormState]
  );

  const updateActiveSlotField = useCallback(
    <K extends keyof SlotContent>(
      index: number,
      field: K,
      value: SlotContent[K]
    ) => {
      setFormState((prev) => ({
        ...prev,
        slots: prev.slots.map((slot, idx) =>
          idx === index ? { ...slot, [field]: value } : slot
        ),
      }));
    },
    [setFormState]
  );

  const handleApplyFestivalPresetCopy = useCallback(() => {
    setFormState((prev) => {
      if (prev.personalizeMode === 'same') {
        const preset = FESTIVAL_PRESETS[prev.festival];
        return {
          ...prev,
          shared: {
            ...prev.shared,
            festival: prev.festival,
            greeting: preset.defaultGreeting,
            message: preset.defaultMessage,
            insideMessage: preset.defaultInsideMessage,
          },
        };
      }
      const targetSlot = prev.slots[safeSlotIndex] ?? prev.slots[0];
      const preset = FESTIVAL_PRESETS[targetSlot.festival];
      return {
        ...prev,
        slots: prev.slots.map((slot, idx) =>
          idx === safeSlotIndex
            ? {
                ...slot,
                greeting: preset.defaultGreeting,
                message: preset.defaultMessage,
                insideMessage: preset.defaultInsideMessage,
              }
            : slot
        ),
      };
    });
  }, [safeSlotIndex, setFormState]);

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_FORM_STATE);
    setActiveSlotIndex(0);
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored A4 paper size, Chinese New Year 8-Up Gift Tags, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const handleCopySlot1ToAll = useCallback(() => {
    setFormState((prev) => {
      const source = prev.slots[0];
      return {
        ...prev,
        slots: prev.slots.map((slot, idx) =>
          idx === 0 ? slot : { ...source }
        ),
      };
    });
    showToast({
      tone: 'info',
      title: 'Applied Slot 1 to all slots',
      detail: 'All slots now share Slot 1’s festival motif, greeting, and message.',
    });
  }, [setFormState, showToast]);

  const resolvedSlots = useMemo<SlotContent[]>(() => {
    if (personalizeMode === 'same') {
      const unified: SlotContent = { ...shared, festival };
      return Array.from({ length: 8 }, () => unified);
    }
    return slots;
  }, [festival, personalizeMode, shared, slots]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = buildExportFilename(festival, layoutMode);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const activeEditorSlot =
    personalizeMode === 'same' ? shared : slots[safeSlotIndex] ?? slots[0];
  const activeEditorFestival =
    personalizeMode === 'same' ? festival : activeEditorSlot.festival;
  const activeFestivalPreset = FESTIVAL_PRESETS[activeEditorFestival];
  const showInsideEditor = layoutMode === 'folded-2up' && includeInsidePage;

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector (A4 default for Singapore, US Letter toggle) */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['a4', 'letter'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Festival & Multi-Up Layout */}
      <section aria-labelledby="section-festival" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-festival" className="text-xs font-semibold text-slate-900">
            1. Festival &amp; Layout
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Singapore Festival
          </span>
          <div
            role="radiogroup"
            aria-label="Singapore festival occasion"
            className="grid grid-cols-2 gap-2"
          >
            {FESTIVAL_LIST.map((item) => {
              const isSelected = festival === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectFestival(item.id)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <span className="text-xs font-semibold block leading-tight truncate">
                    {item.name}
                  </span>
                  <span
                    className={`text-[11px] block mt-0.5 leading-tight truncate ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {item.motifLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Multi-Up Sheet Layout
          </span>
          <div
            role="radiogroup"
            aria-label="Multi-up sheet layout"
            className="grid grid-cols-3 gap-1.5"
          >
            {LAYOUT_OPTIONS.map((option) => {
              const isSelected = layoutMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => updateFormField('layoutMode', option.id)}
                  className={`min-h-[48px] px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <span className="text-xs font-semibold block leading-tight whitespace-nowrap">
                    {option.shortLabel}
                  </span>
                  <span
                    className={`text-[11px] block mt-0.5 leading-tight font-tabular ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {option.gridSpec}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Messages & Recipients */}
      <section aria-labelledby="section-messages" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-messages" className="text-xs font-semibold text-slate-900">
            2. Messages &amp; Recipients
          </h2>
          {!isPresetDefaultCopy(activeEditorSlot) ? (
            <button
              type="button"
              onClick={handleApplyFestivalPresetCopy}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
            >
              Use {activeFestivalPreset.shortName} default
            </button>
          ) : null}
        </div>

        {/* Same for All vs Customize Each Slot segmented toggle */}
        <div
          role="group"
          aria-label="Personalization mode"
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
        >
          {(
            [
              { id: 'same', label: 'Same for All' },
              { id: 'per-slot', label: 'Customize Each Slot' },
            ] as const
          ).map((modeOption) => {
            const isSelected = personalizeMode === modeOption.id;
            return (
              <button
                key={modeOption.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('personalizeMode', modeOption.id)}
                className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {modeOption.label}
              </button>
            );
          })}
        </div>

        {/* Slot Selector & Per-Slot Motif Switcher */}
        {personalizeMode === 'per-slot' ? (
          <div className="space-y-3 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 font-tabular">
                Editing Slot {safeSlotIndex + 1} of {visibleSlotCount}
              </span>
              <button
                type="button"
                onClick={handleCopySlot1ToAll}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
              >
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>Copy Slot 1 to All</span>
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Select card or tag slot"
              className={`grid gap-1.5 ${
                visibleSlotCount === 8
                  ? 'grid-cols-4'
                  : visibleSlotCount === 4
                    ? 'grid-cols-4'
                    : 'grid-cols-2'
              }`}
            >
              {Array.from({ length: visibleSlotCount }, (_, idx) => {
                const isSelected = safeSlotIndex === idx;
                const slotItem = slots[idx];
                const recipientPreview = slotItem?.to.trim();
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveSlotIndex(idx)}
                    className={`min-h-[38px] px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <span className="text-[11px] font-semibold font-tabular block leading-tight">
                      #{idx + 1}
                    </span>
                    <span
                      className={`text-[10px] block truncate leading-tight mt-0.5 ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {recipientPreview || FESTIVAL_PRESETS[slotItem.festival].shortName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Per-Slot Festival Motif Override */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">
                Slot {safeSlotIndex + 1} Festival Motif
              </span>
              <div
                role="group"
                aria-label="Slot festival motif"
                className="grid grid-cols-4 gap-1"
              >
                {FESTIVAL_LIST.map((item) => {
                  const isSelected = activeEditorSlot.festival === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        const preset = FESTIVAL_PRESETS[item.id];
                        setFormState((prev) => ({
                          ...prev,
                          slots: prev.slots.map((slot, idx) => {
                            if (idx !== safeSlotIndex) return slot;
                            const shouldSyncCopy = isPresetDefaultCopy(slot);
                            return {
                              ...slot,
                              festival: item.id,
                              ...(shouldSyncCopy
                                ? {
                                    greeting: preset.defaultGreeting,
                                    message: preset.defaultMessage,
                                    insideMessage: preset.defaultInsideMessage,
                                  }
                                : {}),
                            };
                          }),
                        }));
                      }}
                      className={`min-h-[32px] px-1.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {item.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Greeting Headline */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="greeting-input" className="text-xs font-medium text-slate-700">
              Greeting Headline
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {activeEditorSlot.greeting.length}/{FIELD_LIMITS.greeting}
            </span>
          </div>
          <input
            id="greeting-input"
            type="text"
            value={activeEditorSlot.greeting}
            maxLength={FIELD_LIMITS.greeting}
            onChange={(e) =>
              personalizeMode === 'same'
                ? updateSharedField('greeting', e.target.value)
                : updateActiveSlotField(safeSlotIndex, 'greeting', e.target.value)
            }
            placeholder={activeFestivalPreset.defaultGreeting}
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        {/* Short Festive Message */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="message-input" className="text-xs font-medium text-slate-700">
              Festive Wish
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {activeEditorSlot.message.length}/{FIELD_LIMITS.message}
            </span>
          </div>
          <input
            id="message-input"
            type="text"
            value={activeEditorSlot.message}
            maxLength={FIELD_LIMITS.message}
            onChange={(e) =>
              personalizeMode === 'same'
                ? updateSharedField('message', e.target.value)
                : updateActiveSlotField(safeSlotIndex, 'message', e.target.value)
            }
            placeholder={activeFestivalPreset.defaultMessage}
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        {/* To & From */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="to-input" className="text-xs font-medium text-slate-700">
                To (Blank = write-in)
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {activeEditorSlot.to.length}/{FIELD_LIMITS.to}
              </span>
            </div>
            <input
              id="to-input"
              type="text"
              value={activeEditorSlot.to}
              maxLength={FIELD_LIMITS.to}
              onChange={(e) =>
                personalizeMode === 'same'
                  ? updateSharedField('to', e.target.value)
                  : updateActiveSlotField(safeSlotIndex, 'to', e.target.value)
              }
              placeholder="Leave blank to handwrite"
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="from-input" className="text-xs font-medium text-slate-700">
                From
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {activeEditorSlot.from.length}/{FIELD_LIMITS.from}
              </span>
            </div>
            <input
              id="from-input"
              type="text"
              value={activeEditorSlot.from}
              maxLength={FIELD_LIMITS.from}
              onChange={(e) =>
                personalizeMode === 'same'
                  ? updateSharedField('from', e.target.value)
                  : updateActiveSlotField(safeSlotIndex, 'from', e.target.value)
              }
              placeholder={activeFestivalPreset.defaultFrom}
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Optional Inside Card Message (Page 2 for 2-Up Folded Cards) */}
        {showInsideEditor ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="inside-input" className="text-xs font-medium text-slate-700">
                Inside Card Message (Page 2)
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {activeEditorSlot.insideMessage.length}/{FIELD_LIMITS.insideMessage}
              </span>
            </div>
            <textarea
              id="inside-input"
              rows={3}
              value={activeEditorSlot.insideMessage}
              maxLength={FIELD_LIMITS.insideMessage}
              onChange={(e) =>
                personalizeMode === 'same'
                  ? updateSharedField('insideMessage', e.target.value)
                  : updateActiveSlotField(safeSlotIndex, 'insideMessage', e.target.value)
              }
              placeholder={activeFestivalPreset.defaultInsideMessage}
              className="w-full px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors resize-none"
            />
          </div>
        ) : null}
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Print & Cut Guides */}
      <section aria-labelledby="section-options" className="space-y-2.5">
        <h2 id="section-options" className="text-xs font-semibold text-slate-900">
          3. Print &amp; Cut Options
        </h2>

        <label className="flex items-center justify-between gap-3 min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-900 block">
              Cut &amp; fold guides
            </span>
            <span className="text-[11px] text-slate-500 block">
              Dashed trim lines, crop marks &amp; center fold guide
            </span>
          </div>
          <input
            type="checkbox"
            checked={showCutGuides}
            onChange={(e) => updateFormField('showCutGuides', e.target.checked)}
            className="w-4 h-4 accent-slate-900 rounded cursor-pointer shrink-0"
          />
        </label>

        {layoutMode === 'tags-8up' ? (
          <label className="flex items-center justify-between gap-3 min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
            <div className="min-w-0">
              <span className="text-xs font-medium text-slate-900 block">
                Punch-hole markers
              </span>
              <span className="text-[11px] text-slate-500 block">
                Top-center string hole guide on each gift tag
              </span>
            </div>
            <input
              type="checkbox"
              checked={showPunchHoles}
              onChange={(e) => updateFormField('showPunchHoles', e.target.checked)}
              className="w-4 h-4 accent-slate-900 rounded cursor-pointer shrink-0"
            />
          </label>
        ) : null}

        {layoutMode === 'folded-2up' ? (
          <label className="flex items-center justify-between gap-3 min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
            <div className="min-w-0">
              <span className="text-xs font-medium text-slate-900 block">
                Include inside message page
              </span>
              <span className="text-[11px] text-slate-500 block">
                Adds Page 2 spread for double-sided printing
              </span>
            </div>
            <input
              type="checkbox"
              checked={includeInsidePage}
              onChange={(e) => updateFormField('includeInsidePage', e.target.checked)}
              className="w-4 h-4 accent-slate-900 rounded cursor-pointer shrink-0"
            />
          </label>
        ) : null}
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Cardstock Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 200–250 gsm matte cardstock (A4 or US Letter)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Select Actual Size (disable &ldquo;Fit to Page&rdquo;) in your PDF viewer so multi-up
          trim grids and 36 pt safe margins align accurately.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Trim, Score &amp; Punch Cleanly
          </strong>
          Cut along the dashed trim lines with a paper trimmer, lightly score folded card
          centerlines before creasing, and punch tag holes with a 3–5 mm punch.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Double-Sided Folded Cards
          </strong>
          When using the optional Page 2 inside spread on 2-Up Folded Cards, enable duplex
          printing with &ldquo;Flip on Long Edge&rdquo; for aligned interiors.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle={TOOL_TITLE}
      toolSubtitle={TOOL_SUBTITLE}
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <FestiveSheetCanvas
          paper={paper}
          layoutMode={layoutMode}
          slots={resolvedSlots}
          showCutGuides={showCutGuides}
          showPunchHoles={showPunchHoles}
          includeInsidePage={includeInsidePage}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
