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

// Simple state tracking
interface TabState {
  url: string;
}

const state = {
  blockedTabs: new Map<number, TabState>(),
  recentlyAllowed: new Map<string, number>(),
  settings: null as Settings | null,
};

const ALLOW_EXPIRATION = 10000; // 10 seconds

// Export state for use in other modules
export const getState = () => state;

// Helper to normalize URLs for comparison
function normalizeUrl(url: string | undefined | null): string {
  if (!url) return '';
  
  try {
    // Ensure the URL has a protocol
    const urlWithProtocol = url.startsWith('http') ? url : `https://${url}`;
    const urlObj = new URL(urlWithProtocol);
    
    // Remove query parameters and hash
    return `${urlObj.protocol}//${urlObj.hostname}${urlObj.pathname}`.toLowerCase();
  } catch (e) {
    console.error('Error normalizing URL:', e);
    // Return a normalized version of the input string as a fallback
    return String(url).toLowerCase().trim();
  }
}

console.log('Background script initialized');

// Helper function to check if URL is blocked
function isUrlBlocked(url: string, blockedSites: string[]): boolean {
  try {
    const domain = new URL(url).hostname;
    return blockedSites.some(site => {
      // Normalize the site (remove http://, https://, www., etc.)
      const normalizedSite = site
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '');
      
      // Check if domain matches or is a subdomain of the blocked site
      return domain === normalizedSite || 
             domain.endsWith('.' + normalizedSite) ||
             domain === 'www.' + normalizedSite;
    });
  } catch (e) {
    console.error('Error parsing URL:', url, e);
    return false;
  }
}

// Track if we're currently processing a navigation
const processingNavigations = new Set<number>();

// Handle navigation events
chrome.webNavigation.onBeforeNavigate.addListener(
  (details: chrome.webNavigation.WebNavigationParentedCallbackDetails) => {
    if (details.frameType !== 'outermost_frame') return;
    if (processingNavigations.has(details.tabId)) return;
    
    processingNavigations.add(details.tabId);
    
    chrome.storage.sync.get(['settings'], (result: { settings?: Settings }) => {
      try {
        if (!result.settings) {
          result.settings = DEFAULT_SETTINGS;
        }
        const settings = result.settings || DEFAULT_SETTINGS;
        
        if (!settings.isEnabled) {
          processingNavigations.delete(details.tabId);
          return;
        }

        const currentUrl = details.url;
        const now = Date.now();
        
        // Skip if this is our extension's pages
        if (currentUrl.startsWith(chrome.runtime.getURL(''))) {
          processingNavigations.delete(details.tabId);
          return;
        }
        
        // Check if this URL should be blocked
        const blockedSites = settings.blockedSites || [];
        if (isUrlBlocked(currentUrl, blockedSites)) {
          // Skip if we're already showing the delay page for this tab
          if (state.blockedTabs.has(details.tabId)) {
            console.log('Already showing delay page for this tab');
            processingNavigations.delete(details.tabId);
            return;
          }
          
          // Check if this URL was recently allowed
          const normalizedUrl = normalizeUrl(currentUrl);
          const lastAllowedTime = state.recentlyAllowed.get(normalizedUrl) || 0;
          if (now - lastAllowedTime < ALLOW_EXPIRATION) {
            console.log('URL was recently allowed:', normalizedUrl);
            processingNavigations.delete(details.tabId);
            return;
          }
          
          // Store tab info
          state.blockedTabs.set(details.tabId, {
            url: currentUrl
          });
          
          // Store the target URL and delay end time
          const delayEndTime = now + ((settings.delayTime || 30) * 1000);
          chrome.storage.local.set({ 
            targetUrl: currentUrl,
            delayEndTime: delayEndTime
          }, () => {
            // Add a small delay to prevent race conditions
            setTimeout(() => {
              // Redirect to delay page with a timestamp to prevent caching
              const delayPageUrl = chrome.runtime.getURL('delay.html') + '?t=' + Date.now();
              chrome.tabs.update(details.tabId, { url: delayPageUrl }, () => {
                processingNavigations.delete(details.tabId);
              });
            }, 100);
          });
        } else {
          processingNavigations.delete(details.tabId);
        }
      } catch (error) {
        console.error('Error in navigation handler:', error);
        processingNavigations.delete(details.tabId);
      }
    });
  },
  { url: [{ hostContains: '' }] }
);

// Clean up when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
  state.blockedTabs.delete(tabId);
  processingNavigations.delete(tabId);
  console.log('Tab closed, cleaned up state for tab:', tabId);
});

// Clean up old entries from recentlyAllowed
setInterval(() => {
  const now = Date.now();
  // Clean up old blocked tabs
  for (const tabId of state.blockedTabs.keys()) {
    // If the tab is no longer open, clean it up
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError || !tab) {
        state.blockedTabs.delete(tabId);
      }
    });
  }
  
  // Clean up old allowed URLs
  for (const [url, timestamp] of state.recentlyAllowed.entries()) {
    if (now - timestamp > ALLOW_EXPIRATION) {
      state.recentlyAllowed.delete(url);
    }
  }
}, 60000); // Check every minute

