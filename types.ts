
export interface Script {
  title: string;
  scenes: Scene[];
  moral: string;
}

export interface Scene {
  id: number;
  description: string;
  visualPrompt: string;
  dialogue?: string;
}

export interface GenerationStatus {
  status: 'idle' | 'scripting' | 'key-check' | 'generating' | 'polling' | 'completed' | 'error';
  message?: string;
  progress?: number;
}
