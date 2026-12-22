import { create } from 'zustand';

import { buildEmptyDocument } from '../../getConfiguration';

import { TEditorConfiguration } from './core';

type TValue = {
  document: TEditorConfiguration;

  selectedBlockId: string | null;
  selectedSidebarTab: 'block-configuration' | 'styles';
  selectedMainTab: 'editor' | 'preview';
  selectedScreenSize: 'desktop' | 'mobile';

  inspectorDrawerOpen: boolean;
  mergeFieldsDrawerOpen: boolean;
};

const editorStateStore = create<TValue>(() => ({
  document: buildEmptyDocument(),
  selectedBlockId: null,
  selectedSidebarTab: 'styles',
  selectedMainTab: 'editor',
  selectedScreenSize: 'desktop',

  inspectorDrawerOpen: true,
  mergeFieldsDrawerOpen: false,
}));

export function useDocument() {
  return editorStateStore((s) => s.document);
}

/** Current document outside React (used by the PropCRM bridge). */
export function getDocument() {
  return editorStateStore.getState().document;
}

/** Calls listener whenever the document object changes. Returns the unsubscribe function. */
export function subscribeDocument(listener: (document: TEditorConfiguration) => void) {
  return editorStateStore.subscribe((state, prev) => {
    if (state.document !== prev.document) {
      listener(state.document);
    }
  });
}

export function setMergeFieldsDrawerOpen(mergeFieldsDrawerOpen: boolean) {
  return editorStateStore.setState({ mergeFieldsDrawerOpen });
}

export function useSelectedBlockId() {
  return editorStateStore((s) => s.selectedBlockId);
}

export function useSelectedScreenSize() {
  return editorStateStore((s) => s.selectedScreenSize);
}

export function useSelectedMainTab() {
  return editorStateStore((s) => s.selectedMainTab);
}

export function setSelectedMainTab(selectedMainTab: TValue['selectedMainTab']) {
  return editorStateStore.setState({ selectedMainTab });
}

export function useSelectedSidebarTab() {
  return editorStateStore((s) => s.selectedSidebarTab);
}

export function useInspectorDrawerOpen() {
  return editorStateStore((s) => s.inspectorDrawerOpen);
}

export function useMergeFieldsDrawerOpen() {
  return editorStateStore((s) => s.mergeFieldsDrawerOpen);
}

export function setSelectedBlockId(selectedBlockId: TValue['selectedBlockId']) {
  const selectedSidebarTab = selectedBlockId === null ? 'styles' : 'block-configuration';
  const options: Partial<TValue> = {};
  if (selectedBlockId !== null) {
    options.inspectorDrawerOpen = true;
  }
  return editorStateStore.setState({
    selectedBlockId,
    selectedSidebarTab,
    ...options,
  });
}

export function setSidebarTab(selectedSidebarTab: TValue['selectedSidebarTab']) {
  return editorStateStore.setState({ selectedSidebarTab });
}

export function resetDocument(document: TValue['document']) {
  return editorStateStore.setState({
    document,
    selectedSidebarTab: 'styles',
    selectedBlockId: null,
  });
}

export function setDocument(document: TValue['document']) {
  const originalDocument = editorStateStore.getState().document;
  return editorStateStore.setState({
    document: {
      ...originalDocument,
      ...document,
    },
  });
}

export function toggleInspectorDrawerOpen() {
  const inspectorDrawerOpen = !editorStateStore.getState().inspectorDrawerOpen;
  return editorStateStore.setState({ inspectorDrawerOpen });
}

export function toggleMergeFieldsDrawerOpen() {
  const mergeFieldsDrawerOpen = !editorStateStore.getState().mergeFieldsDrawerOpen;
  return editorStateStore.setState({ mergeFieldsDrawerOpen });
}

export function setSelectedScreenSize(selectedScreenSize: TValue['selectedScreenSize']) {
  return editorStateStore.setState({ selectedScreenSize });
}
