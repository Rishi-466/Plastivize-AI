import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './index.css';
import App from './App';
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