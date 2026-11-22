import { useState, type FormEvent } from 'react';
import { supabase } from '../../events/data/supabase';
import { signOut } from './useAuth';
import { ShieldCheck } from '../../shared/ui/Icons';

type Mode = 'password' | 'signup' | 'magic';

export function SignIn() {
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error: boolean; text: string } | null>(null);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMsg(null);
    try {
      if (mode === 'password') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setMsg({
          error: false,
          text: data.session
            ? 'Account created.'
            : 'Check your email to confirm the account, then sign in. An admin still has to add you as a reviewer.',
        });
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: window.location.origin, shouldCreateUser: false },
        });
        if (error) throw error;
        setMsg({ error: false, text: 'Check your email for a sign-in link.' });
      }
    } catch (e) {
      setMsg({ error: true, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="auth__title">Sign In to Review</h1>
      <p className="muted-2">Only accounts listed as reviewers can see scan events.</p>

      <div className="tabs" role="tablist" aria-label="Sign-in method">
        {(
          [
            ['password', 'Password'],
            ['magic', 'Email Link'],
            ['signup', 'Create Account'],
          ] as [Mode, string][]
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            className={mode === m ? 'tab tab--on' : 'tab'}
            onClick={() => { setMode(m); setMsg(null); }}
          >
            {label}
          </button>
        ))}
      </div>

      <form className="stack stack--sm" onSubmit={submit}>
        <label className="field">
          <span>Email</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== 'magic' && (
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={mode === 'signup' ? 8 : undefined}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Working…' : mode === 'password' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Link'}
        </button>
        {msg && (
          <p role={msg.error ? 'alert' : 'status'} className={msg.error ? 'form-msg form-msg--error' : 'form-msg'}>
            {msg.text}
          </p>
        )}
      </form>
    </AuthShell>
  );
}

export function NotReviewer({ email, error }: { email: string | undefined; error?: string }) {
  return (
    <AuthShell>
      <h1 className="auth__title">{error ? "Couldn't Check Reviewer Access" : 'Not a Reviewer Yet'}</h1>
      {error ? (
        <p className="muted-2">{error}</p>
      ) : (
        <>
          <p className="muted-2">
            You're signed in as <strong>{email}</strong>, but this account isn't on the reviewer list, so you can't
            see or decide scan events.
          </p>
          <p className="muted-2">Ask the project admin to add you, then reload this page.</p>
        </>
      )}
      <div className="row-actions">
        <button type="button" className="btn btn--outline" onClick={() => window.location.reload()}>Reload</button>
        <button type="button" className="btn btn--primary" onClick={signOut}>Sign Out</button>
      </div>
    </AuthShell>
  );
}

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="card auth__card">
        <div className="brand">
          <div className="brand__mark"><ShieldCheck /></div>
          <div className="brand__name">Injection Guard</div>
        </div>
        {children}
      </div>
    </div>
  );
}
