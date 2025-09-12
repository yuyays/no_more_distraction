// This file will be compiled to content.js which runs in the context of web pages
// It's responsible for communicating with the background script

import type { Settings, MessagePayload } from './shared/types';

// Listen for messages from the background script
chrome.runtime.onMessage.addListener(
  (
    request: MessagePayload,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: { isBlocked: boolean }) => void
  ) => {
    if (request.type === 'CHECK_BLOCKED_PAGE') {
      // Check if we're on a blocked page
      chrome.storage.sync.get(['settings'], (result: { settings?: Settings }) => {
        const { blockedSites = [], isEnabled = true } = result.settings || {};
        
        if (!isEnabled) {
          sendResponse({ isBlocked: false });
          return;
        }
        
        const hostname = window.location.hostname.replace('www.', '');
        const isBlocked = blockedSites.some((site: string) => {
          const siteWithoutWWW = site.replace('www.', '');
          return (
            hostname === siteWithoutWWW || 
            hostname.endsWith(`.${siteWithoutWWW}`)
          );
        });
        
        sendResponse({ isBlocked });
      });
      
      // Return true to indicate we'll respond asynchronously
      return true;
    }
});
