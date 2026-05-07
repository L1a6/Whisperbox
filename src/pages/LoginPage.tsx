import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Spinner } from '@/components/ui/Spinner';
import { validateUsername, validatePassword } from '@/utils/validators';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError } = useAuthStore();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});

  const validate = (): boolean => {
    const errors: typeof fieldErrors = {};
    const usernameError = validateUsername(username);
    const passwordError = validatePassword(password);
    if (usernameError) errors.username = usernameError;
    if (passwordError) errors.password = passwordError;
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isLoading) return;
    setIsSubmitting(true);
    clearError();
    if (!validate()) {
      setIsSubmitting(false);
      return;
    }
    try {
      await login({ username: username.trim(), password });
      navigate('/chat');
    } catch {
      // Error is set in store
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <h2 className="text-text-primary font-display font-semibold text-xl mb-1">Welcome back</h2>
      <p className="text-text-muted text-xs font-mono mb-6">Sign in to your encrypted inbox</p>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
          <p className="text-danger text-xs font-mono">{error}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        {/* Username */}
        <div>
          <label className="block text-text-secondary text-xs font-mono mb-1.5" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="off"
            className={`
              w-full bg-surface-overlay border rounded-xl px-3.5 py-2.5 text-sm text-text-primary
              placeholder:text-text-muted outline-none transition-colors font-sans
              ${fieldErrors.username
                ? 'border-danger/40 focus:border-danger/60'
                : 'border-surface-elevated focus:border-accent/40'
              }
            `}
            placeholder="yourname"
          />
          {fieldErrors.username && (
            <p className="mt-1 text-danger text-[11px] font-mono">{fieldErrors.username}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label className="block text-text-secondary text-xs font-mono mb-1.5" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className={`
                w-full bg-surface-overlay border rounded-xl px-3.5 py-2.5 pr-10 text-sm text-text-primary
                placeholder:text-text-muted outline-none transition-colors font-sans
                ${fieldErrors.password
                  ? 'border-danger/40 focus:border-danger/60'
                  : 'border-surface-elevated focus:border-accent/40'
                }
              `}
              placeholder="••••••••"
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

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-accent text-surface-DEFAULT font-display font-semibold text-sm py-2.5 rounded-xl hover:bg-accent-dim transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
        >
          {isLoading ? <Spinner size="sm" className="border-surface/40 border-t-surface" /> : null}
          {isLoading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="text-center text-text-muted text-xs font-mono mt-5">
        No account?{' '}
        <Link to="/register" className="text-accent hover:underline">
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
