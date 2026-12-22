import React, { useState } from 'react';

import { ContentCopyOutlined } from '@mui/icons-material';
import { Box, Button, Drawer, Snackbar, Stack, Typography } from '@mui/material';

import { useBridgeStore } from '../../bridge';
import { useMergeFieldsDrawerOpen } from '../../documents/editor/EditorContext';

export const MERGE_FIELDS_DRAWER_WIDTH = 240;

/** Last resort when the Clipboard API is blocked (older browsers, missing iframe permission). */
function legacyCopy(value: string): boolean {
  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return legacyCopy(value);
  }
}

export default function MergeFieldsDrawer() {
  const open = useMergeFieldsDrawerOpen();
  const mergeFields = useBridgeStore((s) => s.mergeFields);
  const [message, setMessage] = useState<string | null>(null);

  const onCopy = async (key: string) => {
    const token = `{{${key}}}`;
    const ok = await copyText(token);
    setMessage(
      ok ? `Copied ${token}. Paste it into a text, heading or button.` : `Could not copy. Type ${token} instead.`
    );
  };

  return (
    <Drawer variant="persistent" anchor="left" open={open} sx={{ width: open ? MERGE_FIELDS_DRAWER_WIDTH : 0 }}>
      <Stack spacing={2} py={2} px={2} width={MERGE_FIELDS_DRAWER_WIDTH}>
        <Typography variant="h6" component="h1">
          Merge fields
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Copy a field and paste it into any text, heading or button. Each person gets their own details when the mail
          is sent.
        </Typography>
        {mergeFields.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No merge fields available.
          </Typography>
        ) : (
          <Stack spacing={1}>
            {mergeFields.map((field) => (
              <Button
                key={field.key}
                variant="outlined"
                size="small"
                onClick={() => onCopy(field.key)}
                endIcon={<ContentCopyOutlined fontSize="small" />}
                sx={{ justifyContent: 'space-between', textTransform: 'none' }}
              >
                <Box component="span" sx={{ textAlign: 'left' }}>
                  <Box component="span" sx={{ display: 'block', fontWeight: 600 }}>
                    {field.label}
                  </Box>
                  <Box component="span" sx={{ display: 'block', fontFamily: 'monospace', fontSize: 12 }}>
                    {`{{${field.key}}}`}
                  </Box>
                </Box>
              </Button>
            ))}
          </Stack>
        )}
      </Stack>
      <Snackbar
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        open={message !== null}
        autoHideDuration={3000}
        onClose={() => setMessage(null)}
        message={message}
      />
    </Drawer>
  );
}
