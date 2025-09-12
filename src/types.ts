export interface Settings {
  blockedSites: string[];
  delayTime: number;
  isEnabled: boolean;
}

export interface DelayInfo {
  targetUrl: string;
  delayEndTime: number;
}

export interface MessagePayload {
  type: string;
  [key: string]: any;
}
