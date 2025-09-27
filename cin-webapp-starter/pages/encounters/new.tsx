import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

export default function NewEncounter() {
  const [patients, setPatients] = useState<any[]>([]);
  const [patientId, setPatientId] = useState('');
  const [admission, setAdmission] = useState('');
  const [discharge, setDischarge] = useState('');
  const [los, setLos] = useState('');
  const [msg, setMsg] = useState<string|null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase.from('patients').select('id, initials, dob').then(({ data, error })=>{
      if (error) setMsg(error.message); else setPatients(data||[]);
    });
  }, []);

  const save = async () => {
    setMsg(null);
    const { error } = await supabase.from('encounters').insert({
      patient_id: patientId || null,
      admission_date: admission || null,
      discharge_date: discharge || null,
      los_days: los ? Number(los) : null
    });
    if (error) setMsg(error.message); else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Encounter</h1>
      <div style={{ display: 'grid', gap: 8, maxWidth: 480 }}>
        <label>Patient
          <select value={patientId} onChange={e=>setPatientId(e.target.value)}>
            <option value="">-- Select --</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.initials} ({p.dob})</option>)}
          </select>
        </label>
        <label>Admission <input type="date" value={admission} onChange={e=>setAdmission(e.target.value)} /></label>
        <label>Discharge <input type="date" value={discharge} onChange={e=>setDischarge(e.target.value)} /></label>
        <label>LOS (days) <input type="number" value={los} onChange={e=>setLos(e.target.value)} /></label>
        <button onClick={save}>Save</button>
        {msg && <p>{msg}</p>}
      </div>
    </main>
  );
}
