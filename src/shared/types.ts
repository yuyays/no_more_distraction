export interface Settings {
  blockedSites: string[];
  delayTime: number;
  isEnabled: boolean;
}

export type MessagePayload = {
  type: 'GET_DELAY_INFO' | 'CHECK_BLOCKED_PAGE' | string;
  [key: string]: unknown;
};

export interface DelayInfo {
  targetUrl: string;
  delayEndTime: number;
}
