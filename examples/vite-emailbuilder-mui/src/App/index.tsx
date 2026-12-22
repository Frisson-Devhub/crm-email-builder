import React from 'react';

import { Alert, Box, CircularProgress, Stack, Typography, useTheme } from '@mui/material';

import { useBridgeStore } from '../bridge';
import { useInspectorDrawerOpen, useMergeFieldsDrawerOpen } from '../documents/editor/EditorContext';

import InspectorDrawer, { INSPECTOR_DRAWER_WIDTH } from './InspectorDrawer';
import MergeFieldsDrawer, { MERGE_FIELDS_DRAWER_WIDTH } from './MergeFieldsDrawer';
import TemplatePanel from './TemplatePanel';

function useDrawerTransition(cssProperty: 'margin-left' | 'margin-right', open: boolean) {
  const { transitions } = useTheme();
  return transitions.create(cssProperty, {
    easing: !open ? transitions.easing.sharp : transitions.easing.easeOut,
    duration: !open ? transitions.duration.leavingScreen : transitions.duration.enteringScreen,
  });
}

function CenteredMessage({ children }: { children: React.ReactNode }) {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={2} sx={{ height: '100vh', p: 4, textAlign: 'center' }}>
      {children}
    </Stack>
  );
}

export default function App() {
  const status = useBridgeStore((s) => s.status);
  const inspectorDrawerOpen = useInspectorDrawerOpen();
  const mergeFieldsDrawerOpen = useMergeFieldsDrawerOpen();

  const marginLeftTransition = useDrawerTransition('margin-left', mergeFieldsDrawerOpen);
  const marginRightTransition = useDrawerTransition('margin-right', inspectorDrawerOpen);

  if (status === 'misconfigured') {
    return (
      <CenteredMessage>
        <Typography variant="h6">This editor is not set up</Typography>
        <Typography color="text.secondary">
          No PropCRM address is allowed to open it. Set VITE_ALLOWED_PARENT_ORIGINS and rebuild.
        </Typography>
      </CenteredMessage>
    );
  }
  if (status === 'waiting') {
    return (
      <CenteredMessage>
        <CircularProgress size={28} />
        <Typography color="text.secondary">Connecting to PropCRM…</Typography>
      </CenteredMessage>
    );
  }

  return (
    <>
      <InspectorDrawer />
      <MergeFieldsDrawer />

      <Stack
        sx={{
          marginRight: inspectorDrawerOpen ? `${INSPECTOR_DRAWER_WIDTH}px` : 0,
          marginLeft: mergeFieldsDrawerOpen ? `${MERGE_FIELDS_DRAWER_WIDTH}px` : 0,
          transition: [marginLeftTransition, marginRightTransition].join(', '),
        }}
      >
        {status === 'standalone' ? (
          <Box sx={{ px: 2, pt: 1 }}>
            <Alert severity="info">
              Not connected to PropCRM. Open this editor from Template Management → Email to save your work.
            </Alert>
          </Box>
        ) : null}
        <TemplatePanel />
      </Stack>
    </>
  );
}
