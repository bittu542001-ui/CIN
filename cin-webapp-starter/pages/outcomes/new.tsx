import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };
const yesno: Opt[] = [{value:'No',label:'No'},{value:'Yes',label:'Yes'}];

export default function OutcomesNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  // CIN / renal
  const [cin, setCin] = useState('No');          // CIN 48–72h (Yes/No)
  const [scrPeak, setScrPeak] = useState('');    // mg/dL
  const [scrRisePct, setScrRisePct] = useState(''); // %
  const [dialysis, setDialysis] = useState('No');   // keep same column used earlier

  // in-hospital outcomes
  const [death, setDeath] = useState('No');
  const [mi, setMi] = useState('No');
  const [stroke, setStroke] = useState('No');
  const [hf, setHf] = useState('No');                 // acute HF
  const [arr, setArr] = useState('No');               // serious arrhythmia
  const [bleed, setBleed] = useState('No');           // major bleeding
  const [los, setLos] = useState('');                 // days

  const [msg, setMsg] = useState<string|null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase.from('encounters')
      .select('id, admission_date, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data, error }) => { if (error) setMsg(error.message); else setEncounters(data||[]); });
  }, []);

  const save = async () => {
    setMsg(null);
    if (!encounterId) { setMsg('Pick encounter'); return; }

    const { error } = await supabase.from('outcomes').insert({
      encounter_id: encounterId,
      cin_48_72h: cin,
      peak_scr_mg_dl: scrPeak ? Number(scrPeak) : null,
      scr_rise_pct: scrRisePct ? Number(scrRisePct) : null,
      dialysis: dialysis,                    // stays same as existing column
      in_hospital_death: death,
      in_hospital_mi: mi,
      stroke: stroke,
      acute_hf: hf,
      serious_arrhythmia: arr,
      major_bleeding: bleed,
      los_days: los ? Number(los) : null
    });

    if (error) setMsg(error.message); else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Outcomes</h1>
      <div style={{ display:'grid', gap:8, maxWidth:560 }}>
        <label>Encounter
          <select value={encounterId} onChange={e=>setEncounterId(e.target.value)}>
            <option value="">-- Select --</option>
            {encounters.map((e:any)=>(
              <option key={e.id} value={e.id}>
                {e.patients?.initials || 'NoInit'} — {e.admission_date || 'no date'}
              </option>
            ))}
          </select>
        </label>

        <label>CIN at 48–72h
          <select value={cin} onChange={e=>setCin(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Peak SCr (mg/dL) <input type="number" step="0.01" value={scrPeak} onChange={e=>setScrPeak(e.target.value)} /></label>
        <label>% Rise in SCr <input type="number" step="1" value={scrRisePct} onChange={e=>setScrRisePct(e.target.value)} /></label>
        <label>Dialysis
          <select value={dialysis} onChange={e=>setDialysis(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>Death
          <select value={death} onChange={e=>setDeath(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>MI
          <select value={mi} onChange={e=>setMi(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Stroke
          <select value={stroke} onChange={e=>setStroke(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Acute HF
          <select value={hf} onChange={e=>setHf(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Serious Arrhythmia
          <select value={arr} onChange={e=>setArr(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Major Bleeding
          <select value={bleed} onChange={e=>setBleed(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>Length of Stay (days) <input type="number" step="1" value={los} onChange={e=>setLos(e.target.value)} /></label>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg==='Saved' ? 'green' : 'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
