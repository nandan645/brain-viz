import React, { useEffect, useState, useRef, memo } from 'react';
import {
  Paper,
  Typography,
  Box,
  Switch,
  FormControlLabel,
  IconButton,
  Tooltip as MuiTooltip,
  CircularProgress,
} from '@mui/material';
import { keyframes } from '@mui/system';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import {
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon
} from '@mui/icons-material';

// --- CONSTANTS ---
const colors = [
  '#00ff64', '#00b4ff', '#ff4081', '#ff9800', '#aa00ff', '#ffea00',
  '#00e5ff', '#7c4dff', '#c6ff00', '#ff1744', '#64dd17', '#ff4081'
];
const FREQUENCY_BANDS = [
  '0-100 Hz', '500-600 Hz', '2-6 kHz', '10-50 kHz',
  '100-200 kHz', '500-600 kHz', '0.8-1.2 MHz', '10-50 MHz',
  '100-200 MHz', '500-600 MHz', '0.8-1.2 GHz', '1.94-5.31 GHz'
];
const REFRESH_MS = 1000;
const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(0, 255, 100, 0.7); }
  70% { box-shadow: 0 0 0 10px rgba(0, 255, 100, 0); }
  100% { box-shadow: 0 0 0 0 rgba(0, 255, 100, 0); }
