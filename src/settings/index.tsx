import { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import type { Settings } from '../shared/types';
import './settings.css';

const DEFAULT_BLOCKED_SITES = [
  'tiktok.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'facebook.com',
  'youtube.com',
];

const DEFAULT_SETTINGS: Settings = {
  blockedSites: DEFAULT_BLOCKED_SITES,
  delayTime: 30,
  isEnabled: true,
};

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [newSite, setNewSite] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    chrome.storage.sync.get(['settings'], (result: { settings?: Settings }) => {
      if (result.settings) {
        setSettings(result.settings);
      }
      setIsLoading(false);
    });
  }, []);

  const saveSettings = (newSettings: Settings) => {
    chrome.storage.sync.set({ settings: newSettings } as { settings: Settings }, () => {
      if (chrome.runtime.lastError) {
        setSaveStatus({ type: 'error', message: 'Failed to save settings' });
      } else {
        setSaveStatus({ type: 'success', message: 'Settings saved successfully' });
        setSettings(newSettings);
      }
      setTimeout(() => setSaveStatus(null), 3000);
    });
  };

  const handleToggleEnabled = () => {
    const updatedSettings = { ...settings, isEnabled: !settings.isEnabled };
    saveSettings(updatedSettings);
  };

  const handleDelayTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const delayTime = Math.min(Math.max(5, parseInt(e.target.value) || 5), 180);
    saveSettings({ ...settings, delayTime });
  };

  const handleAddSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSite && !settings.blockedSites.includes(newSite)) {
      const updatedSettings = {
        ...settings,
        blockedSites: [...settings.blockedSites, newSite],
      };
      saveSettings(updatedSettings);
      setNewSite('');
    }
  };

  const removeSite = (site: string) => {
    const updatedSettings = {
      ...settings,
      blockedSites: settings.blockedSites.filter(s => s !== site),
    };
    saveSettings(updatedSettings);
  };

  const resetToDefaults = () => {
    if (window.confirm('Are you sure you want to reset to default settings?')) {
      saveSettings(DEFAULT_SETTINGS);
    }
  };

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="settings-container">
      <h1>Distraction Delay Settings</h1>
      
      {saveStatus && (
        <div className={`status ${saveStatus.type}`}>
          {saveStatus.message}
        </div>
      )}

      <div className="setting-group">
        <label>
          <input
            type="checkbox"
            checked={settings.isEnabled}
            onChange={handleToggleEnabled}
          />
          Enable Distraction Delay
        </label>
      </div>

      <div className="setting-group">
        <label>
          Delay Time (seconds):
          <input
            type="number"
            min="5"
            max="180"
            value={settings.delayTime}
            onChange={handleDelayTimeChange}
          />
        </label>
      </div>

      <div className="setting-group">
        <h3>Blocked Sites</h3>
        <form onSubmit={handleAddSite}>
          <input
            type="text"
            value={newSite}
            onChange={(e) => setNewSite(e.target.value)}
            placeholder="example.com"
            className="site-input"
          />
          <button type="submit" className="btn btn-primary">
            Add Site
          </button>
        </form>

        <div className="blocked-sites-list">
          {settings.blockedSites.length === 0 ? (
            <p className="no-sites">No sites are currently blocked.</p>
          ) : (
            <ul>
              {settings.blockedSites.map((site) => (
                <li key={site} className="site-item">
                  <span className="site-url">{site}</span>
                  <button
                    onClick={() => removeSite(site)}
                    className="btn-remove"
                    title="Remove site"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <section className="settings-section">
        <h2>Danger Zone</h2>
        <div className="danger-zone">
          <button onClick={resetToDefaults} className="btn btn-danger">
            Reset to Default Settings
          </button>
          <p className="hint">
            This will reset all settings to their default values and clear your custom blocked sites.
          </p>
        </div>
      </section>
    </div>
  );
};

// Render the settings page
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Settings />);
}

// Add this to make the file a module
export {};

export default Settings;
