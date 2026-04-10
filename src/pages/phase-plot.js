'use client';
import React from 'react';
import Head from 'next/head';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import { darkTheme } from '../styles/styledComponents';

// CHANGE THIS: Import the correct component name
import VerticalPhaseChart from '../components/PhaseChart'; // Or your correct file path

const PhasePlotPage = () => (
  <>
    <Head>
      <title>Real-Time Phase Analysis</title>
      <meta name="description" content="Visualisation of channel phase updates" />
      <style jsx global>{`
        body,
        html,
        #__next {
          max-width: 100% !important;
          overflow-x: hidden !important;
        }
        .MuiContainer-root {
          max-width: none !important;
          padding-left: 0 !important;
          padding-right: 0 !important;
        }
      `}</style>
    </Head>
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
        {/* CHANGE THIS: Render the correct component */}
        <VerticalPhaseChart />
      </Box>
    </ThemeProvider>
  </>
);

export default PhasePlotPage;