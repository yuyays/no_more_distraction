import { useState, useEffect, useCallback } from 'react';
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

const DelayPage: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [targetUrl, setTargetUrl] = useState<string>('');
  const [endTime, setEndTime] = useState<number>(0);
  const [quote] = useState(getRandomQuote());
  const [isLoading, setIsLoading] = useState(true);

  // Format time in MM:SS format
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Update the timer display
  const updateTimer = useCallback(() => {
    if (!endTime) return;
    
    const now = Date.now();
    const timeLeft = Math.max(0, Math.ceil((endTime - now) / 1000));
    setTimeLeft(timeLeft);
    
    if (timeLeft <= 0) {
      // Time's up, redirect to target URL
      chrome.storage.local.remove(['targetUrl', 'delayEndTime'], () => {
        if (targetUrl) {
          window.location.replace(targetUrl);
        } else {
          window.history.back();
        }
      });
    }
  }, [endTime, targetUrl]);

  // Load delay info from storage
  useEffect(() => {
    const loadDelayInfo = async () => {
      try {
        const data = await new Promise<{targetUrl?: string, delayEndTime?: number}>((resolve) => {
          chrome.storage.local.get(['targetUrl', 'delayEndTime'], resolve);
        });
        
        console.log('Loaded delay info:', data);
        
        if (!data.targetUrl || !data.delayEndTime) {
          console.warn('Missing target URL or delay end time');
          window.history.back();
          return;
        }
        
        const now = Date.now();
        const timeRemaining = Math.max(0, data.delayEndTime - now);
        
        setTargetUrl(data.targetUrl);
        setEndTime(data.delayEndTime);
        setTimeLeft(Math.ceil(timeRemaining / 1000));
        
        if (timeRemaining <= 0) {
          // Time's already up, redirect immediately
          chrome.storage.local.remove(['targetUrl', 'delayEndTime'], () => {
            window.location.replace(data.targetUrl!);
          });
          return;
        }
        
      } catch (error) {
        console.error('Error loading delay info:', error);
        window.history.back();
      } finally {
        setIsLoading(false);
      }
    };
    
    loadDelayInfo();
  }, []);
  
  // Set up the timer interval
  useEffect(() => {
    if (!endTime) return;
    
    // Update immediately
    updateTimer();
    
    // Then update every second
    const timer = setInterval(updateTimer, 1000);
    
    return () => clearInterval(timer);
  }, [endTime, updateTimer]);
  
  // Show loading state
  if (isLoading) {
    return (
      <div className="delay-container">
        <div className="delay-content">
          <h1>Loading...</h1>
        </div>
      </div>
    );
  }
  
  const handleContinue = () => {
    if (targetUrl) {
      chrome.storage.local.remove(['targetUrl', 'delayEndTime'], () => {
        window.location.replace(targetUrl);
      });
    } else {
      window.history.back();
    }
  };

  const handleCancel = () => {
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
