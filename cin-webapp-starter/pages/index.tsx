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
  <main className="max-w-5xl mx-auto p-6">
    <h1 className="text-3xl font-bold mb-6">CIN Risk Study – App</h1>

    {!user ? (
      <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-6" role="alert">
        <p>
          ⚠️ Please <Link href="/login" className="text-blue-600 underline">log in</Link> to continue.
        </p>
      </div>
    ) : (
      <>
        <p className="mb-4">Signed in as <b>{user.email}</b></p>

        {/* Grid layout for navigation buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          <Link href="/patients/new" className="block bg-blue-600 text-white text-center py-2 rounded shadow hover:bg-blue-700">
            ➕ Add Patient
          </Link>
          <Link href="/encounters/new" className="block bg-indigo-600 text-white text-center py-2 rounded shadow hover:bg-indigo-700">
            ➕ Add Encounter
          </Link>
          <Link href="/dashboard" className="block bg-green-600 text-white text-center py-2 rounded shadow hover:bg-green-700">
            📊 Dashboard
          </Link>
          <Link href="/baseline/new" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            📝 Add Baseline Clinical
          </Link>
          <Link href="/history/new" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            🧾 Add History & Risk
          </Link>
          <Link href="/procedures/new" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            🛠️ Add Procedure
          </Link>
          <Link href="/labs/new" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            🧪 Add Labs
          </Link>
          <Link href="/outcomes/new" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            ✅ Add Outcomes
          </Link>
          <Link href="/prevention/new" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            🛡️ Add Prevention
          </Link>
          <Link href="/scores/new" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            📊 Add Scores
          </Link>
          <Link href="/formulas" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            🧮 Auto Formulas
          </Link>
          <Link href="/patients" className="block bg-gray-100 text-gray-800 text-center py-2 rounded border hover:bg-gray-200">
            👀 View Patients
          </Link>
          <Link href="/export" className="block bg-gray-100 text-center rounded-lg py-3 hover:bg-blue-100 transition">
  📤 Export Data
</Link>

          {/* Sign out button */}
          <button
            onClick={async (e) => { e.preventDefault(); await supabase.auth.signOut(); location.reload(); }}
            className="col-span-full sm:col-span-2 bg-red-600 text-white py-2 rounded shadow hover:bg-red-700"
          >
            🚪 Sign out
          </button>
        </div>
      </>
    )}
  </main>
);
}
