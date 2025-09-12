import type { Settings, MessagePayload } from './shared/types';

// Default blocked sites
const DEFAULT_BLOCKED_SITES = [
  'tiktok.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'facebook.com',
  'youtube.com',
];

// Default settings
const DEFAULT_SETTINGS: Settings = {
  blockedSites: DEFAULT_BLOCKED_SITES,
  delayTime: 30, // seconds
  isEnabled: true,
};

// Initialize storage with default settings
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['settings'], (result) => {
    if (!result.settings) {
      chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
    }
  });
});

// Track the last blocked URL to prevent multiple triggers
let lastBlockedUrl: string | null = null;
let lastBlockTime: number = 0;
const BLOCK_COOLDOWN = 10000; // 10 seconds cooldown

// Listen for navigation events
chrome.webNavigation.onBeforeNavigate.addListener(
  (details: chrome.webNavigation.WebNavigationParentedCallbackDetails) => {
    if (details.frameType !== 'outermost_frame') return;

    chrome.storage.sync.get(['settings'], (result: { settings?: Settings }) => {
      if (!result.settings) {
        result.settings = DEFAULT_SETTINGS;
      }
      const settings = result.settings || DEFAULT_SETTINGS;
      
      if (!settings.isEnabled) return;

      const currentUrl = details.url;
      const now = Date.now();
      
      // Skip if we just blocked this URL recently
      if (lastBlockedUrl === currentUrl && (now - lastBlockTime) < BLOCK_COOLDOWN) {
        return;
      }
      
      // Check if the current URL is our delay page
      if (currentUrl.startsWith(chrome.runtime.getURL(''))) {
        return;
      }
      
      // Check if the current URL matches any blocked site or its subdomains
      const isBlocked = settings.blockedSites.some((site: string) => {
        try {
          const domain = new URL(currentUrl).hostname;
          const wwwSite = site.startsWith('www.') ? site : `www.${site}`;
          return domain.includes(site) || domain.includes(wwwSite);
        } catch (e) {
          console.error('Error parsing URL:', currentUrl, e);
          return false;
        }
      });

      if (isBlocked) {
        lastBlockedUrl = currentUrl;
        lastBlockTime = now;
        
        // Store the target URL and delay end time
        const targetUrl = currentUrl;
        const delayEndTime = now + settings.delayTime * 1000;
        
        // First, set the storage values
        chrome.storage.local.set({
          targetUrl,
          delayEndTime,
        }, () => {
          // Then redirect to the delay page
          chrome.tabs.update(details.tabId, {
            url: chrome.runtime.getURL('delay.html')
          });
        });
      }
    });
  },
  { url: [{ hostContains: '' }] }
);

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((request: MessagePayload, _sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) => {
  if (request.type === 'GET_DELAY_INFO') {
    chrome.storage.local.get(['targetUrl', 'delayEndTime'], (data: { targetUrl?: string; delayEndTime?: number }) => {
      sendResponse({
        targetUrl: data.targetUrl || '',
        timeRemaining: Math.max(0, (data.delayEndTime || 0) - Date.now()),
      });
    });
    return true; // Required for async response
  } else if (request.type === 'GET_SETTINGS') {
    chrome.storage.sync.get(['settings'], (result: { settings?: Settings }) => {
      sendResponse(result.settings || DEFAULT_SETTINGS);
    });
    return true;
  } else if (request.type === 'SAVE_SETTINGS') {
    chrome.storage.sync.set({ settings: request.settings }, () => {
      sendResponse({ success: true });
    });
    return true;
  } else if (request.type === 'UPDATE_SETTINGS') {
    if (request.settings) {
      const settings = request.settings as Settings;
      updateExtensionIcon(settings.isEnabled);
      sendResponse({ success: true });
    }
    return true;
  }
  return false; // Return false if we don't handle the message
});

// Handle extension icon click to show popup
chrome.action.onClicked.addListener(() => {
  chrome.storage.sync.get(['settings'], (result) => {
    const settings = result.settings || DEFAULT_SETTINGS;
    // Toggle enabled state when clicking the extension icon
    const newSettings = { ...settings, isEnabled: !settings.isEnabled };
    chrome.storage.sync.set({ settings: newSettings });
    
    // Update the extension icon to reflect the current state
    updateExtensionIcon(newSettings.isEnabled);
  });
});

// Update extension icon based on enabled/disabled state
function updateExtensionIcon(isEnabled: boolean) {
  const iconPath = isEnabled 
    ? 'icons/icon48.png' 
    : 'icons/icon48-disabled.png';
  
  chrome.action.setIcon({
    path: {
      '16': 'icons/icon16.png',
      '32': 'icons/icon32.png',
      '48': iconPath,
      '128': 'icons/icon128.png'
    }
  });
}

// Initialize extension icon state
chrome.storage.sync.get(['settings'], (result) => {
  const settings = result.settings || DEFAULT_SETTINGS;
  updateExtensionIcon(settings.isEnabled);
});
