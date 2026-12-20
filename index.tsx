import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/ibm-plex-sans';
import '@fontsource/ibm-plex-mono/400.css';
import './index.css';
import App from './App';
import { applyTheme } from './components/common/ThemeToggle';

applyTheme();
import { ToastProvider } from './contexts/ToastContext';
import { UserDataProvider } from './contexts/UserDataContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { NavigationProvider } from './contexts/NavigationContext';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ToastProvider>
      <LanguageProvider>
        <UserDataProvider>
          <NavigationProvider>
            <App />
          </NavigationProvider>
        </UserDataProvider>
      </LanguageProvider>
    </ToastProvider>
  </React.StrictMode>
);