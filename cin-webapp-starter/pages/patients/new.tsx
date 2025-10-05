// pages/patients/new.tsx
import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';

type Sex = 'M' | 'F' | 'Other';

export default function NewPatient() {
  const [initials, setInitials] = useState('');
  const [sex, setSex] = useState<Sex>('M');
  const [ageYears, setAgeYears] = useState('');   // age, not DOB
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [entryDatetime, setEntryDatetime] = useState(''); // ISO from datetime-local
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const save = async () => {
    setMsg(null);

    // Validate quick
    if (!initials.trim()) { setMsg('Please enter initials'); return; }

    const age_num = ageYears ? Number(ageYears) : null;
    const ht_num  = heightCm ? Number(heightCm) : null;
    const wt_num  = weightKg ? Number(weightKg) : null;

    if (age_num !== null && Number.isNaN(age_num)) { setMsg('Invalid age'); return; }
    if (ht_num !== null && Number.isNaN(ht_num)) { setMsg('Invalid height'); return; }
    if (wt_num !== null && Number.isNaN(wt_num)) { setMsg('Invalid weight'); return; }

    setBusy(true);

    try {
      // auth check (optional)
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { setMsg('Please login first'); setBusy(false); return; }

      // prepare payload
      const payload: any = {
        initials: initials || null,
        sex,
        age_years: age_num,
        height_cm: ht_num,
        weight_kg: wt_num,
      };

      // If user provided an entry date/time, convert to ISO and include
      if (entryDatetime) {
        // datetime-local returns "YYYY-MM-DDTHH:mm" — convert to ISO string
        const iso = new Date(entryDatetime).toISOString();
        payload.created_at = iso;
      }

      const { error } = await supabase.from('patients').insert([payload]);

      if (error) {
        setMsg(error.message);
      } else {
        router.push('/patients');
      }
    } catch (e: any) {
      setMsg(e?.message || 'Unexpected error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen flex items-start justify-center p-6 bg-gray-900 text-gray-100">
      <div className="w-full max-w-md">
        <div className="card bg-gray-800 shadow-lg p-6 rounded-lg">
          <h1 className="text-xl font-semibold mb-4">Add Patient</h1>

          <div className="space-y-3">
            <label className="block">
              <span className="text-sm text-gray-300">Initials</span>
              <input
                className="input input-bordered w-full mt-1 bg-gray-700 text-gray-100"
                value={initials}
                onChange={(e) => setInitials(e.target.value)}
                placeholder="e.g. A.B."
              />
            </label>

            <label className="block">
              <span className="text-sm text-gray-300">Sex</span>
              <select
                className="select select-bordered w-full mt-1 bg-gray-700 text-gray-100"
                value={sex}
                onChange={(e) => setSex(e.target.value as Sex)}
              >
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm text-gray-300">Age (years)</span>
              <input
                type="number"
                min={0}
                className="input input-bordered w-full mt-1 bg-gray-700 text-gray-100"
                value={ageYears}
                onChange={(e) => setAgeYears(e.target.value)}
                placeholder="e.g. 45"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm text-gray-300">Height (cm)</span>
                <input
                  type="number"
                  className="input input-bordered w-full mt-1 bg-gray-700 text-gray-100"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="e.g. 170"
                />
              </label>

              <label className="block">
                <span className="text-sm text-gray-300">Weight (kg)</span>
                <input
                  type="number"
                  className="input input-bordered w-full mt-1 bg-gray-700 text-gray-100"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="e.g. 70"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-sm text-gray-300">Entry date & time (optional)</span>
              <input
                type="datetime-local"
                className="input input-bordered w-full mt-1 bg-gray-700 text-gray-100"
                value={entryDatetime}
                onChange={(e) => setEntryDatetime(e.target.value)}
              />
              <p className="text-xs text-gray-400 mt-1">If left empty the server will set current time.</p>
            </label>

            <div className="flex items-center gap-3 mt-2">
              <button
                className={`btn btn-primary ${busy ? 'loading' : ''}`}
                onClick={save}
                disabled={busy}
              >
                Save
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => router.push('/patients')}
              >
                Cancel
              </button>
              {msg && <div className="ml-auto text-sm px-3 py-1 rounded bg-amber-200 text-amber-900">{msg}</div>}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
