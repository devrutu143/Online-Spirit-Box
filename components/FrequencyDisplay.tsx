
import React from 'react';

interface FrequencyDisplayProps {
  frequency: number;
}

const FrequencyDisplay: React.FC<FrequencyDisplayProps> = ({ frequency }) => {
  return (
    <div className="flex flex-col items-center justify-center p-6 border-b-2 border-green-900 bg-black/40">
      <div className="text-xs tracking-widest text-green-800 mb-1 uppercase">Radio Frequency Sweep</div>
      <div className="text-6xl md:text-8xl font-bold glow-green font-mono">
        {frequency.toFixed(1)}
        <span className="text-2xl ml-2">MHz</span>
      </div>
      <div className="w-full mt-4 h-8 bg-green-900/20 relative overflow-hidden border border-green-900">
        <div 
          className="absolute h-full w-1 bg-green-500 shadow-[0_0_10px_green]"
          style={{ left: `${((frequency - 88) / (108 - 88)) * 100}%` }}
        ></div>
        {/* Scale markers */}
        {[88, 93, 98, 103, 108].map(fm => (
          <div 
            key={fm}
            className="absolute top-full text-[10px] text-green-800"
            style={{ left: `${((fm - 88) / (108 - 88)) * 100}%`, transform: 'translateX(-50%)' }}
          >
            {fm}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FrequencyDisplay;
