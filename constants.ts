import { Drive } from './types';

// Mock drives for simulation
export const MOCK_DRIVES: Drive[] = [
  {
    id: 'sim-1',
    name: 'SanDisk Ultra (Simulated)',
    label: 'E:',
    reportedCapacity: 64 * 1024 * 1024 * 1024, // 64GB
    actualCapacity: 64 * 1024 * 1024 * 1024, // Real 64GB
    isSimulated: true,
  },
  {
    id: 'sim-2',
    name: 'Generic USB (Fake 1TB)',
    label: 'F:',
    reportedCapacity: 1000 * 1024 * 1024 * 1024, // 1TB Reported
    actualCapacity: 32 * 1024 * 1024 * 1024, // Only 32GB Real (Loopback)
    isSimulated: true,
  },
  {
    id: 'sim-3',
    name: 'Old SD Card (Damaged)',
    label: 'G:',
    reportedCapacity: 16 * 1024 * 1024 * 1024, // 16GB
    actualCapacity: 14 * 1024 * 1024 * 1024, // Some bad sectors at end
    isSimulated: true,
  },
];

export const BLOCK_COUNT = 100; // Number of visual blocks in the grid
export const BLOCK_SIZE = (64 * 1024 * 1024); // 64MB visualization chunks for simulation scaling
