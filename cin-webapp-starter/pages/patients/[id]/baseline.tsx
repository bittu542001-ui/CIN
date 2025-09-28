import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../../lib/supabase';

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

const NORMAL = {
  HR: '60–100 bpm',
  SpO2: '≥ 95 %',
  SBP: '90–120 mmHg',
  DBP: '60–80 mmHg',
  MAP: 'Calculated automatically',
  RR: '12–20 /min',
  TEMP: '97–99 °F'
};

export default function PatientBaseline() {
  const router = useRouter();
  const { id } = router.query;

  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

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

  // auto calculate MAP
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
    if (!id) return;
    (async () => {
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', id)
        .order('created_at', { ascending: false });

      if (!error) {
        setEncounters(data ?? []);
        if ((data ?? []).length) setEncounterId(String(data![0].id));
      }
    })();
  }, [id]);

  // load baseline row
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      const { data, error } = await supabase
        .from('baseline_clinical')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      if (!error && data) {
        setKillip((data.killip ?? 'I') as Killip);
        setHr(data.hr_bpm ?? '');
        setSpo2(data.spo2_pct ?? '');
        setSbp(data.sbp_mmhg ?? '');
        setDbp(data.dbp_mmhg ?? '');
        setRr(data.resp_rate_min ?? '');
        setTempF(data.temp_f ?? '');
        setHypotension((data.hypotension ? 'Yes' : 'No') as Opt);
        setVasopressors((data.vasopressors ? 'Yes' : 'No') as Opt);
        setVasoNote(data.vasopressor_note ?? '');
        setHfSeverity((data.hf_severity ?? 'None') as HFSeverity);
        setSupport((data.baseline_support ?? 'None') as Support);
      } else {
        setKillip('I'); setHr(''); setSpo2(''); setSbp(''); setDbp('');
        setRr(''); setTempF(''); setHypotension('No'); setVasopressors('No');
        setVasoNote(''); setHfSeverity('None'); setSupport('None');
      }
    })();
  }, [encounterId]);

  const save = async () => {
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

    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main style={{ padding: 20 }}>
      <p><a href={`/patients/${id}`}>← Back to Patient</a></p>
      <h1>Baseline</h1>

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
          <input value={vasoNote} onChange={e=>setVasoNote(e.target.value)} />
        </label>

        <label>HF severity{' '}
          <select value={hfSeverity} onChange={e=>setHfSeverity(e.target.value as HFSeverity)}>
            <option>None</option><option>Mild</option><option>Moderate</option><option>Severe</option>
          </select>
        </label>

        <label>Baseline support{' '}
          <select value={support} onChange={e=>setSupport(e.target.value as Support)}>
            <option>None</option><option>O2</option
    </main>
);                                         
                                             
