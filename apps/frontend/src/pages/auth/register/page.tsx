import { useState } from 'react';

import { t } from '@lingui/macro';
import { Link } from 'react-router';

import { Button } from '@frontend/components/Button';
import { useAuth } from '@frontend/hooks/useAuth';

export const RegisterPage = () => {
  const { register } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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

    if (password.length < 8) {
      setError(t`Password must be at least 8 characters`);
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
      window.location.href = '/dashboard/projects';
    } catch (err: any) {
      setError(err?.message || t`Registration failed`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-border rounded-lg border bg-background p-8 shadow-sm">
      <h1 className="font-display mb-6 text-center text-2xl font-bold">{t`Create account`}</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-error/10 text-error rounded-md px-4 py-3 text-sm">
            {error}
          </div>
        )}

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
            className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2"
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
            className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2"
            placeholder={t`How should we call you?`}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium">
            {t`Password`}
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2"
            placeholder={t`At least 8 characters`}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="confirmPassword" className="text-sm font-medium">
            {t`Confirm password`}
          </label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
            className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2"
            placeholder={t`Repeat your password`}
          />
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
    </div>
  );
};
