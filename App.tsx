
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SessionStatus, LogEntry } from './types';
import { 
  FREQUENCY_MIN, 
  FREQUENCY_MAX, 
  SCAN_STEP, 
  SCAN_INTERVAL_MS, 
  WORD_PROBABILITY, 
  BASE_WORDS,
  SESSION_DURATION_MIN,
  DISCLAIMER_TEXT
} from './constants';
import FrequencyDisplay from './components/FrequencyDisplay';
import Transcript from './components/Transcript';
import { audioService } from './services/audioService';
import { fetchSpiritFragments } from './services/geminiService';

const App: React.FC = () => {
  const [status, setStatus] = useState<SessionStatus>(SessionStatus.IDLE);
  const [frequency, setFrequency] = useState<number>(FREQUENCY_MIN);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [intention, setIntention] = useState<string>('');
  const [question, setQuestion] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(SESSION_DURATION_MIN * 60);
  
  const wordBank = useRef<string[]>([...BASE_WORDS]);
  // Use ReturnType<typeof setInterval> instead of NodeJS.Timeout to fix namespace errors in browser environment
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Use ReturnType<typeof setInterval> instead of NodeJS.Timeout to fix namespace errors in browser environment
  const scanRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Use ReturnType<typeof setInterval> instead of NodeJS.Timeout to fix namespace errors in browser environment
  const wordFetchRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initialize audio on first interaction
  const initAudio = async () => {
    await audioService.init();
    audioService.startNoise();
  };

  const startSession = async () => {
    await initAudio();
    setStatus(SessionStatus.ACTIVE);
    addLog('system', `Session initiated. Intention: ${intention || 'None set'}`);
    
    // Timer
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          endSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Fetch initial fresh words from Gemini
    updateWordBank();
    wordFetchRef.current = setInterval(updateWordBank, 30000); // Refresh words every 30s
  };

  const endSession = () => {
    setStatus(SessionStatus.ENDED);
    audioService.stopNoise();
    if (timerRef.current) clearInterval(timerRef.current);
    if (scanRef.current) clearInterval(scanRef.current);
    if (wordFetchRef.current) clearInterval(wordFetchRef.current);
    addLog('system', 'Session terminated.');
  };

  const updateWordBank = async () => {
    const freshWords = await fetchSpiritFragments();
    if (freshWords.length > 0) {
      wordBank.current = [...BASE_WORDS, ...freshWords];
    }
  };

  const addLog = (type: LogEntry['type'], content: string) => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      type,
      content,
      frequency: type === 'word' ? frequency : undefined
    };
    setLogs(prev => [...prev, newLog]);
  };

  // Continuous Scan Effect
  useEffect(() => {
    if (status === SessionStatus.ACTIVE) {
      scanRef.current = setInterval(() => {
        setFrequency(prev => {
          let next = prev + SCAN_STEP;
          if (next > FREQUENCY_MAX) next = FREQUENCY_MIN;
          return next;
        });

        // Random Word Check
        if (Math.random() < (WORD_PROBABILITY / (1000 / SCAN_INTERVAL_MS))) {
          const randomWord = wordBank.current[Math.floor(Math.random() * wordBank.current.length)];
          addLog('word', randomWord);
          audioService.playFragment();
        }
      }, SCAN_INTERVAL_MS);
    }
    return () => {
      if (scanRef.current) clearInterval(scanRef.current);
    };
  }, [status, frequency]);

  const handleIntentionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (intention.trim()) {
      startSession();
    }
  };

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim()) {
      addLog('question', question);
      setQuestion('');
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative h-screen w-screen flex flex-col bg-[#050505] overflow-hidden select-none">
      <div className="crt-scanline absolute inset-0 pointer-events-none"></div>

      {/* Header */}
      <header className="flex justify-between items-center px-4 py-2 border-b border-green-900 bg-black z-10">
        <h1 className="text-xl font-bold glow-green tracking-tighter">EVP-X SPIRIT BOX <span className="text-xs bg-green-900 px-1 ml-1 rounded">PRO v1.2</span></h1>
        {status === SessionStatus.ACTIVE && (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-600 rounded-full animate-blink"></div>
              <span className="text-red-600 text-xs">REC</span>
            </div>
            <div className="text-xl font-mono text-green-500">{formatTime(timeLeft)}</div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Controls/Input */}
        <div className="w-full md:w-1/3 border-r border-green-900 flex flex-col bg-black/80 z-10">
          
          {status === SessionStatus.IDLE && (
            <div className="p-8 space-y-6 flex flex-col justify-center h-full">
              <div className="space-y-4">
                <h2 className="text-2xl glow-green border-b border-green-900 pb-2">PRE-SESSION WARNING</h2>
                <p className="text-green-700 text-sm leading-relaxed">
                  {DISCLAIMER_TEXT}
                </p>
                <p className="text-green-600 italic text-xs">
                  "Approach the unknown with respect, not fear."
                </p>
              </div>
              <button 
                onClick={() => setStatus(SessionStatus.INTENTION)}
                className="w-full py-4 border-2 border-green-500 text-green-500 hover:bg-green-500/10 transition-colors uppercase tracking-widest font-bold"
              >
                Enter Investigation Mode
              </button>
            </div>
          )}

          {status === SessionStatus.INTENTION && (
            <div className="p-8 space-y-6 flex flex-col justify-center h-full">
              <h2 className="text-2xl glow-green">SET INTENTION</h2>
              <form onSubmit={handleIntentionSubmit} className="space-y-4">
                <textarea
                  className="w-full h-32 bg-black border border-green-900 p-4 text-green-500 focus:border-green-500 outline-none resize-none font-mono"
                  placeholder="State your intention for this session (e.g., 'I wish to communicate with someone from 1920')..."
                  value={intention}
                  onChange={(e) => setIntention(e.target.value)}
                  required
                />
                <button 
                  type="submit"
                  className="w-full py-4 border-2 border-green-500 text-green-500 hover:bg-green-500/10 transition-colors uppercase tracking-widest font-bold"
                >
                  Start Scanning
                </button>
              </form>
            </div>
          )}

          {status === SessionStatus.ACTIVE && (
            <div className="flex-1 flex flex-col p-4 space-y-4">
              <div className="flex-1 overflow-y-auto space-y-2 text-xs text-green-800 font-mono">
                <div className="border-b border-green-900 mb-2 pb-1 text-green-600">SYSTEM PARAMETERS</div>
                <div>SIGNAL: -72dBm</div>
                <div>SCAN SPEED: 100ms/step</div>
                <div>TEMP: 19.4°C</div>
                <div>EMF: 0.2mG</div>
                <div>BATTERY: 98%</div>
                <div className="mt-4 border-b border-green-900 pb-1 text-green-600 uppercase">Intention Logged</div>
                <div className="text-green-500 italic">"{intention}"</div>
              </div>

              <div className="space-y-4">
                <form onSubmit={handleQuestionSubmit} className="space-y-2">
                  <label className="text-[10px] uppercase text-red-800 tracking-widest">Context Question Log</label>
                  <input
                    className="w-full bg-black border border-red-900/50 p-2 text-red-500 focus:border-red-500 outline-none text-sm font-mono"
                    placeholder="Log a question..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                  />
                  <div className="text-[10px] text-red-900 leading-tight">Questions provide context for your interpretation but do not trigger specific replies.</div>
                </form>

                <button 
                  onClick={endSession}
                  className="w-full py-2 border border-red-600 text-red-600 hover:bg-red-600/10 transition-colors uppercase tracking-widest font-bold text-sm"
                >
                  Terminate Session
                </button>
              </div>
            </div>
          )}

          {status === SessionStatus.ENDED && (
            <div className="p-8 space-y-6 flex flex-col justify-center h-full">
              <h2 className="text-2xl glow-red">SESSION CLOSED</h2>
              <p className="text-gray-500 text-sm">
                The scanning session has concluded. No more fragments will be processed. You can review the transcript to interpret potential patterns.
              </p>
              <button 
                onClick={() => {
                  setStatus(SessionStatus.INTENTION);
                  setLogs([]);
                  setFrequency(FREQUENCY_MIN);
                  setTimeLeft(SESSION_DURATION_MIN * 60);
                }}
                className="w-full py-4 border-2 border-green-500 text-green-500 hover:bg-green-500/10 transition-colors uppercase tracking-widest font-bold"
              >
                New Session
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Display & Transcript */}
        <div className="flex-1 flex flex-col bg-black/40 z-10">
          <FrequencyDisplay frequency={frequency} />
          
          <div className="flex-1 flex flex-col overflow-hidden relative">
            <div className="absolute inset-0 bg-green-500/5 pointer-events-none"></div>
            <div className="p-2 border-b border-green-900 bg-black/60 flex justify-between items-center">
              <span className="text-[10px] tracking-widest text-green-800 font-bold uppercase">Investigation Log</span>
              <span className="text-[10px] tracking-widest text-green-800 uppercase animate-pulse">Live Link Active</span>
            </div>
            <Transcript logs={logs} />
          </div>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="p-1 px-4 border-t border-green-900 bg-black text-[9px] text-green-900 flex justify-between items-center z-20">
        <div>HARDWARE: VIRTUAL-EVP-EMULATOR</div>
        <div>SCANNING BAND: FM 88-108MHz</div>
        <div className="flex gap-2">
          <span>LAT: 40.7128 N</span>
          <span>LNG: 74.0060 W</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