// Handle SPA navigation
chrome.webNavigation.onHistoryStateUpdated.addListener(
  (details: chrome.webNavigation.WebNavigationTransitionCallbackDetails) => {
    if (details.frameId !== 0) return; // Only process main frame
    if (processingNavigations.has(details.tabId)) return;
    
    processingNavigations.add(details.tabId);
    
    const currentUrl = details.url;
    if (currentUrl.startsWith(chrome.runtime.getURL(''))) {
      processingNavigations.delete(details.tabId);
      return;
    }
    
    chrome.storage.sync.get(['settings'], (result: { settings?: Settings }) => {
      try {
        const settings = result.settings || DEFAULT_SETTINGS;
        if (!settings.isEnabled) {
          processingNavigations.delete(details.tabId);
          return;
        }
        
        const now = Date.now();
        const blockedSites = settings.blockedSites || [];
        
        if (isUrlBlocked(currentUrl, blockedSites)) {
          // Skip if we're already showing the delay page for this tab
          if (state.blockedTabs.has(details.tabId)) {
            console.log('Already showing delay page for this tab (SPA)');
            processingNavigations.delete(details.tabId);
            return;
          }
          
          // Check if this URL was recently allowed
          const normalizedUrl = normalizeUrl(currentUrl);
          const lastAllowedTime = state.recentlyAllowed.get(normalizedUrl) || 0;
          if (now - lastAllowedTime < ALLOW_EXPIRATION) {
            console.log('URL was recently allowed in SPA:', normalizedUrl);
            processingNavigations.delete(details.tabId);
            return;
          }
          
          // Store tab info
          state.blockedTabs.set(details.tabId, {
            url: currentUrl
          });
          
          // Store the target URL and delay end time
          const delayEndTime = now + ((settings.delayTime || 30) * 1000);
          chrome.storage.local.set({
            targetUrl: currentUrl,
            delayEndTime: delayEndTime
          }, () => {
            // Add a small delay to prevent race conditions
            setTimeout(() => {
              // Redirect to delay page with a timestamp to prevent caching
              const delayPageUrl = chrome.runtime.getURL('delay.html') + '?t=' + Date.now();
              chrome.tabs.update(details.tabId, { url: delayPageUrl }, () => {
                processingNavigations.delete(details.tabId);
              });
            }, 100);
          });
        } else {
          // Clean up the tab info if navigating away from delay page
          if (state.blockedTabs.has(details.tabId) && 
              !currentUrl.startsWith(chrome.runtime.getURL('delay.html'))) {
            state.blockedTabs.delete(details.tabId);
          }
          processingNavigations.delete(details.tabId);
        }
      } catch (error) {
        console.error('Error in SPA navigation handler:', error);
        processingNavigations.delete(details.tabId);
      }
    });
  },
  { url: [{ hostContains: '' }] }
);

