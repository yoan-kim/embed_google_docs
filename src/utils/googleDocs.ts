import { DocViewMode } from '../types';

/**
 * Extracts a clean Google Docs Document ID from either:
 * - A full Google Docs URL: https://docs.google.com/document/d/1BxiMVs.../edit?usp=sharing
 * - A Google Drive open link: https://drive.google.com/open?id=1BxiMVs...
 * - A direct Document ID string
 */
export function extractGoogleDocId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Pattern 1: /document/d/{ID} or /file/d/{ID}
  const docPathMatch = trimmed.match(/\/(?:document|file)\/d\/([a-zA-Z0-9-_]{15,})/);
  if (docPathMatch && docPathMatch[1]) {
    return docPathMatch[1];
  }

  // Pattern 2: ?id={ID} or &id={ID}
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9-_]{15,})/);
  if (idParamMatch && idParamMatch[1]) {
    return idParamMatch[1];
  }

  // Pattern 3: Raw Document ID (alphanumeric, dashes, underscores, typically 25-60 chars)
  if (/^[a-zA-Z0-9-_]{15,80}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

/**
 * Builds the iframe embed URL for a Google Doc based on view mode and toolbar preference.
 */
export function buildGoogleDocEmbedUrl(
  googleDocId: string,
  mode: DocViewMode,
  minimalToolbar: boolean
): string {
  const cleanId = encodeURIComponent(googleDocId.trim());
  if (mode === 'preview') {
    return `https://docs.google.com/document/d/${cleanId}/preview`;
  }
  // mode === 'edit'
  const params = new URLSearchParams();
  params.set('usp', 'sharing');
  if (minimalToolbar) {
    params.set('rm', 'minimal');
  }
  return `https://docs.google.com/document/d/${cleanId}/edit?${params.toString()}`;
}

/**
 * Builds the direct canonical Google Docs URL to open in a new browser tab.
 */
export function buildGoogleDocOriginalUrl(googleDocId: string): string {
  const cleanId = encodeURIComponent(googleDocId.trim());
  return `https://docs.google.com/document/d/${cleanId}/edit`;
}

/**
 * Builds an export download URL for a Google Doc (PDF, DOCX, TXT, MD).
 */
export function buildGoogleDocExportUrl(
  googleDocId: string,
  format: 'pdf' | 'docx' | 'txt' | 'md'
): string {
  const cleanId = encodeURIComponent(googleDocId.trim());
  return `https://docs.google.com/document/d/${cleanId}/export?format=${format}`;
}

/**
 * Formats an ISO timestamp into a clean human-readable date string with tabular numbers.
 */
export function formatShortDate(isoString?: string): string {
  if (!isoString) return '-';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '-';
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
  } catch {
    return '-';
  }
}
