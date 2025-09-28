import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Home() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => { sub.subscription.unsubscribe(); };
  }, []);

  return (
    <main>
      <h1>CIN Risk Study – App</h1>
      {!user ? (
        <>
          <p>Please <Link href="/login">log in</Link> to continue.</p>
        </>
      ) : (
        <>
          <p>Signed in as <b>{user.email}</b></p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
            <Link href="/patients/new">➕ Add Patient</Link>
            <Link href="/encounters/new">➕ Add Encounter</Link>
            <Link href="/dashboard">📊 Dashboard</Link>
            <Link href="/baseline/new">📝 Add Baseline Clinical</Link>
            <Link href="/history/new">🧾 Add History & Risk</Link>
            <Link href="/procedures/new">🛠️ Add Procedure</Link>
            <Link href="/labs/new">🧪 Add Labs</Link>
            <Link href="/outcomes/new">✅ Add Outcomes</Link>
            <Link href="/prevention/new">🛡️ Add Prevention</Link>
            <Link href="/scores/new">📊 Add Scores</Link>
            <Link href="/formulas">🧮 Auto Formulas</Link>
            <Link href="/patients">👀 View Patients</Link>




            <a href="#" onClick={async (e)=>{e.preventDefault(); await supabase.auth.signOut(); location.reload();}}>Sign out</a>
          </div>
        </>
      )}
    </main>
  );
}
