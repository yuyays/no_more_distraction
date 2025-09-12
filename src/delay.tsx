import { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './delay.css';

const MOTIVATIONAL_QUOTES = [
  "Stay focused, stay productive.",
  "This moment of delay is a moment of choice.",
  "Your future self will thank you for this pause.",
  "Mindful browsing leads to a more productive day.",
  "Take a deep breath. Is this really what you want to be doing right now?",
  "Every minute counts. Use it wisely.",
  "You're in control of your time and attention.",
  "This pause is your superpower against distraction.",
];

const getRandomQuote = () => {
  const randomIndex = Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length);
  return MOTIVATIONAL_QUOTES[randomIndex];
};

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

interface DelayInfo {
  targetUrl: string;
  endTime: number;
}

const DelayPage: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [quote] = useState(getRandomQuote());

  useEffect(() => {
    // Get the target URL and delay time from storage
    const getDelayInfo = (callback: (info: DelayInfo | null) => void) => {
      chrome.storage.local.get(['targetUrl', 'delayEndTime'], (data) => {
        const targetUrl = data.targetUrl || '';
        const delayEndTime = data.delayEndTime || 0;
        
        if (!targetUrl) {
          console.warn('No target URL found in storage');
          window.history.back();
          callback(null);
          return;
        }
        
        // Don't proceed if we're already on the target URL to prevent loops
        if (window.location.href === targetUrl) {
          console.warn('Already on target URL, preventing loop');
          callback(null);
          return;
        }
        
        const now = Date.now();
        const timeRemaining = Math.max(0, delayEndTime - now);
        
        if (timeRemaining <= 0) {
          // If time is already up, redirect immediately
          chrome.storage.local.remove(['targetUrl', 'delayEndTime'], () => {
            window.location.href = targetUrl;
          });
          callback(null);
          return;
        }
        
        callback({ targetUrl, endTime: delayEndTime });
      });
    };
    
    getDelayInfo((delayInfo) => {
      if (!delayInfo) return;
      
      const { targetUrl, endTime } = delayInfo;
      
      // Update timer every 100ms for smooth countdown
      const timer = setInterval(() => {
        const now = Date.now();
        const timeLeft = Math.max(0, endTime - now);
        updateTimeLeft(timeLeft);
        
        if (timeLeft <= 0) {
          clearInterval(timer);
          // Clear the stored values before redirecting
          chrome.storage.local.remove(['targetUrl', 'delayEndTime'], () => {
            window.location.href = targetUrl;
          });
        }
      }, 100);
      
      return () => clearInterval(timer);
    });
  }, []);

  const updateTimeLeft = (milliseconds: number) => {
    setTimeLeft(Math.ceil(milliseconds / 1000));
  };

  const handleContinue = () => {
    chrome.storage.local.get(['targetUrl'], (data) => {
      const targetUrl = data.targetUrl;
      if (targetUrl) {
        // Clear the delay state before redirecting
        chrome.storage.local.remove(['targetUrl', 'delayEndTime'], () => {
          window.location.href = targetUrl;
        });
      } else {
        // If no target URL is found, go back
        window.history.back();
      }
    });
  };

  const handleCancel = () => {
    // Go back to the previous page
    window.history.back();
  };

  return (
    <div className="delay-container">
      <div className="delay-content">
        <h1>Taking a Moment</h1>
        <p className="quote">"{quote}"</p>
        <div className="timer">{formatTime(timeLeft)}</div>
        <p className="message">You'll be redirected to the site after the timer ends.</p>
        <div className="button-group">
          <button onClick={handleContinue} className="btn continue-btn">
            Continue Now
          </button>
          <button onClick={handleCancel} className="btn cancel-btn">
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
};

// Render the app
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<DelayPage />);
}

// Add this to make the file a module
export {};
