import { useState } from 'react';

import { t } from '@lingui/macro';
import { WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router';

import { Button } from '@frontend/components/Button';
import { useAuth } from '@frontend/hooks/useAuth';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

export const LoginPage = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username, password);
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err?.message || t`Invalid username or password`);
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
      <h1 className="font-display mb-6 text-center text-2xl font-bold">{t`Log in`}</h1>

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
            placeholder={t`Enter your username`}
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
            autoComplete="current-password"
            required
            className={inputClass}
            placeholder={t`Enter your password`}
          />
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t`Logging in...` : t`Log in`}
        </Button>
      </form>

      <p className="text-muted-foreground mt-6 text-center text-sm">
        {t`Don't have an account?`}{' '}
        <Link to="/auth/register" className="text-primary hover:underline">
          {t`Register`}
        </Link>
      </p>
    </motion.div>
  );
};
