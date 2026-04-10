// pages/api/phase-data.js - Phase data processor
import fs from 'fs';
import path from 'path';

let lastSuccessfulData = null;
let lastReadTime = null;

export default async function handler(req, res) {
  const filePath = path.join(process.cwd(), 'public', 'data', 'phase_data.txt');

  try {
    const fileContent = await fs.promises.readFile(filePath, 'utf8');
    if (!fileContent.trim()) {
      // If file is empty, return cached data or an empty array
      if (lastSuccessfulData) {
        return res.status(200).json(lastSuccessfulData);
      }
      return res.status(200).json([]);
    }

    const phaseData = parsePhaseData(fileContent);
    lastSuccessfulData = phaseData;
    lastReadTime = new Date();
    
    return res.status(200).json(phaseData);

  } catch (error) {
    console.error(`Error processing phase data file: ${error.message}`);
    // If file read fails, return the last known good data
    if (lastSuccessfulData) {
      return res.status(200).json(lastSuccessfulData);
    }
    // If there's no cached data, return an error
    return res.status(500).json({ error: 'Failed to read or parse phase data file.' });
  }
}

function parsePhaseData(fileContent) {
  const devices = [];
  let currentDevice = null;

  const lines = fileContent.trim().split('\n');

  for (const line of lines) {
    if (line.startsWith('#') || !line.trim()) {
      continue;
    }

    const parts = line.trim().split(',');

    if (parts[0] === 'DEVICE') {
      if (currentDevice) {
        devices.push(currentDevice);
      }
      currentDevice = {
        id: parseInt(parts[1], 10),
        serialNumber: parts[2] || 'Unknown',
        model: parts[3] || 'Unknown',
        captureCount: parseInt(parts[4], 10) || 0,
        channels: [],
        isActive: true,
      };
    } else if (parts[0] === 'PHASE' && currentDevice) {
      const channelId = parseInt(parts[1], 10);
      const meanPhase = parseFloat(parts[3]);
      const phaseVariance = parseFloat(parts[4]);

      if (!isNaN(channelId) && !isNaN(meanPhase) && !isNaN(phaseVariance)) {
        currentDevice.channels.push({
          channel: channelId,
          name: parts[2] || `Channel ${channelId}`,
          meanPhase: meanPhase,
          phaseVariance: phaseVariance,
        });
      }
    }
  }

  if (currentDevice) {
    devices.push(currentDevice);
  }

  return devices;
}
