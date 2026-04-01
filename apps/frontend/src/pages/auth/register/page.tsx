import { useState } from 'react';

import { t } from '@lingui/macro';
import { CheckCircle, Eye, EyeSlash, WarningCircle, XCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router';

import { Button } from '@frontend/components/Button';
import { useAuth } from '@frontend/hooks/useAuth';
import { cn } from '@frontend/lib/utils';
import { PASSWORD_RULES, getPasswordStrength, isPasswordValid } from '@frontend/lib/password-validation';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError(t`Passwords do not match`);
      return;
    }

    if (!isPasswordValid(password)) {
      setError(t`Password does not meet all requirements`);
      return;
    }

    if (username.length < 3 || username.length > 30) {
      setError(t`Username must be 3-30 characters`);
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError(t`Username can only contain letters, numbers, and underscores`);
      return;
    }

    setLoading(true);

    try {
      await register(username, password, displayName || undefined);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err?.message || t`Registration failed`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="border-border rounded-xl border bg-background/80 p-8 shadow-lg backdrop-blur-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.4 }}
    >
      <h1 className="font-display mb-6 text-center text-2xl font-bold">{t`Create account`}</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              className="flex items-center gap-2 rounded-lg bg-error/10 px-4 py-3 text-sm text-error"
            >
              <WarningCircle size={16} weight="fill" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-2">
          <label htmlFor="username" className="text-sm font-medium">
            {t`Username`}
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
            autoComplete="username"
            required
            className={inputClass}
            placeholder={t`Choose a username`}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="displayName" className="text-sm font-medium">
            {t`Display name`} <span className="text-muted-foreground">({t`optional`})</span>
          </label>
          <input
            id="displayName"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={inputClass}
            placeholder={t`How should we call you?`}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium">
            {t`Password`}
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              className={inputClass + ' pr-10'}
              placeholder={t`At least 8 characters`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Password strength indicator */}
        {password.length > 0 && (
          <div className="space-y-2">
            <div className="flex gap-1">
              {Array.from({ length: PASSWORD_RULES.length }).map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    'h-1 flex-1 rounded-full transition-colors',
                    i < getPasswordStrength(password)
                      ? getPasswordStrength(password) <= 2
                        ? 'bg-error'
                        : getPasswordStrength(password) <= 4
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      : 'bg-muted'
                  )}
                />
              ))}
            </div>
            <div className="space-y-0.5">
              {PASSWORD_RULES.map((rule) => {
                const passed = rule.test(password);
                return (
                  <div
                    key={rule.label}
                    className={cn(
                      'flex items-center gap-1.5 text-xs transition-colors',
                      passed ? 'text-emerald-400' : 'text-muted-foreground/50'
                    )}
                  >
                    {passed ? <CheckCircle size={12} weight="fill" /> : <XCircle size={12} />}
                    {rule.label}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="confirmPassword" className="text-sm font-medium">
            {t`Confirm password`}
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
              className={inputClass + ' pr-10'}
              placeholder={t`Repeat your password`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
              tabIndex={-1}
            >
              {showConfirm ? <EyeSlash size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t`Creating account...` : t`Create account`}
        </Button>
      </form>

      <p className="text-muted-foreground mt-6 text-center text-sm">
        {t`Already have an account?`}{' '}
        <Link to="/auth/login" className="text-primary hover:underline">
          {t`Log in`}
        </Link>
      </p>
    </motion.div>
  );
};
