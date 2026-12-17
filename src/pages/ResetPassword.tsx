import { CheckCircle2, LinkIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GradientButton } from '../components/GradientButton';
import { Logo } from '../components/Logo';
import { MobileShell } from '../components/MobileShell';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { RECOVERY_FLAG_KEY, supabase } from '../lib/supabase';

function readFlag(): string | null {
  try {
    return sessionStorage.getItem(RECOVERY_FLAG_KEY);
  } catch {
    return null;
  }
}

function clearFlag() {
  try {
    sessionStorage.removeItem(RECOVERY_FLAG_KEY);
  } catch {
    // Storage may be disabled.
  }
}

export function ResetPassword() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, loading } = useAuth();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const flag = readFlag();

  if (!flag && !done) {
    return <Navigate to={user ? '/home' : '/login'} replace />;
  }

  const linkProblem = flag === 'expired' || (!loading && !user);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
      showToast('Password updated! 🔐', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(msg || 'Could not update your password. Please request a new link.');
    } finally {
      setSaving(false);
    }
  };

  const goOn = () => {
    clearFlag();
    navigate(user ? '/home' : '/login', { replace: true });
  };

  return (
    <MobileShell>
      <div className="flex flex-1 flex-col px-6 pt-5 pb-8">
        <header className="flex items-center justify-center">
          <Logo size="sm" showText={false} />
        </header>

        <main className="mt-8 flex flex-1 flex-col">
          {done ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-500 dark:text-emerald-400">
                <CheckCircle2 size={20} />
                <h1 className="font-semibold text-base">Password updated</h1>
              </div>
              <p className="text-sm text-[#525266] dark:text-[#B4B4C7]">
                You can now use your new password to log in.
              </p>
              <GradientButton onClick={goOn}>Continue</GradientButton>
            </div>
          ) : linkProblem ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-4">
              <div className="flex items-center gap-2.5 text-amber-500">
                <LinkIcon size={20} />
                <h1 className="font-semibold text-base">This link has expired</h1>
              </div>
              <p className="text-sm text-[#525266] dark:text-[#B4B4C7]">
                Reset links work once and expire quickly. Request a fresh one from the login page.
              </p>
              <GradientButton
                onClick={() => {
                  clearFlag();
                  navigate('/login', { replace: true });
                }}
              >
                Back to log in
              </GradientButton>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Set a new password 🔐
                </h1>
                <p className="text-sm leading-relaxed text-[#525266] dark:text-[#B4B4C7]">
                  Choose something strong that you have not used before.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 flex flex-1 flex-col gap-4" noValidate>
                <PasswordInput
                  label="New password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  showStrengthMeter
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                />
                <PasswordInput
                  label="Confirm password"
                  autoComplete="new-password"
                  placeholder="Type it again"
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value);
                    if (error) setError(null);
                  }}
                />

                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-500 dark:text-rose-300"
                  >
                    {error}
                  </div>
                )}

                <div className="mt-auto pt-4">
                  <GradientButton type="submit" loading={saving} disabled={loading}>
                    Update password
                  </GradientButton>
                </div>
              </form>
            </>
          )}
        </main>
      </div>
    </MobileShell>
  );
}
