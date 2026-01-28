import React from 'react';
import { TestMode } from '../types';
import { Activity, Zap, ShieldCheck, Play, XCircle } from 'lucide-react';

interface TestControlsProps {
  selectedMode: TestMode;
  onModeSelect: (mode: TestMode) => void;
  isRunning: boolean;
  onStart: () => void;
  onStop: () => void;
}

export const TestControls: React.FC<TestControlsProps> = ({
  selectedMode,
  onModeSelect,
  isRunning,
  onStart,
  onStop,
}) => {
  return (
    <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 space-y-6">
      <div>
        <h3 className="text-sm font-medium text-slate-400 mb-4 uppercase tracking-wider">Verification Mode</h3>
        <div className="grid gap-3">
          <button
            onClick={() => onModeSelect(TestMode.VERIFY_SIZE)}
            disabled={isRunning}
            className={`flex items-center p-3 rounded-md border text-left transition-all ${
              selectedMode === TestMode.VERIFY_SIZE
                ? 'bg-blue-500/10 border-blue-500 text-blue-400'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750 hover:border-slate-600'
            } disabled:opacity-50`}
          >
            <div className={`p-2 rounded-full mr-4 ${selectedMode === TestMode.VERIFY_SIZE ? 'bg-blue-500 text-white' : 'bg-slate-700'}`}>
               <Zap size={18} />
            </div>
            <div>
              <div className="font-semibold">Fast Scan (Verify Size)</div>
              <div className="text-xs opacity-75">Sampled checks for fake capacity. Non-destructive. ~2 mins.</div>
            </div>
          </button>

          <button
            onClick={() => onModeSelect(TestMode.WRITE_ONLY)}
            disabled={isRunning}
            className={`flex items-center p-3 rounded-md border text-left transition-all ${
              selectedMode === TestMode.WRITE_ONLY
                ? 'bg-purple-500/10 border-purple-500 text-purple-400'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750 hover:border-slate-600'
            } disabled:opacity-50`}
          >
             <div className={`p-2 rounded-full mr-4 ${selectedMode === TestMode.WRITE_ONLY ? 'bg-purple-500 text-white' : 'bg-slate-700'}`}>
               <Activity size={18} />
            </div>
            <div>
              <div className="font-semibold">Stress Test (Write Only)</div>
              <div className="text-xs opacity-75">Measures peak write performance. Destructive. Configurable limit.</div>
            </div>
          </button>

          <button
            onClick={() => onModeSelect(TestMode.WRITE_AND_VERIFY)}
            disabled={isRunning}
            className={`flex items-center p-3 rounded-md border text-left transition-all ${
              selectedMode === TestMode.WRITE_AND_VERIFY
                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750 hover:border-slate-600'
            } disabled:opacity-50`}
          >
             <div className={`p-2 rounded-full mr-4 ${selectedMode === TestMode.WRITE_AND_VERIFY ? 'bg-emerald-500 text-white' : 'bg-slate-700'}`}>
               <ShieldCheck size={18} />
            </div>
            <div>
              <div className="font-semibold">Full Validation (Gold Standard)</div>
              <div className="text-xs opacity-75">Writes patterns & verifies integrity. Detects all fake types. Slow.</div>
            </div>
          </button>
        </div>
      </div>

      <div className="pt-2">
        {!isRunning ? (
          <button
            onClick={onStart}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-lg shadow-lg shadow-emerald-900/50 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <Play size={24} fill="currentColor" />
            START TEST
          </button>
        ) : (
          <button
            onClick={onStop}
            className="w-full py-4 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold text-lg shadow-lg shadow-rose-900/50 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <XCircle size={24} />
            CANCEL TEST
          </button>
        )}
        <p className="text-xs text-center text-slate-500 mt-3">
          {selectedMode !== TestMode.VERIFY_SIZE ? "⚠️ Warning: Data on the drive may be overwritten." : "Safe mode selected."}
        </p>
      </div>
    </div>
  );
};