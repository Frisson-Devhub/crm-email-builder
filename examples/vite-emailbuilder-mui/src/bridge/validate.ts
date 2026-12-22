import { EditorConfigurationSchema, TEditorConfiguration } from '../documents/editor/core';

import { TBranding, TMergeField } from './protocol';

/**
 * Parent pages allowed to drive this editor, from VITE_ALLOWED_PARENT_ORIGINS (comma separated, set at
 * build time). Each entry is reduced to a bare origin; wildcards and anything that is not http(s) are dropped.
 */
export function parseAllowedOrigins(raw: string | undefined): string[] {
  const out = new Set<string>();
  for (const part of String(raw ?? '').split(',')) {
    const value = part.trim();
    if (!value || value.includes('*')) {
      continue;
    }
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        out.add(url.origin);
      }
    } catch {
      // not a URL: ignore
    }
  }
  return [...out];
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const MERGE_KEY = /^[a-z][a-z0-9_]{0,39}$/;

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const v = value.trim();
  return v ? v.slice(0, max) : null;
}

function httpUrl(value: unknown): string | null {
  const v = text(value, 2000);
  if (!v) {
    return null;
  }
  try {
    const url = new URL(v);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export function sanitizeBranding(raw: unknown): TBranding {
  const b = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const color = text(b.brandColor, 7);
  return {
    companyName: text(b.companyName, 120) ?? 'Our team',
    logoUrl: httpUrl(b.logoUrl),
    brandColor: color && HEX_COLOR.test(color) ? color : null,
    address: text(b.address, 300),
    agentName: text(b.agentName, 120),
    agentPhone: text(b.agentPhone, 40),
    agentEmail: text(b.agentEmail, 200),
  };
}

export function sanitizeMergeFields(raw: unknown): TMergeField[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const out: TMergeField[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const key = text((item as Record<string, unknown>).key, 40);
    const label = text((item as Record<string, unknown>).label, 60);
    if (key && label && MERGE_KEY.test(key)) {
      out.push({ key, label });
    }
  }
  return out;
}

const MAX_BLOCKS = 500;

/**
 * Checks a document before it is loaded: block shapes (the editor's own zod schema, which has no Html
 * block), a root EmailLayout, and that every child id points at a block that exists (the editor throws
 * on a missing block).
 */
export function validateDocument(
  raw: unknown
): { ok: true; document: TEditorConfiguration } | { ok: false; message: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, message: 'Document must be an object.' };
  }
  if (Object.keys(raw).length > MAX_BLOCKS) {
    return { ok: false, message: `Document has more than ${MAX_BLOCKS} blocks.` };
  }

  const parsed = EditorConfigurationSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path?.length ? ` at ${issue.path.join('.')}` : '';
    return { ok: false, message: `Document has an unsupported block or value${where}.` };
  }
  const document = parsed.data as TEditorConfiguration;
  const root = document.root;
  if (!root || root.type !== 'EmailLayout') {
    return { ok: false, message: 'Document has no EmailLayout root.' };
  }

  for (const [id, block] of Object.entries(document)) {
    for (const childId of childIdsOf(block)) {
      if (!document[childId]) {
        return { ok: false, message: `Block ${id} points at a missing block ${childId}.` };
      }
    }
  }
  return { ok: true, document };
}

function childIdsOf(block: TEditorConfiguration[string]): string[] {
  switch (block.type) {
    case 'EmailLayout':
      return block.data.childrenIds ?? [];
    case 'Container':
      return block.data.props?.childrenIds ?? [];
    case 'ColumnsContainer':
      return (block.data.props?.columns ?? []).flatMap((c) => c.childrenIds ?? []);
    default:
      return [];
  }
}
