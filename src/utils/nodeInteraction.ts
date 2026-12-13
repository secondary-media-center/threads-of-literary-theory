import type { DisplayMode, ThemeMode, ThreadIllumination } from '../types/theory';

export interface NodeTapResult {
  nextSelectedId: string;
  openDossier: boolean;
}

/**
 * Resolves canvas node tap/click behavior:
 * - When the monograph reader is closed: tapping an unlit thinker illuminates it first
 *   without covering the canvas; tapping an already-lit thinker opens its monograph.
 * - When the monograph reader is already open (e.g., desktop split view): tapping any
 *   thinker switches focus and keeps the monograph synchronized.
 */
export function resolveNodeTapAction(
  clickedId: string,
  selectedId: string,
  dossierOpen: boolean
): NodeTapResult {
  if (dossierOpen) {
    return { nextSelectedId: clickedId, openDossier: true };
  }
  if (clickedId !== selectedId) {
    return { nextSelectedId: clickedId, openDossier: false };
  }
  return { nextSelectedId: clickedId, openDossier: true };
}

export interface CanvasNodeVisualInput {
  displayMode: DisplayMode;
  themeMode: ThemeMode;
  isSelected: boolean;
  isHovered: boolean;
  inChain: boolean;
  isMatch: boolean;
  threadIlluminationKind: ThreadIllumination['kind'];
}

export interface CanvasNodeVisualState {
  sigilEmphasis: number;
  labelOpacity: number;
  useBrightLifespan: boolean;
}

/**
 * Computes sigil and typography emphasis across Regular, Sero, and Phone display modes.
 * Phone mode keeps general/unselected names clearly legible (~0.92) rather than dark gray,
 * while still letting lit/selected thinkers and their active lineage pop at 1.0.
 */
export function getCanvasNodeVisualState({
  displayMode,
  themeMode,
  isSelected,
  isHovered,
  inChain,
  isMatch,
  threadIlluminationKind,
}: CanvasNodeVisualInput): CanvasNodeVisualState {
  const isPhone = displayMode === 'phone';
  const isSero = displayMode === 'sero';

  const sigilEmphasis = !isMatch
    ? 0.2
    : isSelected || isHovered
      ? 1
      : threadIlluminationKind === 'all'
        ? 0.94
        : inChain
          ? isPhone
            ? 0.94
            : 0.88
          : isPhone
            ? themeMode === 'light'
              ? 0.9
              : 0.86
            : themeMode === 'light'
              ? 0.78
              : 0.65;

  const labelOpacity = !isMatch
    ? 0.25
    : isSelected || isHovered
      ? 1
      : inChain
        ? isPhone
          ? 0.98
          : 0.96
        : isPhone
          ? 0.92
          : isSero
            ? themeMode === 'light'
              ? 0.85
              : 0.78
            : themeMode === 'light'
              ? 0.88
              : 0.82;

  return {
    sigilEmphasis,
    labelOpacity,
    useBrightLifespan: isPhone || isSelected || isHovered || inChain,
  };
}
