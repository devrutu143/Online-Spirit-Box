
export enum SessionStatus {
  IDLE = 'IDLE',
  INTENTION = 'INTENTION',
  ACTIVE = 'ACTIVE',
  ENDED = 'ENDED'
}

export interface LogEntry {
  id: string;
  timestamp: number;
  type: 'word' | 'question' | 'system';
  content: string;
  frequency?: number;
}

export interface SpiritBoxState {
  status: SessionStatus;
  frequency: number;
  intention: string;
  logs: LogEntry[];
  startTime?: number;
}
