import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };

const yesno: Opt[] = [
  { value: 'No', label: 'No' },
  { value: 'Yes', label: 'Yes' }
];

const indications: Opt[] = [
  { value: 'Diagnostic CAG', label: 'Diagnostic CAG' },
  { value: 'PCI', label: 'PCI' },
  { value: 'Primary PCI', label: 'Primary PCI' },
  { value: 'CT Angio', label: 'CT Angio' },
  { value: 'Peripheral Angio', label: 'Peripheral Angio' },
  { value: 'Other', label: 'Other' }
];

const presentations: Opt[] = [
  { value: 'Asymptomatic/Stable angina', label: 'Stable angina' },
  { value: 'Unstable angina', label: 'Unstable angina' },
  { value: 'NSTEMI', label: 'NSTEMI' },
  { value: 'STEMI', label: 'STEMI' },
  { value: 'Cardiogenic shock', label: 'Cardiogenic shock' },
  { value: 'Other', label: 'Other' }
];

const killip: Opt[] = ['I','II','III','IV'].map(v=>({value:v,label:v}));
const hf: Opt[] = ['None','Mild','Moderate','Severe'].map(v=>({value:v,label:v}));
const support: Opt[] = ['None','IABP','ECMO','Impella','Other'].map(v=>({value:v,label:v}));

export default function BaselineClinicalNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  // CRF fields
  const [indication, setIndication] = useState('Diagnostic CAG');
  const [presentation, setPresentation] = useState('Asymptomatic/Stable angina');
  const [killipC, setKillipC] = useState('I');

  const [hr, setHr] = useState('');
  const [sbp, setSbp] = useState('');
  const [dbp, setDbp] = useState('');
  const [map, setMap] = useState('');
  const [spo2, setSpo2] = useState('');
  const [rr, setRr] = useState('');
  const [tempC, setTempC] = useState('');

  const [hypotension, setHypotension] = useState('No');
  const [vaso, setVaso] = useState('No');
  const [vasoNote, setVasoNote] = useState('');

  const [hfSigns, setHfSigns] = useState('None');
  const [supportDev, setSupportDev] = useState('None');

  const [msg, setMsg] = useState<string|null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase
      .from('encounters')
      .select('id, admission_date, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data, error }) => {
        if (error) setMsg(error.message);
        else setEncounters(data || []);
      });
  }, []);

  // auto-calc MAP if SBP/DBP entered (MAP = (SBP + 2*DBP) / 3)
  useEffect(() => {
    const s = Number(sbp);
    const d = Number(dbp);
    if (!isNaN(s) && !isNaN(d) && sbp !== '' && dbp !== '') {
      const m = (s + 2 * d) / 3;
      setMap(String(Math.round(m)));
    }
  }, [sbp, dbp]);

  const save = async () => {
    setMsg(null);
    if (!encounterId) { setMsg('Pick encounter'); return; }

    const { error } = await supabase.from('baseline_clinical').insert({
      encounter_id: encounterId,

      // clinical
      indication,
      clinical_presentation: presentation,
      killip: killipC,

      // vitals
      hr_bpm: hr ? Number(hr) : null,
      sbp_mmhg: sbp ? Number(sbp) : null,
      dbp_mmhg: dbp ? Number(dbp) : null,
      map_mmhg: map ? Number(map) : null,
      spo2_pct: spo2 ? Number(spo2) : null,
      resp_rate_min: rr ? Number(rr) : null,
      temperature_c: tempC ? Number(tempC) : null,

      // hemodynamics/support
      hypotension,
      vasopressors: vaso,
      vasopressor_note: vasoNote || null,
      signs_hf: hfSigns,
      baseline_support: supportDev
    });

    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Baseline Clinical</h1>
      <div style={{ display: 'grid', gap: 10, maxWidth: 640 }}>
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

        <label>Indication
          <select value={indication} onChange={e=>setIndication(e.target.value)}>
            {indications.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Presentation
          <select value={presentation} onChange={e=>setPresentation(e.target.value)}>
            {presentations.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Killip
          <select value={killipC} onChange={e=>setKillipC(e.target.value)}>
            {killip.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label>HR (bpm) <input type="number" value={hr} onChange={e=>setHr(e.target.value)} /></label>
          <label>SpO₂ (%) <input type="number" value={spo2} onChange={e=>setSpo2(e.target.value)} /></label>
          <label>SBP (mmHg) <input type="number" value={sbp} onChange={e=>setSbp(e.target.value)} /></label>
          <label>DBP (mmHg) <input type="number" value={dbp} onChange={e=>setDbp(e.target.value)} /></label>
          <label>MAP (mmHg) <input type="number" value={map} onChange={e=>setMap(e.target.value)} /></label>
          <label>RR (/min) <input type="number" value={rr} onChange={e=>setRr(e.target.value)} /></label>
          <label>Temp (°C) <input type="number" step="0.1" value={tempC} onChange={e=>setTempC(e.target.value)} /></label>
        </div>

        <label>Hypotension
          <select value={hypotension} onChange={e=>setHypotension(e.target.value)}>
            {yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Vasopressors
          <select value={vaso} onChange={e=>setVaso(e.target.value)}>
            {yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Vasopressor note
          <input placeholder="name/dose if any" value={vasoNote} onChange={e=>setVasoNote(e.target.value)} />
        </label>

        <label>HF severity
          <select value={hfSigns} onChange={e=>setHfSigns(e.target.value)}>
            {hf.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Baseline support
          <select value={supportDev} onChange={e=>setSupportDev(e.target.value)}>
            {support.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg==='Saved' ? 'green' : 'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
