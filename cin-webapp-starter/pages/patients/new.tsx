// cin-webapp-starter/pages/patients/new.tsx
import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';

type Sex = 'M' | 'F' | 'Other';

export default function NewPatient() {
  const [initials, setInitials] = useState('');
  const [sex, setSex] = useState<Sex>('M');
  const [ageYears, setAgeYears] = useState('');   // <- age, not DOB
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  const save = async () => {
    setMsg(null);

    // make numbers (or null if empty)
    const age_num = ageYears ? Number(ageYears) : null;
    const ht_num  = heightCm ? Number(heightCm) : null;
    const wt_num  = weightKg ? Number(weightKg) : null;

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setMsg('Please login first'); return; }

    const { error } = await supabase.from('patients').insert({
      initials: initials || null,
      sex,                      // enum: 'M' | 'F' | 'Other'
      age_years: age_num,       // <-- the new column
      height_cm: ht_num,
      weight_kg: wt_num,
    });

    if (error) setMsg(error.message);
    else router.push('/patients'); // go to list after save
  };

  return (
    <main style={{ padding: 20, maxWidth: 420 }}>
      <h1>Add Patient</h1>

      <div style={{ display: 'grid', gap: 10 }}>
        <label>
          Initials
          <input value={initials} onChange={(e) => setInitials(e.target.value)} />
        </label>

        <label>
          Sex
          <select value={sex} onChange={(e) => setSex(e.target.value as Sex)}>
            <option value="M">Male</option>
            <option value="F">Female</option>
            <option value="Other">Other</option>
          </select>
        </label>

        <label>
          Age (years)
          <input
            type="number"
            min={0}
            value={ageYears}
            onChange={(e) => setAgeYears(e.target.value)}
          />
        </label>

        <label>
          Height (cm)
          <input
            type="number"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
          />
        </label>

        <label>
          Weight (kg)
          <input
            type="number"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
          />
        </label>

        <button onClick={save}>Save</button>
        {msg && <p>{msg}</p>}
      </div>
    </main>
  );
}
