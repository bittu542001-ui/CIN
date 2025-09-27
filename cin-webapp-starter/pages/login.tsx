import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string|null>(null);

  const sendMagicLink = async () => {
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined }});
    if (error) setError(error.message);
    else setSent(true);
  };

  return (
    <main>
      <h1>Login</h1>
      {sent ? (
        <p>Check your email for the magic link.</p>
      ) : (
        <>
          <input placeholder="your@email.com" value={email} onChange={e=>setEmail(e.target.value)} style={{ padding: 8, width: 280 }}/>
          <button onClick={sendMagicLink} style={{ marginLeft: 8, padding: '8px 12px' }}>Send Link</button>
          {error && <p style={{ color: 'red' }}>{error}</p>}
        </>
      )}
    </main>
  );
}
