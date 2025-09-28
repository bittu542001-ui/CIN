import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';

function Norm({ text }: { text: string }) {
  return (
    <span style={{
      marginLeft: 8, fontSize: 12, padding: '2px 6px',
      borderRadius: 12, background: '#eef6ff', color: '#246'
    }}>
      {text}
    </span>
  );
}

type Opt = 'Yes' | 'No';
type Killip = 'I' | 'II' | 'III' | 'IV';
type HFSeverity = 'None' | 'Mild' | 'Moderate' | 'Severe';
type Support = 'None' | 'O2' | 'NIV' | 'Invasive ventilation';

export default function NewBaseline() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // encounter picker
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // form fields
  const [killip, setKillip] = useState<Killip>('I');
  const [hr, setHr] = useState('');
  const [spo2, setSpo2] = useState('');
  const [sbp, setSbp] = useState('');
  const [dbp, setDbp] = useState('');
  const [map, setMap] = useState('');
  const [rr, setRr] = useState('');
  const [tempF, setTempF] = useState('');
  const [hypotension, setHypotension] = useState<Opt>('No');
  const [vasopressors, setVasopressors] = useState<Opt>('No');
  const [vasoNote, setVasoNote] = useState('');
  const [hfSeverity, setHfSeverity] = useState<HFSeverity>('None');
  const [support, setSupport] = useState<Support>('None');

  // normal ranges (Fahrenheit + MAP auto)
  const NORMAL = {
    HR: '60–100 bpm',
    SpO2: '≥ 95 %',
    SBP: '90–120 mmHg',
    DBP: '60–80 mmHg',
    MAP: 'Calculated automatically',
    RR: '12–20 /min',
    TEMP: '97–99 °F'
  };

  // calculate MAP automatically
  useEffect(() => {
    if (sbp && dbp) {
      const numS = Number(sbp), numD = Number(dbp);
      const m = (numD + (numS - numD) / 3).toFixed(1);
      setMap(m);
    } else {
      setMap('');
    }
  }, [sbp, dbp]);

  // load encounters
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error) {
        setEncounters(data ?? []);
        if ((data ?? []).length) setEncounterId(String(data![0].id));
      }
    })();
  }, []);

  const save = async () => {
    if (!encounterId) { alert('Pick encounter'); return; }
    setLoading(true);
    const num = (v: string) => (v.trim() === '' ? null : Number(v));

    const { error } = await supabase.from('baseline_clinical').upsert({
      encounter_id: Number(encounterId),
      killip,
      hr_bpm: num(hr),
      spo2_pct: num(spo2),
      sbp_mmhg: num(sbp),
      dbp_mmhg: num(dbp),
      map_mmhg: num(map),
      resp_rate_min: num(rr),
      temp_f: num(tempF),
      hypotension: hypotension === 'Yes',
      vasopressors: vasopressors === 'Yes',
      vasopressor_note: vasoNote || null,
      hf_severity: hfSeverity,
      baseline_support: support
    }, { onConflict: 'encounter_id' });

    setLoading(false);
    if (error) alert(error.message);
    else router.push('/'); // back home
  };

  return (
    <main style={{ padding: 20 }}>
      <h1>Add Baseline Clinical</h1>

      <label>Encounter{' '}
        <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
          {encounters.map(e => (
            <option key={e.id} value={e.id}>
              {`A — ${new Date(e.created_at ?? e.encounter_date ?? e.performed_at ?? e.id).toISOString().slice(0,10)}`}
            </option>
          ))}
        </select>
      </label>

      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: '1fr 1fr', maxWidth: 780, marginTop: 14 }}>
        <label>Killip{' '}
          <select value={killip} onChange={e => setKillip(e.target.value as Killip)}>
            {(['I','II','III','IV'] as Killip[]).map(k => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>

        <label>SpO₂ (%)<Norm text={NORMAL.SpO2} />
          <input type="number" value={spo2} onChange={e=>setSpo2(e.target.value)} />
        </label>

        <label>HR (bpm)<Norm text={NORMAL.HR} />
          <input type="number" value={hr} onChange={e=>setHr(e.target.value)} />
        </label>

        <label>DBP (mmHg)<Norm text={NORMAL.DBP} />
          <input type="number" value={dbp} onChange={e=>setDbp(e.target.value)} />
        </label>

        <label>SBP (mmHg)<Norm text={NORMAL.SBP} />
          <input type="number" value={sbp} onChange={e=>setSbp(e.target.value)} />
        </label>

        <label>MAP (mmHg)<Norm text={NORMAL.MAP} />
          <input type="number" value={map} readOnly />
        </label>

        <label>RR (/min)<Norm text={NORMAL.RR} />
          <input type="number" value={rr} onChange={e=>setRr(e.target.value)} />
        </label>

        <label>Temp (°F)<Norm text={NORMAL.TEMP} />
          <input type="number" step="0.1" value={tempF} onChange={e=>setTempF(e.target.value)} />
        </label>

        <label>Hypotension{' '}
          <select value={hypotension} onChange={e=>setHypotension(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Vasopressors{' '}
          <select value={vasopressors} onChange={e=>setVasopressors(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Vasopressor note
          <input value={vasoNote} onChange={e=>setVasoNote(e.target.value)} placeholder="name/dose if any" />
        </label>

        <label>HF severity{' '}
          <select value={hfSeverity} onChange={e=>setHfSeverity(e.target.value as HFSeverity)}>
            <option>None</option><option>Mild</option><option>Moderate</option><option>Severe</option>
          </select>
        </label>

        <label>Baseline support{' '}
          <select value={support} onChange={e=>setSupport(e.target.value as Support)}>
            <option>None</option><option>O2</option><option>NIV</option><option>Invasive ventilation</option>
          </select>
        </label>
      </div>

      <div style={{ marginTop: 16 }}>
        <button disabled={loading} onClick={save}>{loading ? 'Saving…' : 'Save'}</button>
      </div>
    </main>
  );
}
