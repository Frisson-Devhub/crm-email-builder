import React from 'react';

import { FirstPageOutlined, MenuOutlined } from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';

import { toggleMergeFieldsDrawerOpen, useMergeFieldsDrawerOpen } from '../../documents/editor/EditorContext';

function useIcon() {
  const mergeFieldsDrawerOpen = useMergeFieldsDrawerOpen();
  if (mergeFieldsDrawerOpen) {
    return <FirstPageOutlined fontSize="small" />;
  }
  return <MenuOutlined fontSize="small" />;
}

export default function ToggleMergeFieldsButton() {
  const icon = useIcon();
  return (
    <Tooltip title="Merge fields">
      <IconButton onClick={toggleMergeFieldsDrawerOpen}>{icon}</IconButton>
    </Tooltip>
  );
}
