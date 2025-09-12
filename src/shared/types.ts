export interface Settings {
  blockedSites: string[];
  delayTime: number;
  isEnabled: boolean;
}

export type MessagePayload = 
  | { type: 'GET_DELAY_INFO' }
  | { type: 'GET_SETTINGS' }
  | { type: 'CHECK_BLOCKED_PAGE' }
  | { 
      type: 'UPDATE_SETTINGS'; 
      settings: Partial<Settings>;
    }
  | { 
      type: 'SAVE_SETTINGS';
      settings: Settings;
    }
  | { 
      type: 'DELAY_COMPLETE';
      targetUrl: string;
    }
  | { [key: string]: unknown }; // Fallback for other message types

export interface DelayInfo {
  targetUrl: string;
  delayEndTime: number;
}
