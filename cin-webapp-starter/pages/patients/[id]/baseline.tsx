import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../../lib/supabase';

type Opt = 'Yes' | 'No';
type HFSeverity = 'None' | 'Mild' | 'Moderate' | 'Severe';
type Support = 'None' | 'O2';

const NORMAL = {
  HR: '60–100 bpm',
  SPO2: '≥95 %',
  SBP: '90–120 mmHg',
  DBP: '60–80 mmHg',
  MAP: '70–100 mmHg',
  RR: '12–20 /min',
  TEMP_F: '97.0–99.0 °F',
};

export default function BaselinePage() {
  const router = useRouter();
  const { id } = router.query; // patient id

  // encounter list + current encounter
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // clinical fields
  const [indication, setIndication] = useState('Diagnostic CAG');
  const [presentation, setPresentation] = useState('Stable angina');
  const [killip, setKillip] = useState('I');

  const [hr, setHr] = useState('');
  const [spo2, setSpo2] = useState('');
  const [sbp, setSbp] = useState('');
  const [dbp, setDbp] = useState('');
  const [rr, setRr] = useState('');
  const [tempF, setTempF] = useState(''); // Fahrenheit

  const [hypotension, setHypotension] = useState<Opt>('No');
  const [vasopressors, setVasopressors] = useState<Opt>('No');
  const [vasoNote, setVasoNote] = useState('');
  const [hfSeverity, setHfSeverity] = useState<HFSeverity>('None');
  const [support, setSupport] = useState<Support>('None');

  const [loading, setLoading] = useState(false);

  // helpers
  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // computed: MAP = (SBP + 2*DBP) / 3
  const map = useMemo(() => {
    const s = Number(sbp);
    const d = Number(dbp);
    if (Number.isFinite(s) && Number.isFinite(d)) {
      return Math.round(((s + 2 * d) / 3) * 10) / 10;
    }
    return '';
  }, [sbp, dbp]);

  // ---- load encounters for patient (be robust to missing date columns)
  useEffect(() => {
    if (!id) return;

    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', id);

      if (error) {
        alert(error.message);
        setLoading(false);
        return;
      }

      // sort by any date-like column we can find (desc)
      const getTime = (e: any) =>
        new Date(
          e.date ||
            e.encounter_date ||
            e.performed_at ||
            e.created_at ||
            0
        ).getTime();

      const list = (data ?? []).sort((a, b) => getTime(b) - getTime(a));
      setEncounters(list);
      if (list.length > 0) setEncounterId(list[0].id);
      setLoading(false);
    })();
  }, [id]);

  // ---- load existing baseline row whenever encounter changes
  useEffect(() => {
    if (!encounterId) return;

    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('baseline_clinical')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      if (error && (error as any).code !== 'PGRST116') {
        // ignore "no rows" error (PGRST116)
        alert(error.message);
        setLoading(false);
        return;
      }

      if (data) {
        setIndication(data.indication ?? 'Diagnostic CAG');
        setPresentation(data.presentation ?? 'Stable angina');
        setKillip(data.killip ?? 'I');

        setHr(data.hr_bpm ?? '');
        setSpo2(data.spo2_pct ?? '');
        setSbp(data.sbp_mmhg ?? '');
        setDbp(data.dbp_mmhg ?? '');
        setRr(data.rr_min ?? '');
        setTempF(data.temp_f ?? '');

        setHypotension((data.hypotension as Opt) ?? 'No');
        setVasopressors((data.vasopressors as Opt) ?? 'No');
        setVasoNote(data.vaso_note ?? '');
        setHfSeverity((data.hf_severity as HFSeverity) ?? 'None');
        setSupport((data.baseline_support as Support) ?? 'None');
      }
      setLoading(false);
    })();
  }, [encounterId]);

  // ---- save
  const save = async () => {
    if (!encounterId) {
      alert('Please choose an encounter');
      return;
    }
    setLoading(true);

    const { error } = await supabase
      .from('baseline_clinical')
      .upsert(
        {
          encounter_id: encounterId,
          indication,
          presentation,
          killip,
          hr_bpm: num(hr),
          spo2_pct: num(spo2),
          sbp_mmhg: num(sbp),
          dbp_mmhg: num(dbp),
          map_mmhg: map === '' ? null : Number(map),
          rr_min: num(rr),
          temp_f: num(tempF),
          hypotension,
          vasopressors,
          vaso_note: vasoNote || null,
          hf_severity: hfSeverity,
          baseline_support: support,
        },
        { onConflict: 'encounter_id' }
      );

    setLoading(false);
    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main style={{ padding: 20 }}>
      <p><a href={`/patients/${id}`}>&lt; Back to Patient</a></p>
      <h1>Baseline</h1>

      {/* Encounter picker */}
      <label>Encounter{' '}
        <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
          {encounters.map(e => (
            <option key={e.id} value={e.id}>
              {e.id}
            </option>
          ))}
        </select>
      </label>

      <div style={{ height: 12 }} />

      {/* Indication / Presentation / Killip */}
      <label>Indication{' '}
        <select value={indication} onChange={e => setIndication(e.target.value)}>
          <option>Diagnostic CAG</option>
          <option>PCI</option>
          <option>CT Angio</option>
          <option>Peripheral Angio</option>
          <option>Other</option>
        </select>
      </label>

      <label>Presentation{' '}
        <select value={presentation} onChange={e => setPresentation(e.target.value)}>
          <option>Stable angina</option>
          <option>Unstable angina</option>
          <option>NSTEMI</option>
          <option>STEMI</option>
          <option>Other</option>
        </select>
      </label>

      <label>Killip{' '}
        <select value={killip} onChange={e => setKillip(e.target.value)}>
          <option>I</option><option>II</option><option>III</option><option>IV</option>
        </select>
      </label>

      <div style={{ height: 12 }} />

      {/* Vitals with normal text */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 700 }}>
        <label>HR (bpm) <small style={{ color: '#666' }}>Norm {NORMAL.HR}</small>
          <input type="number" value={hr} onChange={e => setHr(e.target.value)} />
        </label>

        <label>SpO₂ (%) <small style={{ color: '#666' }}>Norm {NORMAL.SPO2}</small>
          <input type="number" value={spo2} onChange={e => setSpo2(e.target.value)} />
        </label>

        <label>SBP (mmHg) <small style={{ color: '#666' }}>Norm {NORMAL.SBP}</small>
          <input type="number" value={sbp} onChange={e => setSbp(e.target.value)} />
        </label>

        <label>DBP (mmHg) <small style={{ color: '#666' }}>Norm {NORMAL.DBP}</small>
          <input type="number" value={dbp} onChange={e => setDbp(e.target.value)} />
        </label>

        <label>MAP (mmHg) <small style={{ color: '#666' }}>Norm {NORMAL.MAP}</small>
          <input type="number" value={String(map)} readOnly />
        </label>

        <label>RR (/min) <small style={{ color: '#666' }}>Norm {NORMAL.RR}</small>
          <input type="number" value={rr} onChange={e => setRr(e.target.value)} />
        </label>

        <label>Temp (°F) <small style={{ color: '#666' }}>Norm {NORMAL.TEMP_F}</small>
          <input type="number" step="0.1" value={tempF} onChange={e => setTempF(e.target.value)} />
        </label>
      </div>

      <div style={{ height: 12 }} />

      <label>Hypotension{' '}
        <select value={hypotension} onChange={e => setHypotension(e.target.value as Opt)}>
          <option>No</option><option>Yes</option>
        </select>
      </label>

      <label>Vasopressors{' '}
        <select value={vasopressors} onChange={e => setVasopressors(e.target.value as Opt)}>
          <option>No</option><option>Yes</option>
        </select>
      </label>

      <label>Vasopressor note
        <input value={vasoNote} onChange={e => setVasoNote(e.target.value)} />
      </label>

      <label>HF severity{' '}
        <select value={hfSeverity} onChange={e => setHfSeverity(e.target.value as HFSeverity)}>
          <option>None</option><option>Mild</option><option>Moderate</option><option>Severe</option>
        </select>
      </label>

      <label>Baseline support{' '}
        <select value={support} onChange={e => setSupport(e.target.value as Support)}>
          <option>None</option><option>O2</option>
        </select>
      </label>

      <div style={{ height: 16 }} />
      <button disabled={loading} onClick={save}>{loading ? 'Saving…' : 'Save'}</button>
    </main>
  );
}
