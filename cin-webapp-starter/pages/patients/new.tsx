import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

export default function NewPatient() {
  const [initials, setInitials] = useState('');
  const [sex, setSex] = useState<string>('M'); // simple & safe
  const [ageYears, setAgeYears] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  const save = async () => {
    setMsg(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setMsg('Please login first'); return; }
    const { error } = await supabase.from('patients').insert({
      initials,
      sex: sex || null,
      age_years: Number(ageYears)
      height_cm: height ? Number(height) : null,
      weight_kg: weight ? Number(weight) : null
    });
    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Patient</h1>
      <div style={{ display: 'grid', gap: 8, maxWidth: 360 }}>
        <input placeholder="Initials" value={initials} onChange={e => setInitials(e.target.value)} />
        <select value={sex} onChange={e => setSex(e.target.value)}>
          <option value="M">Male</option>
          <option value="F">Female</option>
          <option value="Other">Other</option>
        </select>
        <label>
  Age (years)
  <input
    type="number"
    value={ageYears}
    onChange={(e) => setAgeYears(e.target.value)}
  />
</label>
        <label>Height (cm) <input type="number" value={height} onChange={e => setHeight(e.target.value)} /></label>
        <label>Weight (kg) <input type="number" value={weight} onChange={e => setWeight(e.target.value)} /></label>
        <button onClick={save}>Save</button>
        {msg && <p>{msg}</p>}
      </div>
    </main>
  );
}
