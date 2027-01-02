import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Languages, Loader2, Volume2, X } from 'lucide-react';
import { speakWordText, translateWord, WordTranslation } from '../utils/wordTranslator';

interface HoldToTranslateProps {
  onOpenTranslator: (initialWord?: string) => void;
  disabled?: boolean;
}

interface WordRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ActiveLookup {
  word: string;
  context: string;
  rect: WordRect;
  loading: boolean;
  result: WordTranslation | null;
  error: string | null;
}

interface HoldingState {
  word: string;
  rect: WordRect;
  x: number;
  y: number;
  progress: number; // 0 to 1 over HOLD_DURATION_MS
}

const HOLD_DURATION_MS = 2000;
const SHOW_INDICATOR_DELAY_MS = 180;
const MOVE_CANCEL_PX = 10;
const WORD_CHAR_RE = /[\p{L}\p{M}'’-]/u;

interface CssHighlightRegistryLike {
  set(name: string, highlight: unknown): void;
  delete(name: string): boolean;
}

function getCssHighlights(): CssHighlightRegistryLike | null {
  if (typeof window === 'undefined' || typeof CSS === 'undefined') return null;
  const cssWithHighlights = CSS as unknown as { highlights?: CssHighlightRegistryLike };
  if (!cssWithHighlights.highlights || typeof (globalThis as { Highlight?: unknown }).Highlight === 'undefined') {
    return null;
  }
  return cssWithHighlights.highlights;
}

function setHighlightRange(name: 'bac-translate-holding' | 'bac-translate-word', range: Range | null): void {
  const registry = getCssHighlights();
  if (!registry) return;
  try {
    if (!range) {
      registry.delete(name);
      return;
    }
    const HighlightCtor = (globalThis as unknown as { Highlight: new (...ranges: Range[]) => unknown }).Highlight;
    registry.set(name, new HighlightCtor(range));
  } catch {
    // ignore unsupported highlight errors
  }
}

function getCaretRangeFromPoint(x: number, y: number): { node: Text; offset: number } | null {
  const doc = document as Document & {
    caretRangeFromPoint?: (cx: number, cy: number) => Range | null;
    caretPositionFromPoint?: (cx: number, cy: number) => { offsetNode: Node; offset: number } | null;
  };

  let node: Node | null = null;
  let offset = 0;

  if (typeof doc.caretRangeFromPoint === 'function') {
    const r = doc.caretRangeFromPoint(x, y);
    if (!r) return null;
    node = r.startContainer;
    offset = r.startOffset;
  } else if (typeof doc.caretPositionFromPoint === 'function') {
    const pos = doc.caretPositionFromPoint(x, y);
    if (!pos) return null;
    node = pos.offsetNode;
    offset = pos.offset;
  } else {
    return null;
  }

  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  return { node: node as Text, offset };
}

function extractWordAtPoint(
  clientX: number,
  clientY: number
): { word: string; context: string; range: Range; rect: WordRect } | null {
  const caret = getCaretRangeFromPoint(clientX, clientY);
  if (!caret) return null;
  const text = caret.node.textContent ?? '';
  if (!text.trim()) return null;

  let idx = Math.min(Math.max(caret.offset, 0), Math.max(text.length - 1, 0));
  if (!WORD_CHAR_RE.test(text[idx] ?? '')) {
    if (idx > 0 && WORD_CHAR_RE.test(text[idx - 1] ?? '')) {
      idx -= 1;
    } else if (idx + 1 < text.length && WORD_CHAR_RE.test(text[idx + 1] ?? '')) {
      idx += 1;
    } else {
      return null;
    }
  }

  let start = idx;
  let end = idx + 1;
  while (start > 0 && WORD_CHAR_RE.test(text[start - 1])) start -= 1;
  while (end < text.length && WORD_CHAR_RE.test(text[end])) end += 1;

  // Trim stray leading/trailing hyphens or apostrophes
  while (start < end && /['’-]/.test(text[start])) start += 1;
  while (end > start && /['’-]/.test(text[end - 1])) end -= 1;

  const word = text.slice(start, end).trim();
  if (word.length < 2 || word.length > 60) return null;

  const range = document.createRange();
  range.setStart(caret.node, start);
  range.setEnd(caret.node, end);

  const clientRects = Array.from(range.getClientRects()).filter(
    (r) => r.width > 0 && r.height > 0
  );
  if (clientRects.length === 0) return null;

  // Choose the rect closest to the pointer (handles wrapped words cleanly)
  let best = clientRects[0];
  let bestDist = Infinity;
  for (const r of clientRects) {
    const cx = Math.min(Math.max(clientX, r.left), r.right);
    const cy = Math.min(Math.max(clientY, r.top), r.bottom);
    const d = Math.hypot(clientX - cx, clientY - cy);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }

  // Require the pointer to actually be close to the word (prevents accidental triggers in wide whitespace)
  if (bestDist > 26) return null;

  const contextStart = Math.max(0, start - 60);
  const contextEnd = Math.min(text.length, end + 60);
  const context = text.slice(contextStart, contextEnd).replace(/\s+/g, ' ').trim();

  return {
    word,
    context,
    range,
    rect: {
      left: best.left,
      top: best.top,
      width: best.width,
      height: best.height,
    },
  };
}

function shouldIgnoreTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  if (target.closest('[data-translator-ui="true"]')) return true;
  if (target.closest('[data-no-translate="true"]')) return true;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.closest('input, textarea, select, [contenteditable="true"]')) return true;
  return false;
}

export function HoldToTranslate({ onOpenTranslator, disabled = false }: HoldToTranslateProps) {
  const [holding, setHolding] = useState<HoldingState | null>(null);
  const [lookup, setLookup] = useState<ActiveLookup | null>(null);
  const [popupPos, setPopupPos] = useState<{ left: number; top: number; placement: 'below' | 'above' }>({
    left: 16,
    top: 16,
    placement: 'below',
  });

  const popupRef = useRef<HTMLDivElement | null>(null);
  const holdRangeRef = useRef<Range | null>(null);
  const activeRangeRef = useRef<Range | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const showTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const pointerOriginRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const suppressClickUntilRef = useRef<number>(0);
  const requestSeqRef = useRef<number>(0);
  const holdingActiveRef = useRef<boolean>(false);
  const lookupOpenRef = useRef<boolean>(false);
  const disabledRef = useRef<boolean>(disabled);

  useEffect(() => {
    lookupOpenRef.current = lookup !== null;
  }, [lookup]);

  const clearHoldTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    pointerOriginRef.current = null;
    holdingActiveRef.current = false;
    holdRangeRef.current = null;
    setHighlightRange('bac-translate-holding', null);
    setHolding(null);
  }, []);

  const dismissPopup = useCallback(() => {
    requestSeqRef.current += 1;
    activeRangeRef.current = null;
    setHighlightRange('bac-translate-word', null);
    setLookup(null);
  }, []);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled) {
      clearHoldTimers();
      dismissPopup();
    }
  }, [disabled, clearHoldTimers, dismissPopup]);

  const runLookup = useCallback(async (word: string, context: string, rect: WordRect, range: Range | null) => {
    const seq = ++requestSeqRef.current;
    activeRangeRef.current = range;
    setHighlightRange('bac-translate-word', range);

    setLookup({
      word,
      context,
      rect,
      loading: true,
      result: null,
      error: null,
    });

    try {
      const result = await translateWord(word, context);
      if (seq !== requestSeqRef.current) return;
      setLookup((prev) =>
        prev ? { ...prev, loading: false, result, error: null } : null
      );
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setLookup((prev) =>
        prev
          ? {
              ...prev,
              loading: false,
              error: err instanceof Error ? err.message : 'Could not translate this word.',
            }
          : null
      );
    }
  }, []);

  const handleLookupSynonym = useCallback(
    async (synonym: string) => {
      if (!lookup) return;
      const seq = ++requestSeqRef.current;
      setLookup((prev) =>
        prev ? { ...prev, word: synonym, loading: true, result: null, error: null } : null
      );
      try {
        const result = await translateWord(synonym);
        if (seq !== requestSeqRef.current) return;
        setLookup((prev) =>
          prev ? { ...prev, loading: false, result, error: null } : null
        );
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setLookup((prev) =>
          prev
            ? {
                ...prev,
                loading: false,
                error: err instanceof Error ? err.message : 'Could not translate this word.',
              }
            : null
        );
      }
    },
    [lookup]
  );

  // Reposition the floating popup smartly inside viewport bounds
  useLayoutEffect(() => {
    if (!lookup) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const popupEl = popupRef.current;
    const popupW = popupEl ? popupEl.offsetWidth : Math.min(320, vw - 24);
    const popupH = popupEl ? popupEl.offsetHeight : 220;
    const margin = 12;

    const centeredLeft = lookup.rect.left + lookup.rect.width / 2 - popupW / 2;
    const left = Math.max(margin, Math.min(centeredLeft, vw - popupW - margin));

    const spaceBelow = vh - (lookup.rect.top + lookup.rect.height);
    const spaceAbove = lookup.rect.top;
    const placeBelow = spaceBelow >= popupH + 14 || spaceBelow >= spaceAbove;
    const top = placeBelow
      ? Math.min(lookup.rect.top + lookup.rect.height + 10, vh - popupH - margin)
      : Math.max(margin, lookup.rect.top - popupH - 10);

    setPopupPos({ left, top: Math.max(margin, top), placement: placeBelow ? 'below' : 'above' });
  }, [lookup]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      // Only primary mouse button on PC or single touch on mobile
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.isPrimary === false) return;

      // Dismiss open popup when clicking/tapping outside it
      if (lookupOpenRef.current && !(e.target instanceof Element && e.target.closest('[data-translator-ui="true"]'))) {
        dismissPopup();
      }

      if (disabledRef.current) return;
      if (shouldIgnoreTarget(e.target)) return;

      clearHoldTimers();

      const hit = extractWordAtPoint(e.clientX, e.clientY);
      if (!hit) return;

      pointerOriginRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
      holdRangeRef.current = hit.range;
      holdStartRef.current = performance.now();

      showTimerRef.current = window.setTimeout(() => {
        holdingActiveRef.current = true;
        setHighlightRange('bac-translate-holding', hit.range);

        const tick = () => {
          if (!pointerOriginRef.current) return;
          const elapsed = performance.now() - holdStartRef.current;
          const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
          setHolding({
            word: hit.word,
            rect: hit.rect,
            x: pointerOriginRef.current.x,
            y: pointerOriginRef.current.y,
            progress,
          });
          if (progress < 1) {
            rafRef.current = window.requestAnimationFrame(tick);
          }
        };
        rafRef.current = window.requestAnimationFrame(tick);
      }, SHOW_INDICATOR_DELAY_MS);

      holdTimerRef.current = window.setTimeout(() => {
        suppressClickUntilRef.current = performance.now() + 650;
        const finalRange = holdRangeRef.current;
        clearHoldTimers();
        try {
          window.getSelection()?.removeAllRanges();
        } catch {
          // ignore
        }
        try {
          navigator.vibrate?.(18);
        } catch {
          // ignore
        }
        void runLookup(hit.word, hit.context, hit.rect, finalRange);
      }, HOLD_DURATION_MS);
    };

    const onPointerMove = (e: PointerEvent) => {
      const origin = pointerOriginRef.current;
      if (!origin || e.pointerId !== origin.pointerId) return;
      if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > MOVE_CANCEL_PX) {
        clearHoldTimers();
      }
    };

    const onPointerUpOrCancel = (e: PointerEvent) => {
      const origin = pointerOriginRef.current;
      if (!origin || e.pointerId !== origin.pointerId) return;
      clearHoldTimers();
    };

    const onClickCapture = (e: MouseEvent) => {
      if (
        performance.now() < suppressClickUntilRef.current &&
        !(e.target instanceof Element && e.target.closest('[data-translator-ui="true"]'))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (holdingActiveRef.current || performance.now() < suppressClickUntilRef.current) {
        e.preventDefault();
      }
    };

    const onSelectStart = (e: Event) => {
      if (holdingActiveRef.current) {
        e.preventDefault();
      }
    };

    const onScroll = () => {
      if (pointerOriginRef.current) {
        clearHoldTimers();
      }
      if (activeRangeRef.current) {
        const rects = Array.from(activeRangeRef.current.getClientRects()).filter(
          (r) => r.width > 0 && r.height > 0
        );
        if (rects.length > 0) {
          const r = rects[0];
          setLookup((prev) =>
            prev
              ? {
                  ...prev,
                  rect: { left: r.left, top: r.top, width: r.width, height: r.height },
                }
              : null
          );
        } else {
          dismissPopup();
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearHoldTimers();
        dismissPopup();
      }
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', onPointerUpOrCancel, true);
    document.addEventListener('pointercancel', onPointerUpOrCancel, true);
    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('selectstart', onSelectStart, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearHoldTimers();
      setHighlightRange('bac-translate-word', null);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerup', onPointerUpOrCancel, true);
      document.removeEventListener('pointercancel', onPointerUpOrCancel, true);
      document.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('selectstart', onSelectStart, true);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [clearHoldTimers, dismissPopup, runLookup]);

  const circumference = 2 * Math.PI * 16;

  return (
    <>
      {/* Red hold-charging box + circular 2s progress ring */}
      {holding && (
        <div data-translator-ui="true" className="pointer-events-none fixed inset-0 z-[90]">
          <div
            className="fixed rounded-[4px] border-b-2 border-red-500 bg-red-500/15 transition-opacity"
            style={{
              left: holding.rect.left - 2,
              top: holding.rect.top - 1,
              width: holding.rect.width + 4,
              height: holding.rect.height + 2,
            }}
          />
          <div
            className="fixed flex items-center gap-1.5 rounded-full bg-slate-950/92 px-2 py-1 text-white shadow-lg border border-red-500/40"
            style={{
              left: Math.max(8, Math.min(holding.rect.left + holding.rect.width / 2 - 42, window.innerWidth - 96)),
              top: Math.max(8, holding.rect.top - 48),
            }}
          >
            <svg width="24" height="24" viewBox="0 0 40 40" className="-rotate-90 shrink-0">
              <circle
                cx="20"
                cy="20"
                r="16"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="4"
              />
              <circle
                cx="20"
                cy="20"
                r="16"
                fill="none"
                stroke="#ef4444"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - holding.progress)}
              />
            </svg>
            <span className="font-mono text-[11px] font-semibold tabular-nums text-red-200 pr-1">
              {Math.max(0.1, (HOLD_DURATION_MS * (1 - holding.progress)) / 1000).toFixed(1)}s
            </span>
          </div>
        </div>
      )}

      {/* Persistent red highlight box on the selected word while popup is open (fallback + glow) */}
      {lookup && (
        <div
          data-translator-ui="true"
          className="pointer-events-none fixed z-[89] rounded-[4px] border border-red-500/60 border-b-2 border-b-red-600 bg-red-500/12"
          style={{
            left: lookup.rect.left - 3,
            top: lookup.rect.top - 2,
            width: lookup.rect.width + 6,
            height: lookup.rect.height + 4,
          }}
        />
      )}

      {/* Little floating translation & synonyms popup window */}
      {lookup && (
        <div
          ref={popupRef}
          data-translator-ui="true"
          role="dialog"
          aria-label={`Translation for ${lookup.word}`}
          className="fx-popup-in fixed z-[95] w-[min(320px,calc(100vw-24px))] rounded-2xl border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-900 shadow-2xl shadow-slate-900/20 overflow-hidden"
          style={{ left: popupPos.left, top: popupPos.top }}
        >
          {/* Compact header with selected word in red */}
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 bg-red-50/70 dark:bg-red-950/35 px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-base font-bold text-red-600 dark:text-red-400 break-words">
                  {lookup.result?.word || lookup.word}
                </span>
                {lookup.result && lookup.result.pos !== 'other' && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200/80 dark:border-slate-700">
                    {lookup.result.pos}
                    {lookup.result.posAr ? ` · ${lookup.result.posAr}` : ''}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => speakWordText(lookup.result?.word || lookup.word)}
                aria-label="Listen to pronunciation"
                title="Listen"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={dismissPopup}
                aria-label="Close translation popup"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-3 text-xs">
            {lookup.loading && (
              <div className="flex items-center gap-2 py-2 text-slate-500 dark:text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-red-500" />
                <span>Translating…</span>
              </div>
            )}

            {lookup.error && !lookup.loading && (
              <p className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3 py-2 text-rose-700 dark:text-rose-300 leading-relaxed">
                {lookup.error}
              </p>
            )}

            {lookup.result && !lookup.loading && (
              <>
                <div className="space-y-1">
                  {lookup.result.translationAr && (
                    <p
                      dir="rtl"
                      className="font-arabic text-base font-semibold text-slate-900 dark:text-slate-50 leading-relaxed"
                    >
                      {lookup.result.translationAr}
                    </p>
                  )}
                  {lookup.result.translationEn && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lookup.result.translationEn}
                    </p>
                  )}
                </div>

                {(lookup.result.synonymsEn.length > 0 || lookup.result.synonymsAr.length > 0) && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5 space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Synonyms · مُرَادِفَاتٌ
                    </p>
                    {lookup.result.synonymsEn.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {lookup.result.synonymsEn.map((syn) => (
                          <button
                            key={syn}
                            type="button"
                            onClick={() => void handleLookupSynonym(syn)}
                            className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                          >
                            {syn}
                          </button>
                        ))}
                      </div>
                    )}
                    {lookup.result.synonymsAr.length > 0 && (
                      <div className="flex flex-wrap gap-1.5" dir="rtl">
                        {lookup.result.synonymsAr.map((syn) => (
                          <button
                            key={syn}
                            type="button"
                            onClick={() => void handleLookupSynonym(syn)}
                            className="font-arabic rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[12px] text-slate-700 dark:text-slate-200 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                          >
                            {syn}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {lookup.result.exampleEn && (
                  <p className="border-t border-slate-100 dark:border-slate-800 pt-2 text-[11px] italic text-slate-500 dark:text-slate-400 leading-relaxed">
                    “{lookup.result.exampleEn}”
                  </p>
                )}
              </>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2 text-[11px]">
              <span className="text-slate-400 dark:text-slate-500">
                Hold any word 2s
              </span>
              <button
                type="button"
                onClick={() => {
                  const word = lookup.result?.word || lookup.word;
                  dismissPopup();
                  onOpenTranslator(word);
                }}
                className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                <Languages className="h-3.5 w-3.5" />
                <span>Open Translator</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
