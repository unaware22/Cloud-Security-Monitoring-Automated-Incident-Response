import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AdminPortal } from './admin/AdminPortal';
import './styles/index.css';

const isAdminPath = window.location.pathname.startsWith('/admin');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdminPath ? <AdminPortal /> : <App />}
  </StrictMode>,
);
