import React from 'react';
import ReactDOM from 'react-dom/client';
import { VisibilityProvider } from './providers/VisibilityProvider';
import { ToastProvider } from './contexts/ToastContext';
import App from './components/App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <VisibilityProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </VisibilityProvider>
  </React.StrictMode>,
);