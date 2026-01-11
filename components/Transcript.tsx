
import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface TranscriptProps {
  logs: LogEntry[];
}

const Transcript: React.FC<TranscriptProps> = ({ logs }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-2 custom-scrollbar">
      {logs.length === 0 && (
        <div className="text-green-900 italic text-center py-10">... NO DATA LOGGED ...</div>
      )}
      {logs.map((log) => (
        <div 
          key={log.id} 
          className={`flex flex-col border-l-2 pl-3 ${
            log.type === 'word' ? 'border-green-500' : 
            log.type === 'question' ? 'border-red-500' : 'border-gray-700'
          }`}
        >
          <div className="flex justify-between text-[10px] opacity-50">
            <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
            {log.frequency && <span>{log.frequency.toFixed(1)} MHz</span>}
          </div>
          <div className={`text-base ${
            log.type === 'word' ? 'glow-green text-green-400 font-bold uppercase' : 
            log.type === 'question' ? 'text-red-400 italic' : 'text-gray-500'
          }`}>
            {log.type === 'question' ? `? "${log.content}"` : log.content}
          </div>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
};

export default Transcript;
