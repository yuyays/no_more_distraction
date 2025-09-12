import { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import type { Settings } from '../shared/types';
import './popup.css';

// Use the Chrome type definitions
/// <reference types="chrome" />

const DEFAULT_SETTINGS: Settings = {
  blockedSites: [],
  delayTime: 30,
  isEnabled: true,
};

const Popup: React.FC = () => {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  // Load settings on component mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        // Get settings from storage
        const result = await new Promise<{ settings?: Settings }>((resolve) => {
          chrome.storage.sync.get(['settings'], resolve);
        });
        
        if (result.settings) {
          setSettings(result.settings);
        }
      } catch (error) {
        console.error('Error loading settings:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadSettings();
  }, []);

  const handleToggleEnabled = async () => {
    const newSettings = { ...settings, isEnabled: !settings.isEnabled };
    setSettings(newSettings);
    
    // Save settings to storage
    await new Promise<void>((resolve) => {
      chrome.storage.sync.set({ settings: newSettings }, () => {
        // Send message to background to update icon
        chrome.runtime.sendMessage({
          type: 'UPDATE_SETTINGS',
          settings: newSettings
        });
        resolve();
      });
    });
  };

  const openSettings = () => {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('settings.html'));
    }
    window.close();
  };

  if (isLoading) {
    return (
      <div className="popup-container">
        <div className="loader">Loading...</div>
      </div>
    );
  }

  return (
    <div className="popup-container">
      <div className="popup-header">
        <h1>Distraction Delay</h1>
        <div className="toggle-container">
          <span className="toggle-label">
            {settings.isEnabled ? 'Enabled' : 'Disabled'}
          </span>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.isEnabled}
              onChange={handleToggleEnabled}
            />
            <span className="slider round"></span>
          </label>
        </div>
      </div>

      <div className="stats">
        <div className="stat-item">
          <span className="stat-value">{settings.blockedSites.length}</span>
          <span className="stat-label">Blocked Sites</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{settings.delayTime}s</span>
          <span className="stat-label">Delay Time</span>
        </div>
      </div>

      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <button className="btn btn-primary" onClick={openSettings}>
          Manage Blocked Sites
        </button>
      </div>

      <div className="footer">
        <p>Take control of your browsing habits</p>
      </div>
    </div>
  );
};

// Render the popup
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Popup />);
}

// Add this to make the file a module
export {};

export default Popup;