`;
const backgroundPan = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

// --- COMPONENT: SINGLE CHART FOR ONE BAND ---
const SinglePhaseChart = memo(({
  bandInfo,
  lineData,
  yAxisDomain,
  showGrid,
  showDots,
  zoomLevel,
  isVisible,
  onToggleVisibility
}) => {
  return (
    <Paper sx={{
      p: 1,
      backgroundColor: '#141435',
      border: `1px solid ${isVisible ? bandInfo.color : '#444'}`,
      transition: 'border-color 0.3s ease',
      height: '100%',
      opacity: isVisible ? 1 : 0.6,
    }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography sx={{ color: bandInfo.color, fontWeight: 'bold', fontSize: '1rem' }}>
          {bandInfo.name}
        </Typography>
        <MuiTooltip title={isVisible ? "Hide Chart" : "Show Chart"}>
          <IconButton onClick={onToggleVisibility} size="small" sx={{ color: bandInfo.color }}>
            {isVisible ? <VisibilityIcon /> : <VisibilityOffIcon />}
          </IconButton>
        </MuiTooltip>
      </Box>

      {isVisible && (
        <ResponsiveContainer width="100%" height={80}>
          <LineChart data={lineData} margin={{ top: 5, right: 30, left: 0, bottom: 0 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#555" opacity={0.3} />}
            <XAxis 
              dataKey="channel" 
              stroke="#ccc"
              tickFormatter={(val) => `Ch ${val}`}
              interval="preserveStartEnd"
              tick={{ fontSize: 10 }}
            />
            <YAxis 
              type="number" 
              domain={yAxisDomain} 
              stroke="#ccc" 
              tickFormatter={v => v.toFixed(2)} 
              tick={{ fontSize: 10, fill: '#ccc' }} 
            />
            <Tooltip
              formatter={(value) => [`${value.toFixed(5)} rad`, bandInfo.name]}
              labelFormatter={(label) => `Channel: ${label}`}
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid #555', borderRadius: '8px', color: '#fff' }}
              cursor={{ stroke: bandInfo.color, strokeWidth: 1 }}
            />
            <ReferenceLine y={0} stroke="#666" strokeDasharray="2 2" />
            <Line
              key={bandInfo.key}
              name={bandInfo.name}
              type="monotone"
              dataKey="value"
              stroke={bandInfo.color}
              strokeWidth={2 * zoomLevel}
              dot={showDots ? { fill: bandInfo.color, r: 3 } : false}
              activeDot={{ r: 5, stroke: bandInfo.color, strokeWidth: 2, fill: '#fff' }}
              connectNulls={true}
              animationDuration={300}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Paper>
  );
});

// --- MAIN COMPONENT: 2-COLUMN GRID CONTAINER ---
const PhaseChartGrid = () => {
  const [data, setData] = useState([]);
  const [lines, setLines] = useState([]);
  const [visibility, setVisibility] = useState({});
  const [showGrid, setShowGrid] = useState(true);
  const [showDots, setShowDots] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [yAxisDomain, setYAxisDomain] = useState(['auto', 'auto']);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    let isActive = true;

    const fetchData = async () => {
      if (isActive) setIsLoading(true);
      try {
        const res = await fetch('/api/phaseData'); 
        if (!res.ok) {
          console.error('Failed to load phase data, status:', res.status);
          return;
        }
        const devices = await res.json();
        if (!isActive || !devices) return;

        let lineDefs = lines;
        if (lines.length === 0) {
            lineDefs = Array.from({ length: 12 }, (_, idx) => ({
                key: `Device${idx}`,
                color: colors[idx],
                name: FREQUENCY_BANDS[idx] || `Band ${idx}`,
            }));
            setLines(lineDefs);

            const initialVisibility = lineDefs.reduce((acc, line) => {
                acc[line.key] = true;
                return acc;
            }, {});
            setVisibility(initialVisibility);
        }

        const maxChannels = Math.max(...devices.map(d => d?.channels?.length || 0));
        let minPhase = Infinity;
        let maxPhase = -Infinity;

        const rows = Array.from({ length: maxChannels }, (_, i) => {
          const row = { channel: i };
          for (let devIdx = 0; devIdx < 12; devIdx++) {
            const device = devices[devIdx];
            const phaseValue = device?.channels?.[i]?.meanPhase;
            if (phaseValue !== undefined && phaseValue !== null) {
              row[`Device${devIdx}`] = phaseValue;
              if (phaseValue < minPhase) minPhase = phaseValue;
              if (phaseValue > maxPhase) maxPhase = phaseValue;
            } else {
              row[`Device${devIdx}`] = null;
            }
          }
          return row;
        });

        if (JSON.stringify(dataRef.current) !== JSON.stringify(rows)) {
          setData(rows);
          setLastUpdated(new Date());
          if (isFinite(minPhase) && isFinite(maxPhase)) {
            const padding = (maxPhase - minPhase) * 0.1 || 0.1;
            setYAxisDomain([minPhase - padding, maxPhase + padding]);
          }
        }

      } catch (err) {
        console.error('Error loading phase data:', err);
      } finally {
        if (isActive) {
          setIsLoading(false);
          setTimeout(fetchData, REFRESH_MS);
        }
      }
    };
    
    fetchData();

    return () => {
      isActive = false;
    };
  }, []);

  const handleToggleVisibility = (key) => {
    setVisibility(prev => ({ ...prev, [key]: !prev[key] }));
  };
  
  const exportData = () => {
    const visibleLines = lines.filter(l => visibility[l.key]);
    if (visibleLines.length === 0) {
      console.warn("No visible charts to export.");
      return;
    }
    const csvContent = "data:text/csv;charset=utf-8,"
      + "Channel," + visibleLines.map(l => l.name).join(",") + "\n"
      + data.map(row => 
          row.channel + "," +
          visibleLines.map(l => row[l.key] ?? 'null').join(",")
        ).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "phase_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev * 1.2, 3));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev / 1.2, 0.5));
  const handleReset = () => {
    setZoomLevel(1);
    const allVisible = lines.reduce((acc, line) => ({...acc, [line.key]: true }), {});
    setVisibility(allVisible);
  };

  const visibleCount = Object.values(visibility).filter(Boolean).length;

  return (
    <Paper sx={{ 
      p: { xs: 1, sm: 2, md: 3 },
      backgroundColor: '#10102a', 
      minHeight: '90vh',
      background: 'linear-gradient(90deg, #10102a, #141435, #10102a)',
      backgroundSize: '200% 200%',
      animation: `${backgroundPan} 15s ease infinite`,
    }}>
      {/* --- HEADER AND GLOBAL CONTROLS --- */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={2}>
        <Typography variant="h5" sx={{ color: '#00b4ff', fontWeight: 'bold' }}>
          Phase Analysis
        </Typography>
        
        <Box display="flex" gap={1} alignItems="center" sx={{ backgroundColor: '#16213e50', p: 1, borderRadius: 2, flexWrap: 'wrap' }}>
          <FormControlLabel control={<Switch checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />} label="Grid" sx={{ color: '#ccc' }} />
          <FormControlLabel control={<Switch checked={showDots} onChange={(e) => setShowDots(e.target.checked)} />} label="Dots" sx={{ color: '#ccc' }} />
          <MuiTooltip title="Zoom In"><IconButton onClick={handleZoomIn} sx={{ color: '#ccc' }}><ZoomInIcon /></IconButton></MuiTooltip>
          <MuiTooltip title="Zoom Out"><IconButton onClick={handleZoomOut} sx={{ color: '#ccc' }}><ZoomOutIcon /></IconButton></MuiTooltip>
          <MuiTooltip title="Reset View"><IconButton onClick={handleReset} sx={{ color: '#ccc' }}><RefreshIcon /></IconButton></MuiTooltip>
          <MuiTooltip title="Export All Data"><IconButton onClick={exportData} sx={{ color: '#ccc' }}><DownloadIcon /></IconButton></MuiTooltip>
        </Box>
      </Box>

      {/* --- CHART CONTAINER --- */}
      {isLoading && data.length === 0 ? (
        <Box display="flex" justifyContent="center" alignItems="center" height="60vh">
          <CircularProgress sx={{ color: '#00b4ff' }} />
          <Typography sx={{ ml: 2, color: '#ccc' }}>Initializing Data Stream...</Typography>
        </Box>
      ) : (
        // REPLACED <Grid> with a <Box> using CSS Grid for a more robust layout
        <Box
          sx={{
            display: 'grid',
            gap: 1,
            // Responsive grid columns: 1 on small screens, 2 on medium and up
            gridTemplateColumns: {
              xs: '1fr',
              md: '1fr 1fr',
            },
          }}
        >
          {lines.map((band) => {
            const chartSpecificData = data.map(row => ({
                channel: row.channel,
                value: row[band.key]
            }));

            return (
              // Each chart is a direct child of the CSS Grid container
              <SinglePhaseChart
                key={band.key}
                bandInfo={band}
                lineData={chartSpecificData}
                yAxisDomain={yAxisDomain}
                showGrid={showGrid}
                showDots={showDots}
                zoomLevel={zoomLevel}
                isVisible={visibility[band.key]}
                onToggleVisibility={() => handleToggleVisibility(band.key)}
              />
            );
          })}
        </Box>
      )}

      {/* --- FOOTER / STATUS BAR --- */}
      <Box mt={3} p={1} sx={{ backgroundColor: '#16213e', borderRadius: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
            <Box display="flex" alignItems="center" gap={1}>
                <Box component="span" sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: isLoading ? '#ff9800' : '#00ff64', animation: !isLoading ? `${pulse} 2s infinite` : 'none' }} />
                <Typography variant="caption" sx={{ color: '#ccc' }}>{isLoading ? 'Fetching...' : 'Live'}</Typography>
            </Box>
            <Typography variant="caption" sx={{ color: '#888' }}>
                Zoom: {(zoomLevel * 100).toFixed(0)}% | Visible: {visibleCount}/{lines.length} | Points: {data.length}
            </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: '#888' }}>
            {lastUpdated ? `Updated: ${lastUpdated.toLocaleTimeString()}` : 'Initializing...'}
        </Typography>
      </Box>
    </Paper>
  );
};

export default PhaseChartGrid;