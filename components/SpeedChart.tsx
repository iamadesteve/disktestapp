import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface SpeedData {
  time: number;
  speed: number;
}

interface SpeedChartProps {
  data: SpeedData[];
}

export const SpeedChart: React.FC<SpeedChartProps> = ({ data }) => {
  return (
    <div className="w-full h-48 bg-slate-900 rounded-lg p-4 border border-slate-800">
       <h3 className="text-sm font-medium text-slate-400 mb-2 uppercase tracking-wider">I/O Performance (MB/s)</h3>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorSpeed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="time" hide />
          <YAxis stroke="#64748b" tick={{fontSize: 12}} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
            itemStyle={{ color: '#3b82f6' }}
            formatter={(value: number) => [`${value.toFixed(1)} MB/s`, 'Speed']}
            labelFormatter={() => ''}
          />
          <Area type="monotone" dataKey="speed" stroke="#3b82f6" fillOpacity={1} fill="url(#colorSpeed)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};