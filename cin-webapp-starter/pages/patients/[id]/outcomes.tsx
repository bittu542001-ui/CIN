import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';

type YesNo = 'No' | 'Yes';

export default function PatientOutcomes() {
  const router = useRouter();
  const { id: patientId } = router.query;

  const [loading, setLoading] = useState(false);
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  const [cinESUR, setCinESUR] = useState<YesNo>('No');
  const [cinKDIGO, setCinKDIGO] = useState<YesNo>('No');
  const [dialysis, setDialysis] = useState<YesNo>('No');
  const [death, setDeath] = useState<YesNo>('No');
  const [scrPeak, setScrPeak] = useState('');
  const [scrPeakDate, setScrPeakDate] = useState('');
  const [notes, setNotes] = useState('');

  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // load encounters for this patient (latest first)
  useEffect(() => {
    if (!patientId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', patientId);
      if (error) { alert(error.message); setLoading(false); return; }

      const list = (data ?? []).slice();
      const getTime = (e: any) =>
        new Date(e.date || e.encounter_date || e.performed_at || e.created_at || 0).getTime();
      list.sort((a, b) => getTime(b) - getTime(a));
      setEncounters(list);
      if (list.length > 0) setEncounterId(list[0].id);
      setLoading(false);
    })();
  }, [patientId]);

  // load outcomes for selected encounter (if present)
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('outcomes')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') { // ignore "no rows" error
        alert(error.message);
        setLoading(false);
        return;
      }

      setCinESUR('No'); setCinKDIGO('No'); setDialysis('No'); setDeath('No');
      setScrPeak(''); setScrPeakDate(''); setNotes('');

      if (data) {
        setCinESUR(data.cin_esur_flag ? 'Yes' as YesNo : 'No');
        setCinKDIGO(data.cin_kdigo_flag ? 'Yes' as YesNo : 'No');
        setDialysis(data.dialysis ? 'Yes' as YesNo : 'No');
        setDeath(data.death ? 'Yes' as YesNo : 'No');
        setScrPeak(data.scr_peak_mg_dl ?? '');
        // supabase may return date as string "YYYY-MM-DD"
        setScrPeakDate(data.scr_peak_date ?? '');
        setNotes(data.notes ?? '');
      }
      setLoading(false);
    })();
  }, [encounterId]);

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
      <p><a href={`/patients/${patientId}`}>&larr; Back to Patient</a></p>
      <h1>Outcomes</h1>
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
