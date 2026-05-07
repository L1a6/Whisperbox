import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Spinner } from '@/components/ui/Spinner';
import { validateUsername, validatePassword } from '@/utils/validators';

type Step = 'form' | 'generating-keys' | 'done';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuthStore();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
    confirm?: string;
  }>({});

  const validate = (): boolean => {
    const errors: typeof fieldErrors = {};
    const usernameError = validateUsername(username);
    const passwordError = validatePassword(password);
    if (usernameError) errors.username = usernameError;
    if (passwordError) errors.password = passwordError;
    if (password !== confirmPassword) errors.confirm = 'Passwords do not match.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isLoading || step !== 'form') return;
    setIsSubmitting(true);
    clearError();
    if (!validate()) {
      setIsSubmitting(false);
      return;
    }

    setStep('generating-keys');
    try {
      await register({ username: username.trim(), password });
      setStep('done');
      setTimeout(() => navigate('/chat'), 1200);
    } catch {
      setStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Key generation / success overlay
  if (step === 'generating-keys' || step === 'done') {
    return (
      <AuthLayout>
        <div className="flex flex-col items-center py-8 gap-4 text-center">
          {step === 'generating-keys' ? (
            <>
              <div className="w-14 h-14 rounded-full bg-accent-muted flex items-center justify-center animate-pulse-glow">
                <KeyRound className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-text-primary font-display font-semibold">Generating your keys</h3>
              <div className="space-y-1.5 w-full max-w-xs">
                {[
                  'Creating RSA-OAEP 2048-bit key pair…',
                  'Wrapping private key with your password…',
                  'Uploading encrypted key bundle…',
                ].map((line, i) => (
                  <p key={i} className="text-text-muted text-[11px] font-mono flex items-center gap-2">
                    <Spinner size="sm" className="flex-shrink-0" />
                    {line}
                  </p>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-full bg-accent-muted flex items-center justify-center">
                <ShieldCheck className="w-7 h-7 text-accent" />
              </div>
              <h3 className="text-text-primary font-display font-semibold">You're all set!</h3>
              <p className="text-text-muted text-xs font-mono">Keys generated · Redirecting…</p>
            </>
          )}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h2 className="text-text-primary font-display font-semibold text-xl mb-1">Create account</h2>
      <p className="text-text-muted text-xs font-mono mb-6">
        We'll generate your encryption keys automatically
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
          <p className="text-danger text-xs font-mono">{error}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div>
          <label className="block text-text-secondary text-xs font-mono mb-1.5" htmlFor="reg-username">
            Username
          </label>
          <input
            id="reg-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="off"
            className={`
              w-full bg-surface-overlay border rounded-xl px-3.5 py-2.5 text-sm text-text-primary
              placeholder:text-text-muted outline-none transition-colors font-sans
              ${fieldErrors.username ? 'border-danger/40' : 'border-surface-elevated focus:border-accent/40'}
            `}
            placeholder="yourname"
          />
          {fieldErrors.username && (
            <p className="mt-1 text-danger text-[11px] font-mono">{fieldErrors.username}</p>
          )}
        </div>

        <div>
          <label className="block text-text-secondary text-xs font-mono mb-1.5" htmlFor="reg-password">
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              className={`
                w-full bg-surface-overlay border rounded-xl px-3.5 py-2.5 pr-10 text-sm text-text-primary
                placeholder:text-text-muted outline-none transition-colors font-sans
                ${fieldErrors.password ? 'border-danger/40' : 'border-surface-elevated focus:border-accent/40'}
              `}
              placeholder="Min. 8 characters"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1 text-danger text-[11px] font-mono">{fieldErrors.password}</p>
          )}
        </div>

        <div>
          <label className="block text-text-secondary text-xs font-mono mb-1.5" htmlFor="confirm-password">
            Confirm password
          </label>
          <input
            id="confirm-password"
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            className={`
              w-full bg-surface-overlay border rounded-xl px-3.5 py-2.5 text-sm text-text-primary
              placeholder:text-text-muted outline-none transition-colors font-sans
              ${fieldErrors.confirm ? 'border-danger/40' : 'border-surface-elevated focus:border-accent/40'}
            `}
            placeholder="Repeat password"
          />
          {fieldErrors.confirm && (
            <p className="mt-1 text-danger text-[11px] font-mono">{fieldErrors.confirm}</p>
          )}
        </div>

        {/* Key generation notice */}
        <div className="p-3 bg-accent-muted border border-accent/10 rounded-xl">
          <div className="flex items-start gap-2">
            <KeyRound className="w-3.5 h-3.5 text-accent mt-0.5 flex-shrink-0" />
            <p className="text-text-secondary text-[11px] font-mono leading-relaxed">
              An RSA-2048 key pair will be generated. Your{' '}
              <strong className="text-accent">private key never leaves this browser in plaintext</strong> —
              only an encrypted copy is stored.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-accent text-surface-DEFAULT font-display font-semibold text-sm py-2.5 rounded-xl hover:bg-accent-dim transition-colors disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
        >
          {isLoading ? <Spinner size="sm" className="border-surface/40 border-t-surface" /> : null}
          {isLoading ? 'Creating…' : 'Create account & generate keys'}
        </button>
      </form>

      <p className="text-center text-text-muted text-xs font-mono mt-5">
        Already have an account?{' '}
        <Link to="/login" className="text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
