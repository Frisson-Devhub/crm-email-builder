import React from 'react';

import { Box, Typography } from '@mui/material';

import { reportCrash } from '../bridge';

type Props = { children: React.ReactNode };
type State = { failed: boolean };

/** Keeps a broken block from leaving a blank frame: shows a message and tells PropCRM. */
export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    reportCrash(error.message || 'The editor stopped working.');
  }

  render() {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <Box sx={{ p: 4 }}>
        <Typography variant="h6">The editor stopped working.</Typography>
        <Typography color="text.secondary">Reload the page. Your last saved version is safe.</Typography>
      </Box>
    );
  }
}
