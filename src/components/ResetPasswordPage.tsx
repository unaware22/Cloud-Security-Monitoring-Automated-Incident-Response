import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, ShieldAlert } from 'lucide-react';
import { STUDIO_CONFIG } from '../config/studio';
import { confirmPasswordReset } from '../lib/api';
import { TurnstileWidget } from './TurnstileWidget';

export function ResetPasswordPage() {
  const initialToken = new URLSearchParams(window.location.search).get('token') ?? '';
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [turnstileSiteKey, setTurnstileSiteKey] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { turnstileSiteKey?: string } | null) => {
        if (active && data?.turnstileSiteKey) {
          setTurnstileSiteKey(data.turnstileSiteKey);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!token.trim()) {
      setError('Token reset tidak ditemukan di tautan. Buka ulang tautan dari email atau tempel tokennya.');
      return;
    }
    if (password.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (turnstileSiteKey && !turnstileToken) {
      setError('Selesaikan verifikasi Cloudflare Turnstile terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await confirmPasswordReset(token.trim(), password, turnstileToken || undefined);
      setSuccessMsg(res.message);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui kata sandi.');
      setTurnstileToken('');
      setTurnstileResetKey((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F6F5F1] text-[#141413]">
      <header className="border-b border-[#141413]/10 bg-[#F6F5F1]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 sm:px-8">
          <a
            href="/"
            translate="no"
            className="font-editorial text-[26px] leading-none tracking-[-0.02em] text-[#141413] hover:opacity-75"
          >
            {STUDIO_CONFIG.brandName}
          </a>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F5D57] transition-colors hover:text-[#141413]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            <span>Kembali ke beranda</span>
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-12">
        <div className="rounded-[24px] border border-[#141413]/12 bg-white p-7 shadow-[0_18px_48px_rgba(20,20,19,0.08)] sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ECEAE3] text-[#141413]">
            <KeyRound className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </div>

          <div className="mt-4 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#8C6F3D]">
            Keamanan Akun · Token 1 Jam
          </div>
          <h1 className="font-editorial mt-1 text-3xl leading-tight text-[#141413]">
            Atur ulang kata sandi
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5F5D57]">
            Masukkan kata sandi baru untuk akun kamu. Tautan reset bersifat sekali pakai dan semua sesi lama akan otomatis keluar.
          </p>

          {successMsg ? (
            <div className="mt-6 space-y-4">
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-[14px] border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
              <a
                href="/"
                className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[#141413] text-sm font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27]"
              >
                Kembali ke Beranda &amp; Masuk
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {initialToken ? (
                <div className="rounded-[12px] border border-[#141413]/10 bg-[#F6F5F1] px-3.5 py-2.5">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8A877F]">
                    Token dari tautan
                  </div>
                  <div className="mt-0.5 truncate font-mono-tabular text-xs text-[#141413]">
                    {token.length > 24 ? `${token.slice(0, 12)}…${token.slice(-10)}` : token}
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="rp-token" className="block text-xs text-[#5F5D57]">
                    Token Reset
                  </label>
                  <input
                    id="rp-token"
                    type="text"
                    required
                    spellCheck={false}
                    placeholder="Tempel token reset 64 karakter…"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-[#F6F5F1]/60 px-3.5 font-mono-tabular text-xs"
                  />
                </div>
              )}

              <div>
                <label htmlFor="rp-pass" className="block text-xs text-[#5F5D57]">
                  Kata sandi baru (minimal 8 karakter)
                </label>
                <input
                  id="rp-pass"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-[#F6F5F1]/60 px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="rp-confirm" className="block text-xs text-[#5F5D57]">
                  Konfirmasi kata sandi baru
                </label>
                <input
                  id="rp-confirm"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 h-11 w-full rounded-[10px] border border-[#141413]/15 bg-[#F6F5F1]/60 px-3.5 text-sm"
                />
              </div>

              {turnstileSiteKey && (
                <TurnstileWidget
                  siteKey={turnstileSiteKey}
                  action="reset_password"
                  theme="light"
                  resetKey={turnstileResetKey}
                  onToken={setTurnstileToken}
                />
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-800"
                >
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[#141413] text-sm font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27] disabled:opacity-50"
              >
                {submitting ? 'Memverifikasi…' : 'Simpan Kata Sandi Baru'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
