import { create } from 'zustand';

import { renderToStaticMarkup } from '@usewaypoint/email-builder';

import { TEditorConfiguration } from '../documents/editor/core';
import {
  getDocument,
  resetDocument,
  setMergeFieldsDrawerOpen,
  subscribeDocument,
} from '../documents/editor/EditorContext';
import { buildStarterDocument } from '../getConfiguration';

import {
  isEnvelope,
  MESSAGE_SOURCE,
  PROTOCOL_VERSION,
  TBranding,
  TErrorCode,
  TMergeField,
  TOutgoingMessage,
} from './protocol';
import { parseAllowedOrigins, sanitizeBranding, sanitizeMergeFields, validateDocument } from './validate';

/**
 * standalone:    opened directly, not inside a frame (local development). Edits work, nothing is sent.
 * misconfigured: VITE_ALLOWED_PARENT_ORIGINS is empty, so no parent can ever be trusted.
 * waiting:       inside a frame, waiting for a trusted parent to send `init`.
 * connected:     a trusted parent sent `init`; its origin is now the only one this editor talks to.
 */
export type TBridgeStatus = 'standalone' | 'misconfigured' | 'waiting' | 'connected';

type TBridgeState = {
  status: TBridgeStatus;
  branding: TBranding | null;
  mergeFields: TMergeField[];
};

export const useBridgeStore = create<TBridgeState>(() => ({ status: 'waiting', branding: null, mergeFields: [] }));

const READY_RETRY_MS = 500;
const READY_MAX_TRIES = 20;
const MAX_REQUEST_ID = 100;

let allowedOrigins: string[] = [];
let parentOrigin: string | null = null;
let baseline: TEditorConfiguration | null = null;
let lastDirty = false;
let started = false;

function send(message: TOutgoingMessage, targetOrigins: string[]) {
  const envelope = { source: MESSAGE_SOURCE, v: PROTOCOL_VERSION, ...message };
  for (const origin of targetOrigins) {
    // targetOrigin is always an exact origin, never '*': the browser drops the message unless the
    // parent page is on that origin.
    window.parent.postMessage(envelope, origin);
  }
}

function post(message: TOutgoingMessage) {
  if (parentOrigin) {
    send(message, [parentOrigin]);
  }
}

function postError(code: TErrorCode, message: string, requestId?: string) {
  post({ type: 'error', requestId, payload: { code, message } });
}

/** Before a parent is trusted, `ready` goes only to allowed origins (the browser's own ancestor origin when it reports one). */
function readyTargets(): string[] {
  const ancestor = window.location.ancestorOrigins?.[0];
  if (ancestor) {
    return allowedOrigins.includes(ancestor) ? [ancestor] : [];
  }
  return allowedOrigins;
}

function updateDirty(force = false) {
  const dirty = baseline !== null && getDocument() !== baseline;
  if (force || dirty !== lastDirty) {
    lastDirty = dirty;
    post({ type: 'dirty', payload: { dirty } });
  }
}

function handleInit(payload: unknown) {
  const p = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
  if (!p) {
    return postError('INVALID_MESSAGE', 'init needs a payload.');
  }

  const branding = sanitizeBranding(p.branding);
  const mergeFields = sanitizeMergeFields(p.mergeFields);

  let document: TEditorConfiguration;
  if (p.document !== undefined && p.document !== null) {
    const result = validateDocument(p.document);
    if (!result.ok) {
      return postError('INVALID_DOCUMENT', result.message);
    }
    document = result.document;
  } else if (p.starter === 'empty' || p.starter === 'default') {
    document = buildStarterDocument(p.starter, branding);
  } else {
    return postError('INVALID_MESSAGE', 'init needs a document or a starter (empty or default).');
  }

  useBridgeStore.setState({ status: 'connected', branding, mergeFields });
  resetDocument(document);
  setMergeFieldsDrawerOpen(mergeFields.length > 0);
  baseline = getDocument();
  updateDirty(true);
  post({ type: 'loaded' });
}

function handleSaveRequest(requestId: unknown) {
  if (typeof requestId !== 'string' || !requestId || requestId.length > MAX_REQUEST_ID) {
    return postError('INVALID_MESSAGE', 'save:request needs a requestId.');
  }
  if (useBridgeStore.getState().status !== 'connected') {
    return postError('INVALID_MESSAGE', 'Nothing is loaded yet.', requestId);
  }
  const document = getDocument();
  let html: string;
  try {
    html = renderToStaticMarkup(document, { rootBlockId: 'root' });
  } catch (err) {
    return postError('RENDER_FAILED', err instanceof Error ? err.message : 'Could not render the email.', requestId);
  }
  post({ type: 'save:result', requestId, payload: { document, html } });
}

function onMessage(event: MessageEvent) {
  // Only the window that framed us, only from an allowed origin, and after the first message only
  // from that same origin.
  if (event.source !== window.parent || window.parent === window) {
    return;
  }
  if (!allowedOrigins.includes(event.origin)) {
    return;
  }
  if (parentOrigin && event.origin !== parentOrigin) {
    return;
  }
  if (!isEnvelope(event.data)) {
    return;
  }

  parentOrigin = event.origin;
  const { type, requestId, payload } = event.data;
  switch (type) {
    case 'init':
      handleInit(payload);
      return;
    case 'save:request':
      handleSaveRequest(requestId);
      return;
    case 'saved':
      baseline = getDocument();
      updateDirty(true);
      return;
    default:
      postError('INVALID_MESSAGE', `Unknown message type: ${type.slice(0, 40)}`);
  }
}

/** Reports a crash of the editor UI to the parent (from the error boundary). */
export function reportCrash(message: string) {
  postError('CRASHED', message.slice(0, 500));
}

export function startBridge() {
  if (started) {
    return;
  }
  started = true;

  if (window.parent === window) {
    useBridgeStore.setState({ status: 'standalone' });
    return;
  }
  allowedOrigins = parseAllowedOrigins(import.meta.env.VITE_ALLOWED_PARENT_ORIGINS);
  if (allowedOrigins.length === 0) {
    useBridgeStore.setState({ status: 'misconfigured' });
    return;
  }

  window.addEventListener('message', onMessage);
  subscribeDocument(() => updateDirty());

  // The parent may attach its listener a moment after the frame loads: repeat `ready` until `init` arrives.
  let tries = 0;
  const sayReady = () => {
    if (parentOrigin || tries >= READY_MAX_TRIES) {
      return;
    }
    tries += 1;
    send({ type: 'ready' }, readyTargets());
    window.setTimeout(sayReady, READY_RETRY_MS);
  };
  sayReady();
}
