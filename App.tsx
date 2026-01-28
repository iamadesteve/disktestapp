import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  HardDrive, 
  Cpu, 
  FileCheck, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  RotateCw,
  Download
} from 'lucide-react';
import { MOCK_DRIVES, BLOCK_COUNT } from './constants';
import { Drive, TestMode, SimulationState, Block, DriveHealth, TestResult } from './types';
import { TestControls } from './components/TestControls';
import { Visualizer } from './components/Visualizer';
import { SpeedChart } from './components/SpeedChart';
import { analyzeDriveResult } from './services/geminiService';

const App: React.FC = () => {
  // --- State ---
  const [selectedDrive, setSelectedDrive] = useState<Drive>(MOCK_DRIVES[0]);
  const [selectedMode, setSelectedMode] = useState<TestMode>(TestMode.VERIFY_SIZE);
  
  const [simState, setSimState] = useState<SimulationState>({
    isRunning: false,
    progress: 0,
    currentSpeed: 0,
    bytesProcessed: 0,
    elapsedTime: 0,
    currentOperation: 'Idle',
    blocks: Array.from({ length: BLOCK_COUNT }, (_, i) => ({ id: i, offset: i, state: 'idle' })),
  });

  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [speedHistory, setSpeedHistory] = useState<{time: number, speed: number}[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Refs for simulation loop
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const processedRef = useRef<number>(0);

  // --- Helpers ---
  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [`[${time}] ${msg}`, ...prev].slice(0, 50));
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // --- Simulation Logic ---
  const startSimulation = useCallback(() => {
    setSimState(prev => ({
      ...prev,
      isRunning: true,
      progress: 0,
      bytesProcessed: 0,
      elapsedTime: 0,
      currentOperation: selectedMode === TestMode.VERIFY_SIZE ? 'Verifying' : 'Writing',
      blocks: prev.blocks.map(b => ({ ...b, state: 'idle' }))
    }));
    setTestResult(null);
    setLogs([]);
    setSpeedHistory([]);
    addLog(`Starting ${selectedMode} on ${selectedDrive.name} (${selectedDrive.label})`);
    
    startTimeRef.current = Date.now();
    processedRef.current = 0;
    
    // Determine simulation parameters based on drive authenticity
    const isFake = selectedDrive.actualCapacity < selectedDrive.reportedCapacity;
    const realCapBlocks = Math.floor((selectedDrive.actualCapacity / selectedDrive.reportedCapacity) * BLOCK_COUNT);
    const speedBase = isFake ? 15 : 85; // MB/s
    
    // Calculate total bytes to process (denominator for progress bar)
    // If Verify Size Only, we only scan a subset (simulated as 5% here)
    const totalToProcess = selectedMode === TestMode.VERIFY_SIZE 
      ? selectedDrive.reportedCapacity * 0.05 
      : selectedDrive.reportedCapacity;

    timerRef.current = window.setInterval(() => {
      const now = Date.now();
      const elapsed = (now - startTimeRef.current) / 1000;
      
      // Calculate speed fluctuation
      const speed = Math.max(0, speedBase + (Math.random() * 20 - 10));
      
      // Increment processed data
      const bytesPerTick = speed * 1024 * 1024 * 0.1; // 100ms ticks
      processedRef.current += bytesPerTick;
      
      // Progress is percentage of totalToProcess (0-100)
      const progress = Math.min(100, (processedRef.current / totalToProcess) * 100);
      
      // Update blocks visualization
      const currentBlockIndex = Math.floor((progress / 100) * BLOCK_COUNT);
      
      setSimState(prev => {
        const newBlocks = [...prev.blocks];
        
        // Simulation Logic per mode
        if (selectedMode === TestMode.VERIFY_SIZE) {
          // Fast scan logic (jumping around randomly)
          if (progress < 100) {
            // Randomly pick blocks to "verify" to simulate sparse sampling
            const randomBlock = Math.floor(Math.random() * BLOCK_COUNT);
             if (isFake && randomBlock > realCapBlocks) {
                newBlocks[randomBlock].state = 'overwritten'; // Detect wrap/fake
             } else {
                newBlocks[randomBlock].state = 'verified';
             }
          }
        } else {
          // Sequential Logic
          for (let i = 0; i < BLOCK_COUNT; i++) {
             if (i < currentBlockIndex) {
               // Logic for "Simulating" Fake Drive behavior
               if (isFake && i >= realCapBlocks) {
                 // We are in the fake zone
                 if (selectedMode === TestMode.WRITE_ONLY) {
                    newBlocks[i].state = 'writing'; // Looks ok during write
                 } else {
                    // Write & Verify
                    newBlocks[i].state = 'corrupted'; // Fails verification
                    // Also wrap around and corrupt beginning (loopback effect)
                    const wrappedIndex = i % realCapBlocks;
                    if (newBlocks[wrappedIndex]) newBlocks[wrappedIndex].state = 'overwritten';
                 }
               } else {
                 newBlocks[i].state = 'verified';
               }
             } else if (i === currentBlockIndex) {
               newBlocks[i].state = selectedMode === TestMode.WRITE_AND_VERIFY ? 'reading' : 'writing';
             }
          }
        }

        return {
          ...prev,
          progress,
          currentSpeed: speed,
          bytesProcessed: processedRef.current,
          elapsedTime: elapsed,
          blocks: newBlocks
        };
      });

      setSpeedHistory(prev => [...prev, { time: elapsed, speed }].slice(-50));

      // Finish Condition
      if (processedRef.current >= totalToProcess) {
        stopSimulation(true);
      }

    }, 100);
  }, [selectedDrive, selectedMode]);

  const stopSimulation = (completed: boolean = false) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setSimState(prev => ({ ...prev, isRunning: false, currentOperation: 'Idle', currentSpeed: 0 }));
    
    if (completed) {
      finishTest();
    } else {
      addLog("Test aborted by user.");
    }
  };

  const finishTest = async () => {
    const isFake = selectedDrive.actualCapacity < selectedDrive.reportedCapacity;
    const verdict = isFake ? DriveHealth.FAKE : DriveHealth.GENUINE;
    
    // If fake, verified size is actual. If genuine, it's reported.
    const verifiedSize = isFake ? selectedDrive.actualCapacity : selectedDrive.reportedCapacity;
    
    const result: TestResult = {
      mode: selectedMode,
      driveName: selectedDrive.name,
      reportedSize: selectedDrive.reportedCapacity,
      verifiedSize: verifiedSize,
      writeSpeedAvg: 45.2, // Mock average
      readSpeedAvg: 88.5,
      errorCount: isFake ? 4096 : 0,
      verdict: verdict,
      logs: [],
    };

    setTestResult(result);
    addLog(`Test Complete. Verdict: ${verdict}`);
    
    // Auto-trigger AI analysis
    setIsAnalyzing(true);
    const analysis = await analyzeDriveResult(result);
    setTestResult(prev => prev ? ({ ...prev, aiAnalysis: analysis }) : null);
    setIsAnalyzing(false);
  };

  // --- Render ---
  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-200">
      
      {/* Header */}
      <header className="flex h-16 items-center justify-between border-b border-slate-800 bg-slate-900 px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-blue-600 text-white">
            <HardDrive size={20} />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">FlashVerify <span className="text-blue-500 text-sm font-normal">Simulator</span></span>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1"><Cpu size={14} /> System: Windows 11 (Simulated)</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        <div className="grid h-full grid-cols-1 md:grid-cols-12">
          
          {/* Left Panel: Controls */}
          <div className="md:col-span-4 lg:col-span-3 border-r border-slate-800 bg-slate-925 p-6 flex flex-col gap-6 overflow-y-auto">
            
            {/* Drive Selection */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase text-slate-500">Target Device</label>
              <div className="relative">
                <select 
                  className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 pr-8 text-sm font-medium text-white focus:border-blue-500 focus:outline-none"
                  value={selectedDrive.id}
                  onChange={(e) => setSelectedDrive(MOCK_DRIVES.find(d => d.id === e.target.value) || MOCK_DRIVES[0])}
                  disabled={simState.isRunning}
                >
                  {MOCK_DRIVES.map(drive => (
                    <option key={drive.id} value={drive.id}>
                      {drive.label} {drive.name} ({formatBytes(drive.reportedCapacity)})
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute right-3 top-3.5 text-slate-400">
                  <HardDrive size={16} />
                </div>
              </div>
            </div>

            {/* Mode & Start */}
            <TestControls 
              selectedMode={selectedMode}
              onModeSelect={setSelectedMode}
              isRunning={simState.isRunning}
              onStart={startSimulation}
              onStop={() => stopSimulation(false)}
            />

            {/* Live Stats */}
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
               <h3 className="text-xs font-semibold uppercase text-slate-500 mb-3">Live Statistics</h3>
               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-slate-500 text-xs">Write Speed</div>
                    <div className="text-xl font-mono text-blue-400">{simState.currentSpeed.toFixed(1)} <span className="text-xs">MB/s</span></div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-xs">Processed</div>
                    <div className="text-xl font-mono text-white">{formatBytes(simState.bytesProcessed)}</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-xs">Elapsed</div>
                    <div className="text-xl font-mono text-white">{simState.elapsedTime.toFixed(1)}s</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-xs">Status</div>
                    <div className="text-sm font-medium text-emerald-400 animate-pulse">{simState.isRunning ? simState.currentOperation : 'Ready'}</div>
                  </div>
               </div>
            </div>
            
            {/* Log Panel */}
            <div className="flex-1 min-h-[150px] bg-slate-950 rounded-lg border border-slate-800 p-3 font-mono text-xs overflow-hidden flex flex-col">
              <div className="text-slate-500 mb-2">Event Log</div>
              <div className="flex-1 overflow-y-auto space-y-1 text-slate-300">
                {logs.map((log, idx) => (
                  <div key={idx} className="border-b border-slate-900 pb-1">{log}</div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel: Visualization & Results */}
          <div className="md:col-span-8 lg:col-span-9 bg-slate-950 p-6 flex flex-col gap-6 overflow-y-auto">
            
            {/* Top Row: Speed Chart & Progress */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                 <SpeedChart data={speedHistory} />
              </div>
              <div className="bg-slate-900 rounded-lg p-4 border border-slate-800 flex flex-col justify-center items-center relative overflow-hidden">
                <div className="absolute inset-0 bg-blue-500/5" style={{height: `${simState.progress}%`, bottom: 0, top: 'auto', transition: 'height 0.2s'}}></div>
                <div className="relative z-10 text-center">
                  <div className="text-sm text-slate-400 uppercase">Total Progress</div>
                  <div className="text-5xl font-bold text-white mt-2">{simState.progress.toFixed(1)}%</div>
                  <div className="text-slate-500 text-sm mt-1">{simState.currentOperation} sectors...</div>
                </div>
              </div>
            </div>

            {/* Visualization Grid */}
            <div className="flex-1 min-h-[300px]">
              <Visualizer blocks={simState.blocks} />
            </div>

            {/* Results Overlay (Conditional) */}
            {testResult && (
              <div className="bg-slate-900 rounded-lg border border-slate-800 p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                      Test Complete: 
                      <span className={`${testResult.verdict === DriveHealth.GENUINE ? 'text-emerald-400' : 'text-rose-500'}`}>
                        {testResult.verdict}
                      </span>
                    </h2>
                    <p className="text-slate-400 mt-1">Verified against {formatBytes(testResult.reportedSize)} reported capacity.</p>
                  </div>
                  <button className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-md transition-colors text-sm">
                    <Download size={16} /> Export Report
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                   <div className="bg-slate-950 p-4 rounded-md border border-slate-800">
                      <div className="text-xs text-slate-500 uppercase">Actual Capacity</div>
                      <div className={`text-2xl font-bold ${testResult.verdict === DriveHealth.FAKE ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {formatBytes(testResult.verifiedSize)}
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
                        <div 
                          className={`h-full ${testResult.verdict === DriveHealth.FAKE ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                          style={{ width: `${(testResult.verifiedSize / testResult.reportedSize) * 100}%`}}
                        ></div>
                      </div>
                   </div>

                   <div className="bg-slate-950 p-4 rounded-md border border-slate-800 col-span-2">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-xs text-slate-500 uppercase flex items-center gap-2">
                           <RotateCw size={12} /> AI Analysis (Gemini)
                        </div>
                        {isAnalyzing && <span className="text-xs text-blue-400 animate-pulse">Generating analysis...</span>}
                      </div>
                      <div className="text-sm text-slate-300 leading-relaxed">
                        {testResult.aiAnalysis || "Waiting for AI analysis..."}
                      </div>
                   </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;