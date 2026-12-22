/**
 * Messages between PropCRM (the parent page) and this editor (inside an iframe).
 *
 * Every message is a plain object `{ source, v, type, requestId?, payload? }`. Anything else is ignored.
 * PropCRM keeps a copy of these types in CRM/src/lib/emailEditorBridge.ts. Change both together and
 * bump PROTOCOL_VERSION when a change is not backwards compatible.
 */

import { TEditorConfiguration } from '../documents/editor/core';

export const MESSAGE_SOURCE = 'propcrm-email-editor';
export const PROTOCOL_VERSION = 1;

export type TStarter = 'empty' | 'default';

export type TBranding = {
  companyName: string;
  logoUrl: string | null;
  brandColor: string | null;
  address: string | null;
  agentName: string | null;
  agentPhone: string | null;
  agentEmail: string | null;
};

export type TMergeField = { key: string; label: string };

export type TInitPayload = {
  /** Start a new email from a starting point, or open a saved document. Exactly one of the two. */
  starter?: TStarter;
  document?: unknown;
  branding?: unknown;
  mergeFields?: unknown;
};

export type TErrorCode = 'INVALID_DOCUMENT' | 'INVALID_MESSAGE' | 'RENDER_FAILED' | 'CRASHED';

/** Editor → PropCRM */
export type TOutgoingMessage =
  | { type: 'ready' }
  | { type: 'loaded' }
  | { type: 'dirty'; payload: { dirty: boolean } }
  | { type: 'save:result'; requestId: string; payload: { document: TEditorConfiguration; html: string } }
  | { type: 'error'; requestId?: string; payload: { code: TErrorCode; message: string } };

/** PropCRM → editor */
export type TIncomingMessage =
  | { type: 'init'; payload: TInitPayload }
  | { type: 'save:request'; requestId: string }
  | { type: 'saved' };

export type TEnvelope = {
  source: typeof MESSAGE_SOURCE;
  v: number;
  type: string;
  requestId?: string;
  payload?: unknown;
};

export function isEnvelope(data: unknown): data is TEnvelope {
  if (!data || typeof data !== 'object') {
    return false;
  }
  const d = data as Record<string, unknown>;
  return d.source === MESSAGE_SOURCE && d.v === PROTOCOL_VERSION && typeof d.type === 'string';
}
