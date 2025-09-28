import { useRouter } from 'next/router';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';

// ----- options (tweak to match your CRF drop-downs) -----
const yesNo = [
  { value: 'No',  label: 'No'  },
  { value: 'Yes', label: 'Yes' },
];

const indications = [
  { value: 'Diagnostic CAG', label: 'Diagnostic CAG' },
  { value: 'PCI',            label: 'PCI' },
  { value: 'Primary PCI',    label: 'Primary PCI' },
  { value: 'Other',          label: 'Other' },
];

const presentations = [
  { value: 'Stable angina', label: 'Stable angina' },
  { value: 'Unstable angina', label: 'Unstable angina' },
  { value: 'NSTEMI', label: 'NSTEMI' },
  { value: 'STEMI',  label: 'STEMI' },
  { value: 'Asymptomatic', label: 'Asymptomatic' },
];

const killip = [
  { value: 'I', label: 'I' },
  { value: 'II', label: 'II' },
  { value: 'III', label: 'III' },
  { value: 'IV', label: 'IV' },
];

const hfSeverity = [
  { value: 'None', label: 'None' },
  { value: 'Mild', label: 'Mild' },
  { value: 'Moderate', label: 'Moderate' },
  { value: 'Severe', label: 'Severe' },
];

const baselineSupport = [
  { value: 'None', label: 'None' },
  { value: 'Oxygen', label: 'Oxygen' },
  { value: 'NIV', label: 'Non-invasive ventilation' },
  { value: 'Ventilator', label: 'Ventilator' },
];

// helper for number inputs
function num(v: string) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

export default function BaselineByPatient() {
  const router = useRouter();
  const { id } = router.query; // patient_id

  // encounters for this patient
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // baseline row for selected encounter
  const [row, setRow] = useState<any>(null);
  const [loadingEnc, setLoadingEnc] = useState(true);
  const [loadingRow, setLoadingRow] = useState(false);
  const [saving, setSaving] = useState(false);

  // 1) load encounters for this patient
  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoadingEnc(true);
      const { data, error } = await supabase
        .from('encounters')
        .select('id, enc_date, enc_type')
        .eq('patient_id', id)
        .order('enc_date', { ascending: false });
      if (error) { alert(error.message); return; }
      setEncounters(data || []);
      // preselect most recent encounter
      if ((data || []).length && !encounterId) setEncounterId((data![0] as any).id);
      setLoadingEnc(false);
    })();
  }, [id]);

  // 2) load baseline for selected encounter
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      setLoadingRow(true);
      const { data, error } = await supabase
        .from('baseline')
        .select('*')
        .eq('encounter_id', encounterId)
        .limit(1)
        .maybeSingle();
      if (error) { alert(error.message); return; }
      setRow(data ?? { patient_id: id, encounter_id: encounterId });
      setLoadingRow(false);
    })();
  }, [encounterId, id]);

  function set(name: string, value: any) {
    setRow((r:any) => ({ ...r, [name]: value }));
  }

  async function save() {
    if (!encounterId) { alert('Please select encounter'); return; }
    setSaving(true);
    // upsert by encounter_id keeps one baseline row per encounter
    const { data, error } = await supabase
      .from('baseline')
      .upsert({ ...row, patient_id: id, encounter_id: encounterId }, { onConflict: 'encounter_id' })
      .select()
      .single();
    setSaving(false);
    if (error) { alert(error.message); return; }
    setRow(data);
    alert('Saved!');
  }

  if (loadingEnc) return <main style={{padding:20}}><p>Loading…</p></main>;

  return (
    <main style={{ padding: 20, maxWidth: 900 }}>
      <h1>Baseline — Patient {id}</h1>
      <div style={{ marginBottom: 12 }}>
        <Link href={`/patients/${id}`}>← Back to Patient</Link>
      </div>

      {/* encounter picker */}
      <div style={{margin:'8px 0'}}>
        <label>Encounter&nbsp;</label>
        <select value={encounterId} onChange={e=>setEncounterId(e.target.value)}>
          <option value="">-- Select --</option>
          {encounters.map(e => (
            <option key={e.id} value={e.id}>
              {e.enc_date ?? '—'} {e.enc_type ? `(${e.enc_type})` : ''}
            </option>
          ))}
        </select>
        &nbsp;&nbsp;
        <Link href="/encounters/new">+ Add Encounter</Link>
      </div>

      {loadingRow ? <p>Loading baseline…</p> : row && (
        <form onSubmit={e=>{e.preventDefault(); save();}}>
          <div style={{display:'grid', gridTemplateColumns:'repeat(2, minmax(280px, 1fr))', gap:'12px'}}>
            {/* Indication */}
            <label>Indication
              <select value={row.indication ?? ''} onChange={e=>set('indication', e.target.value)}>
                {indications.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            {/* Presentation */}
            <label>Presentation
              <select value={row.presentation ?? ''} onChange={e=>set('presentation', e.target.value)}>
                {presentations.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            {/* Killip */}
            <label>Killip
              <select value={row.killip ?? ''} onChange={e=>set('killip', e.target.value)}>
                {killip.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            {/* vitals */}
            <label>HR (bpm)
              <input type="number" value={row.hr_bpm ?? ''} onChange={e=>set('hr_bpm', num(e.target.value))} />
            </label>
            <label>SBP (mmHg)
              <input type="number" value={row.sbp_mmhg ?? ''} onChange={e=>set('sbp_mmhg', num(e.target.value))} />
            </label>
            <label>DBP (mmHg)
              <input type="number" value={row.dbp_mmhg ?? ''} onChange={e=>set('dbp_mmhg', num(e.target.value))} />
            </label>
            <label>MAP (mmHg)
              <input type="number" value={row.map_mmhg ?? ''} onChange={e=>set('map_mmhg', num(e.target.value))} />
            </label>
            <label>RR (/min)
              <input type="number" value={row.rr_per_min ?? ''} onChange={e=>set('rr_per_min', num(e.target.value))} />
            </label>
            <label>Temp (°C)
              <input type="number" step="0.1" value={row.temp_c ?? ''} onChange={e=>set('temp_c', num(e.target.value))} />
            </label>
            <label>SpO₂ (%)
              <input type="number" step="0.1" value={row.spo2_pct ?? ''} onChange={e=>set('spo2_pct', num(e.target.value))} />
            </label>

            {/* hypotension / vasopressors */}
            <label>Hypotension
              <select value={row.hypotension ?? 'No'} onChange={e=>set('hypotension', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label>Vasopressors
              <select value={row.vasopressors ?? 'No'} onChange={e=>set('vasopressors', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label>Vasopressor note
              <input value={row.vasopressor_note ?? ''} onChange={e=>set('vasopressor_note', e.target.value)} />
            </label>

            {/* HF severity / baseline support */}
            <label>HF severity
              <select value={row.hf_severity ?? 'None'} onChange={e=>set('hf_severity', e.target.value)}>
                {hfSeverity.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label>Baseline support
              <select value={row.baseline_support ?? 'None'} onChange={e=>set('baseline_support', e.target.value)}>
                {baselineSupport.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          </div>

          <div style={{marginTop:16}}>
            <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      )}
    </main>
  );
}
