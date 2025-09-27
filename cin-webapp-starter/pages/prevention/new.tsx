import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };
const yesno: Opt[] = [{value:'No',label:'No'},{value:'Yes',label:'Yes'}];

export default function PreventionNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  // Hydration
  const [protocol, setProtocol] = useState('Normal saline'); // NS / NaHCO3 / None / Other
  const [timing, setTiming] = useState('Pre+Post');          // Pre / Pre+Post / Post
  const [rate, setRate] = useState('');
  const [duration, setDuration] = useState('');
  const [total, setTotal] = useState('');

  // Diuretics
  const [diuretics, setDiuretics] = useState('No');
  const [diureticsNote, setDiureticsNote] = useState('');

  // NAC
  const [nac, setNac] = useState('No');
  const [nacDose, setNacDose] = useState('');
  const [nacRoute, setNacRoute] = useState('');

  // Statins
  const [statinHigh, setStatinHigh] = useState('No');
  const [statinName, setStatinName] = useState('');
  const [statinDose, setStatinDose] = useState('');

  // Vitamins/others
  const [vitC, setVitC] = useState('No');
  const [vitCDose, setVitCDose] = useState('');
  const [theo, setTheo] = useState(''); // theophylline or other

  // Strategies / withheld meds
  const [contrastMin, setContrastMin] = useState('');
  const [withheld, setWithheld] = useState('');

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

    const { error } = await supabase.from('prevention_measures').insert({
      encounter_id: encounterId,

      hydration_protocol: protocol,
      hydration_timing: timing,
      hydration_rate_ml_hr: rate ? Number(rate) : null,
      hydration_duration_hr: duration ? Number(duration) : null,
      hydration_total_ml: total ? Number(total) : null,

      diuretics_used: diuretics,
      diuretics_note: diureticsNote || null,

      nac_used: nac,
      nac_dose_mg: nacDose || null,
      nac_route: nacRoute || null,

      statin_pre_high_dose: statinHigh,
      statin_name: statinName || null,
      statin_dose_mg: statinDose || null,

      vitamin_c_used: vitC,
      vitamin_c_dose: vitCDose || null,

      theophylline_or_other: theo || null,

      contrast_minimization: contrastMin || null,
      withheld_nephrotoxics: withheld || null
    });

    if (error) setMsg(error.message); else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Prevention</h1>
      <div style={{ display:'grid', gap:8, maxWidth:680 }}>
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

        <h3>Hydration</h3>
        <label>Protocol
          <select value={protocol} onChange={e=>setProtocol(e.target.value)}>
            <option>Normal saline</option>
            <option>NaHCO3</option>
            <option>None</option>
            <option>Other</option>
          </select>
        </label>
        <label>Timing
          <select value={timing} onChange={e=>setTiming(e.target.value)}>
            <option>Pre</option>
            <option>Pre+Post</option>
            <option>Post</option>
          </select>
        </label>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
          <label>Rate (mL/h) <input type="number" value={rate} onChange={e=>setRate(e.target.value)} /></label>
          <label>Duration (h) <input type="number" value={duration} onChange={e=>setDuration(e.target.value)} /></label>
          <label>Total (mL) <input type="number" value={total} onChange={e=>setTotal(e.target.value)} /></label>
        </div>

        <h3>Diuretics</h3>
        <label>Used
          <select value={diuretics} onChange={e=>setDiuretics(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Note <input placeholder="name/dose if any" value={diureticsNote} onChange={e=>setDiureticsNote(e.target.value)} /></label>

        <h3>N-acetylcysteine (NAC)</h3>
        <label>Used
          <select value={nac} onChange={e=>setNac(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <label>Dose (mg) <input value={nacDose} onChange={e=>setNacDose(e.target.value)} /></label>
          <label>Route <input value={nacRoute} onChange={e=>setNacRoute(e.target.value)} /></label>
        </div>

        <h3>Statins</h3>
        <label>Pre high dose?
          <select value={statinHigh} onChange={e=>setStatinHigh(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <label>Name <input value={statinName} onChange={e=>setStatinName(e.target.value)} /></label>
          <label>Dose (mg) <input value={statinDose} onChange={e=>setStatinDose(e.target.value)} /></label>
        </div>

        <h3>Vitamins / Others</h3>
        <label>Vitamin C used?
          <select value={vitC} onChange={e=>setVitC(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Vitamin C dose <input value={vitCDose} onChange={e=>setVitCDose(e.target.value)} /></label>
        <label>Theophylline / Other <input placeholder="specify if used" value={theo} onChange={e=>setTheo(e.target.value)} /></label>

        <h3>Strategies</h3>
        <label>Contrast minimization strategies <input placeholder="e.g., low volume, iso-osmolar" value={contrastMin} onChange={e=>setContrastMin(e.target.value)} /></label>
        <label>Withheld nephrotoxic meds <input placeholder="e.g., NSAIDs, metformin" value={withheld} onChange={e=>setWithheld(e.target.value)} /></label>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg==='Saved' ? 'green' : 'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
