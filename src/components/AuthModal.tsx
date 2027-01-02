import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  confirmPasswordReset,
  loginAccount,
  registerAccount,
  requestPasswordReset,
  type AuthSessionResponseDto,
} from '../lib/api';
import { TurnstileWidget } from './TurnstileWidget';
import { useBodyScrollLock } from '../lib/scrollLock';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  contextMessage?: string | null;
  googleAuthEnabled: boolean;
  turnstileSiteKey?: string;
  onClose: () => void;
  onAuthSuccess: (session: AuthSessionResponseDto) => void;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  initialMode,
  contextMessage,
  googleAuthEnabled,
  turnstileSiteKey = '',
  onClose,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setInfoMsg(null);
    setTurnstileToken('');
  }, [initialMode, open]);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleContinue = () => {
    if (!googleAuthEnabled) {
      setError(
        'Login Google belum aktif di server ini. Tambahkan GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET di file .env.',
      );
      return;
    }
    window.location.assign('/api/auth/google/start');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'forgot') {
        const res = await requestPasswordReset(email);
        setInfoMsg(res.message);
        return;
      }
      if (mode === 'reset') {
        const res = await confirmPasswordReset(resetToken, password, turnstileToken || undefined);
        setInfoMsg(res.message);
        setPassword('');
        setResetToken('');
        setTurnstileToken('');
        return;
      }
      const session =
        mode === 'register'
          ? await registerAccount({ name, email, whatsapp, password })
          : await loginAccount({
              email,
              password,
              ...(turnstileToken ? { turnstileToken } : {}),
            });
      setPassword('');
      onAuthSuccess(session);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses akun.');
      setTurnstileResetKey((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Masuk ke akun' : 'Daftar akun baru'}
      data-lenis-prevent
      style={{ overscrollBehavior: 'contain' }}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#141413]/70 p-4 backdrop-blur-md"
    >
      <div
        data-modal-scroll
        onClick={(e) => e.stopPropagation()}
        style={{ overscrollBehavior: 'contain' }}
        className="animate-modal-rise relative max-h-[92svh] w-full max-w-md overflow-y-auto rounded-[24px] bg-[#F6F5F1] p-7 text-[#141413] shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup jendela akun"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#ECEAE3] text-[#141413] hover:bg-white"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>

        {/* Quiet tabs */}
        <div className="flex gap-6 border-b border-[#141413]/12">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`relative pb-3 text-sm ${
              mode === 'login' ? 'font-medium text-[#141413]' : 'text-[#8A877F]'
            }`}
          >
            Masuk
            {mode === 'login' && (
              <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#141413]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`relative pb-3 text-sm ${
              mode === 'register' ? 'font-medium text-[#141413]' : 'text-[#8A877F]'
            }`}
          >
            Daftar
            {mode === 'register' && (
              <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#141413]" />
            )}
          </button>
        </div>

        <h3 className="font-editorial mt-5 text-3xl text-[#141413]">
          {mode === 'login'
            ? 'Masuk ke akun'
            : mode === 'register'
              ? 'Buat akun baru'
              : mode === 'forgot'
                ? 'Lupa kata sandi'
                : 'Atur ulang kata sandi'}
        </h3>

        {contextMessage && (
          <p className="mt-1.5 text-xs text-[#5F5D57]">{contextMessage}</p>
        )}

        {/* Google OAuth 2.0 + PKCE + OIDC Primary Option */}
        <div className="mt-5">
          <button
            type="button"
            onClick={handleGoogleContinue}
            className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-[10px] border border-[#141413]/16 bg-white px-4 text-xs font-medium text-[#141413] transition-colors hover:bg-[#ECEAE3]/60 active:scale-[0.99]"
          >
            <GoogleMark />
            <span>
              {mode === 'login' ? 'Masuk dengan Google' : 'Daftar dengan Google'}
            </span>
          </button>

          <div className="mt-4 flex items-center gap-3 text-[11px] text-[#8A877F]">
            <span className="h-px flex-1 bg-[#141413]/10" aria-hidden="true" />
            <span>atau dengan email</span>
            <span className="h-px flex-1 bg-[#141413]/10" aria-hidden="true" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs text-[#5F5D57]">
                Nama / Brand
              </label>
              <input
                id="auth-name"
                type="text"
                required
                autoComplete="name"
                maxLength={60}
                placeholder="Nadia Skincare…"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-white px-3.5 text-sm"
              />
            </div>
          )}

          {mode !== 'reset' && (
            <div>
              <label htmlFor="auth-email" className="block text-xs text-[#5F5D57]">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                maxLength={120}
                placeholder="nama@gmail.com…"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-white px-3.5 text-sm"
              />
              {mode === 'register' && (
                <p className="mt-1 text-[11px] leading-snug text-[#8A877F]">
                  Pastikan email aktif &amp; benar — dipakai untuk notifikasi selesai dan akses Google Drive hasil video.
                </p>
              )}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-wa" className="block text-xs text-[#5F5D57]">
                WhatsApp
              </label>
              <input
                id="auth-wa"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                spellCheck={false}
                maxLength={20}
                placeholder="081234567890…"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-white px-3.5 font-mono-tabular text-sm"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label htmlFor="auth-pass" className="block text-xs text-[#5F5D57]">
                {mode === 'reset'
                  ? 'Password Baru (minimal 8 karakter)'
                  : `Password ${mode === 'register' ? '(minimal 8 karakter)' : ''}`}
              </label>
              <input
                id="auth-pass"
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' || mode === 'reset' ? 8 : 1}
                maxLength={128}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-white px-3.5 text-sm"
              />
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <label htmlFor="auth-reset-token" className="block text-xs text-[#5F5D57]">
                Token Reset Password
              </label>
              <input
                id="auth-reset-token"
                type="text"
                required
                placeholder="Tempel token reset…"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-white px-3.5 font-mono-tabular text-sm"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'reset') && turnstileSiteKey && (
            <TurnstileWidget
              siteKey={turnstileSiteKey}
              action={mode === 'reset' ? 'reset_password' : 'login'}
              theme="light"
              resetKey={turnstileResetKey}
              onToken={setTurnstileToken}
            />
          )}

          {infoMsg && (
            <div role="status" className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">
              {infoMsg}
            </div>
          )}

          {error && (
            <div role="alert" className="text-xs leading-relaxed text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[#141413] text-sm font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27] disabled:opacity-50"
          >
            {submitting
              ? 'Memproses…'
              : mode === 'login'
                ? 'Masuk'
                : mode === 'register'
                  ? 'Daftar & Masuk'
                  : mode === 'forgot'
                    ? 'Kirim Tautan Reset'
                    : 'Simpan Password Baru'}
          </button>

          <div className="flex items-center justify-between pt-1 text-[11px] text-[#5F5D57]">
            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="underline hover:text-[#141413]"
                >
                  Lupa password?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="underline hover:text-[#141413]"
                >
                  Punya token reset?
                </button>
              </>
            ) : (mode === 'forgot' || mode === 'reset') ? (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="underline hover:text-[#141413]"
              >
                Kembali ke Masuk
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
