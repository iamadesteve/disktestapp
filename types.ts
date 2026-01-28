export enum TestMode {
  VERIFY_SIZE = 'VERIFY_SIZE',
  WRITE_ONLY = 'WRITE_ONLY',
  WRITE_AND_VERIFY = 'WRITE_AND_VERIFY',
}

export enum DriveHealth {
  UNKNOWN = 'UNKNOWN',
  GENUINE = 'GENUINE',
  FAKE = 'FAKE',
  DAMAGED = 'DAMAGED',
}

export interface Drive {
  id: string;
  name: string;
  label: string;
  reportedCapacity: number; // in bytes
  actualCapacity: number; // in bytes (simulated reality)
  isSimulated: boolean;
}

export interface Block {
  id: number;
  offset: number;
  state: 'idle' | 'writing' | 'reading' | 'verified' | 'corrupted' | 'overwritten';
}

export interface TestResult {
  mode: TestMode;
  driveName: string;
  reportedSize: number;
  verifiedSize: number;
  writeSpeedAvg: number;
  readSpeedAvg: number;
  errorCount: number;
  verdict: DriveHealth;
  logs: string[];
  aiAnalysis?: string;
}

export interface SimulationState {
  isRunning: boolean;
  progress: number;
  currentSpeed: number; // MB/s
  bytesProcessed: number;
  elapsedTime: number;
  currentOperation: 'Idle' | 'Writing' | 'Reading' | 'Verifying' | 'Analyzing';
  blocks: Block[];
}