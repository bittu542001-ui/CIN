import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type YesNo = 'No' | 'Yes';

export default function NewOutcome() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');
  const [loading, setLoading] = useState(false);

  // fields
  const [cinESUR, setCinESUR] = useState<YesNo>('No');
  const [cinKDIGO, setCinKDIGO] = useState<YesNo>('No');
  const [dialysis, setDialysis] = useState<YesNo>('No');
  const [death, setDeath] = useState<YesNo>('No');
  const [scrPeak, setScrPeak] = useState('');
  const [scrPeakDate, setScrPeakDate] = useState('');
  const [notes, setNotes] = useState('');

  // load all encounters for the logged-in user’s patients (most people use just the latest)
  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      // pull all encounters; if you want to filter by patient first, do that on a patient page
      const { data, error } = await supabase.from('encounters').select('*').order('created_at', { ascending: false });
      if (error) alert(error.message);
      setEncounters(data ?? []);
      if ((data ?? []).length > 0) setEncounterId((data as any[])[0].id);
      setLoading(false);
    })();
  }, []);

  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  const save = async () => {
    if (!encounterId) { alert('Pick an encounter'); return; }
    const payload = {
      encounter_id: encounterId,
      cin_esur_flag: cinESUR === 'Yes',
      cin_kdigo_flag: cinKDIGO === 'Yes',
      dialysis: dialysis === 'Yes',
      death: death === 'Yes',
      scr_peak_mg_dl: num(scrPeak),
      scr_peak_date: scrPeakDate || null,
      notes: notes || null,
    };
    const { error } = await supabase.from('outcomes').upsert(payload, { onConflict: 'encounter_id' });
    if (error) alert(error.message); else alert('Saved');
  };

  return (
    <main style={{ padding: 20, maxWidth: 800 }}>
      <h1>Add Outcomes</h1>
      {loading && <p>Loading…</p>}

      <label>Encounter{' '}
        <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
          {encounters.map(e => <option key={e.id} value={e.id}>{e.id}</option>)}
        </select>
      </label>

      <div style={{ height: 12 }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>CIN (ESUR)
          <select value={cinESUR} onChange={e => setCinESUR(e.target.value as YesNo)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>CIN (KDIGO)
          <select value={cinKDIGO} onChange={e => setCinKDIGO(e.target.value as YesNo)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Dialysis
          <select value={dialysis} onChange={e => setDialysis(e.target.value as YesNo)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Death
          <select value={death} onChange={e => setDeath(e.target.value as YesNo)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Peak SCr (mg/dL)
          <input type="number" step="0.01" value={scrPeak} onChange={e => setScrPeak(e.target.value)} />
        </label>

        <label>Peak SCr date
          <input type="date" value={scrPeakDate} onChange={e => setScrPeakDate(e.target.value)} />
        </label>

        <label style={{ gridColumn: '1 / span 2' }}>Notes
          <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="optional" />
        </label>
      </div>

      <div style={{ height: 12 }} />
      <button onClick={save}>Save</button>
    </main>
  );
}