// Type guard to check if a value is a valid Settings object
function isSettings(value: unknown): value is Settings {
  if (!value || typeof value !== 'object') return false;
  
  const settings = value as Record<string, unknown>;
  
  return (
    'blockedSites' in settings &&
    'delayTime' in settings &&
    'isEnabled' in settings &&
    Array.isArray(settings.blockedSites) &&
    settings.blockedSites.every((item: unknown) => typeof item === 'string') &&
    typeof settings.delayTime === 'number' &&
    typeof settings.isEnabled === 'boolean'
  );
}

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((request: MessagePayload, _sender: chrome.runtime.MessageSender, sendResponse: (response?: unknown) => void) => {
  if (request.type === 'GET_DELAY_INFO') {
    console.log('Received GET_DELAY_INFO message');
    chrome.storage.local.get(['targetUrl', 'delayEndTime'], (data: { targetUrl?: string; delayEndTime?: number }) => {
      const response = {
        targetUrl: data.targetUrl || '',
        timeRemaining: Math.max(0, (data.delayEndTime || 0) - Date.now()),
      };
      sendResponse(response);
    });
    return true; // Required for async response
  } else if (request.type === 'GET_SETTINGS') {
    chrome.storage.sync.get(['settings'], (result: { settings?: unknown }) => {
      // Safely parse and validate the settings
      let settings: Settings;
      if (result.settings && 
          typeof result.settings === 'object' &&
          'blockedSites' in result.settings &&
          'delayTime' in result.settings &&
          'isEnabled' in result.settings) {
        const rawSettings = result.settings as Record<string, unknown>;
        settings = {
          blockedSites: Array.isArray(rawSettings.blockedSites) ? rawSettings.blockedSites : [],
          delayTime: typeof rawSettings.delayTime === 'number' ? rawSettings.delayTime : 30,
          isEnabled: typeof rawSettings.isEnabled === 'boolean' ? rawSettings.isEnabled : true
        };
      } else {
        settings = { ...DEFAULT_SETTINGS };
      }
      
      // Send the validated and typed settings
      sendResponse(settings);
    });
    return true;
  } else if (request.type === 'SAVE_SETTINGS' && 'settings' in request) {
    const settings = request.settings;
    if (!isSettings(settings)) {
      const errorResponse = { success: false, error: 'Invalid settings format' };
      sendResponse(errorResponse);
      return true;
    }
    
    // Create a properly typed settings object
    const typedSettings: Settings = {
      blockedSites: Array.isArray(settings.blockedSites) ? settings.blockedSites : [],
      delayTime: typeof settings.delayTime === 'number' ? settings.delayTime : 30,
      isEnabled: Boolean(settings.isEnabled)
    };
    
    chrome.storage.sync.set({ settings: typedSettings }, () => {
      // Update the extension icon to reflect the new settings
      updateExtensionIcon(typedSettings.isEnabled);
      const successResponse = { success: true };
      sendResponse(successResponse);
    });
    return true;
  } else if (request.type === 'UPDATE_SETTINGS' && 'settings' in request) {
    // Type assertion to ensure we have a proper Settings object
    const partialSettings = request.settings as Partial<Settings>;
    
    // Create a properly typed settings object with defaults
    const updatedSettings: Settings = {
      blockedSites: Array.isArray(partialSettings?.blockedSites) 
        ? partialSettings.blockedSites 
        : DEFAULT_SETTINGS.blockedSites,
      delayTime: typeof partialSettings?.delayTime === 'number'
        ? partialSettings.delayTime
        : DEFAULT_SETTINGS.delayTime,
      isEnabled: typeof partialSettings?.isEnabled === 'boolean'
        ? partialSettings.isEnabled
        : DEFAULT_SETTINGS.isEnabled
    };
    
    // Update extension icon with the new settings
    updateExtensionIcon(updatedSettings.isEnabled);
    
    // Save the updated settings
    chrome.storage.sync.set({ settings: updatedSettings }, () => {
      const successResponse = { success: true };
      sendResponse(successResponse);
    });
    return true;
  } else if (request.type === 'DELAY_COMPLETE' && 'targetUrl' in request) {
    // When delay is complete, allow the URL to be visited
    const targetUrl = typeof request.targetUrl === 'string' ? request.targetUrl : '';
    if (targetUrl) {
      const normalizedUrl = normalizeUrl(targetUrl);
      if (normalizedUrl) {
        state.recentlyAllowed.set(normalizedUrl, Date.now());
        console.log('Delay complete, allowing URL:', normalizedUrl);
      }
      
      // Clean up the tab state
      const tabId = _sender.tab?.id;
      if (tabId) {
        state.blockedTabs.delete(tabId);
        console.log('Cleaned up tab state for tab:', tabId);
      }
    }
    const response = { success: true };
    sendResponse(response);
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
    updateExtensionIcon(Boolean(newSettings.isEnabled));
  });
});

// Update extension icon based on enabled/disabled state
function updateExtensionIcon(isEnabled: boolean) {
  const icon48Path = isEnabled ? 'icons/icon48.png' : 'icons/icon48-disabled.png';
  
  const iconPaths = {
    '16': 'icons/icon16.png',
    '32': 'icons/icon32.png',
    '48': icon48Path,
    '128': 'icons/icon128.png'
  };
  
  // Ensure all paths are strings
  Object.entries(iconPaths).forEach(([size, path]) => {
    if (typeof path !== 'string') {
      console.error(`Invalid icon path for size ${size}:`, path);
      // Fallback to default icon if path is invalid
      if (size === '48') {
        iconPaths[size as keyof typeof iconPaths] = isEnabled 
          ? 'icons/icon48.png' 
          : 'icons/icon48-disabled.png';
      } else {
        iconPaths[size as keyof typeof iconPaths] = `icons/icon${size}.png`;
      }
    }
  });
  
  chrome.action.setIcon({ path: iconPaths });
}

// Initialize extension icon state
chrome.storage.sync.get(['settings'], (result: { settings?: unknown }) => {
  let settings: Settings;
  if (result.settings && 
      typeof result.settings === 'object' &&
      'isEnabled' in result.settings) {
    const rawSettings = result.settings as Record<string, unknown>;
    settings = {
      blockedSites: Array.isArray(rawSettings.blockedSites) ? rawSettings.blockedSites : [],
      delayTime: typeof rawSettings.delayTime === 'number' ? rawSettings.delayTime : 30,
      isEnabled: typeof rawSettings.isEnabled === 'boolean' ? rawSettings.isEnabled : true
    };
  } else {
    settings = { ...DEFAULT_SETTINGS };
  }
  updateExtensionIcon(settings.isEnabled);
});
