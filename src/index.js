import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import NetlifyIdentityGate from './NetlifyIdentityGate';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <NetlifyIdentityGate>
      {() => <App />}
    </NetlifyIdentityGate>
  </React.StrictMode>
);
