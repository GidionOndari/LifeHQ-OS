import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { SafetyPolicyProvider } from './core/services/SafetyPolicyService';

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <SafetyPolicyProvider><App /></SafetyPolicyProvider>
  </React.StrictMode>
);
