import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AdminPortal } from './admin/AdminPortal';
import { ResetPasswordPage } from './components/ResetPasswordPage';
import './styles/index.css';

const pathname = window.location.pathname;
const isAdminPath = pathname.startsWith('/admin');
const isResetPasswordPath = pathname === '/reset-password';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdminPath ? (
      <AdminPortal />
    ) : isResetPasswordPath ? (
      <ResetPasswordPage />
    ) : (
      <App />
    )}
  </StrictMode>,
);
