import React from 'react';
import { Block } from '../types';

interface VisualizerProps {
  blocks: Block[];
}

export const Visualizer: React.FC<VisualizerProps> = ({ blocks }) => {
  const getBlockColor = (state: Block['state']) => {
    switch (state) {
      case 'idle': return 'bg-slate-800 border-slate-700';
      case 'writing': return 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)] border-blue-400';
      case 'reading': return 'bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)] border-purple-400';
      case 'verified': return 'bg-emerald-500 border-emerald-400';
      case 'corrupted': return 'bg-rose-500 border-rose-400';
      case 'overwritten': return 'bg-orange-500 border-orange-400'; // Fake drive wrapping indicator
      default: return 'bg-slate-800';
    }
  };

  return (
    <div className="w-full h-full bg-slate-900 rounded-lg p-4 border border-slate-800 flex flex-col">
      <h3 className="text-sm font-medium text-slate-400 mb-2 uppercase tracking-wider">Sector Map Visualization</h3>
      <div className="flex-1 grid grid-cols-10 sm:grid-cols-12 md:grid-cols-20 gap-1 content-start overflow-y-auto pr-1">
        {blocks.map((block) => (
          <div
            key={block.id}
            className={`aspect-square w-full rounded-sm border ${getBlockColor(block.state)} transition-colors duration-200`}
            title={`Block ${block.id}: ${block.state}`}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-slate-800 border border-slate-700 rounded-sm"></div> Pending</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500 rounded-sm"></div> Write</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-sm"></div> Verified</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-rose-500 rounded-sm"></div> Corrupted</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-orange-500 rounded-sm"></div> Ghost/Overwritten</div>
      </div>
    </div>
  );
};