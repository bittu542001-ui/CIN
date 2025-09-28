import { useRouter } from 'next/router';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase';

type Sex = 'M' | 'F' | 'Other' | null;
type Opt = 'Normal' | 'Oliguria' | 'Anuria';

function Norm({ text }: { text: string }) {
  return <small style={{ color: '#666', marginLeft: 8 }}>Norm {text}</small>;
}

export default function PatientLabs() {
  const router = useRouter();
  const { id: patientId } = router.query;

  const [loading, setLoading] = useState(false);

  // patient context (for sex/age-aware normal ranges)
  const [patient, setPatient] = useState<{ sex: Sex; age_years: number | null } | null>(null);

  // encounter picker
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // -------- vitals
  const [sbp, setSbp] = useState('');      // mmHg
  const [dbp, setDbp] = useState('');      // mmHg
  const [hr, setHr] = useState('');        // /min
  const [rr, setRr] = useState('');        // /min
  const [tempC, setTempC] = useState('');  // °C
  const [spo2, setSpo2] = useState('');    // %

  // -------- renal & electrolytes
  const [scrBase, setScrBase] = useState(''); // mg/dL
  const [egfr, setEgfr] = useState('');       // mL/min/1.73m2
  const [bun, setBun] = useState('');         // mg/dL
  const [na, setNa] = useState('');
  const [k, setK] = useState('');
  const [hco3, setHco3] = useState('');
  const [cl, setCl] = useState('');
  const [ca, setCa] = useState('');           // mmol/L
  const [mg, setMg] = useState('');           // mmol/L
  const [phos, setPhos] = useState('');       // mmol/L

  // -------- heme & others
  const [hb, setHb] = useState('');         // g/dL
  const [hct, setHct] = useState('');       // %
  const [wbc, setWbc] = useState('');       // 10^3/µL
  const [plt, setPlt] = useState('');       // 10^3/µL
  const [albumin, setAlbumin] = useState(''); // g/dL
  const [gluF, setGluF] = useState('');     // mg/dL
  const [gluR, setGluR] = useState('');     // mg/dL
  const [crp, setCrp] = useState('');       // mg/L

  // -------- urine & serial SCr
  const [urine24, setUrine24] = useState(''); // mL
  const [urineCat, setUrineCat] = useState<Opt>('Normal');

  const [scr24, setScr24] = useState('');
  const [scr48, setScr48] = useState('');
  const [scr72, setScr72] = useState('');

  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // ---------- load patient
  useEffect(() => {
    if (!patientId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('patients')
        .select('sex, age_years')
        .eq('id', patientId)
        .maybeSingle();
      if (error) alert(error.message);
      setPatient(data ?? null);
      setLoading(false);
    })();
  }, [patientId]);

  // ---------- load encounters for this patient (latest first)
  useEffect(() => {
    if (!patientId) return;
    (async () => {
      setLoading(true);

      // get all columns to avoid missing-column errors
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', patientId);

      if (error) { alert(error.message); setLoading(false); return; }

      const list = (data ?? []).slice();

      // sort by any date-like field we might have
      const getTime = (e: any) =>
        new Date(
          e.date || e.encounter_date || e.performed_at || e.created_at || 0
        ).getTime();

      list.sort((a, b) => getTime(b) - getTime(a));
      setEncounters(list);
      if (list.length > 0) setEncounterId(list[0].id);

      setLoading(false);
    })();
  }, [patientId]);

  // ---------- load existing labs row for selected encounter
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('labs')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') { // ignore "no rows" code
        alert(error.message);
        setLoading(false);
        return;
      }

      // clear first
      setSbp(''); setDbp(''); setHr(''); setRr(''); setTempC(''); setSpo2('');
      setScrBase(''); setEgfr(''); setBun('');
      setNa(''); setK(''); setHco3(''); setCl(''); setCa(''); setMg(''); setPhos('');
      setHb(''); setHct(''); setWbc(''); setPlt(''); setAlbumin(''); setGluF(''); setGluR(''); setCrp('');
      setUrine24(''); setUrineCat('Normal'); setScr24(''); setScr48(''); setScr72('');

      if (data) {
        setSbp(data.sbp_mmHg ?? '');
        setDbp(data.dbp_mmHg ?? '');
        setHr(data.hr_min ?? '');
        setRr(data.rr_min ?? '');
        setTempC(data.temp_c ?? '');
        setSpo2(data.spo2_pct ?? '');

        setScrBase(data.scr_baseline_mg_dl ?? '');
        setEgfr(data.egfr ?? '');
        setBun(data.bun_mg_dl ?? '');
        setNa(data.na_mmol_l ?? '');
        setK(data.k_mmol_l ?? '');
        setHco3(data.hco3_mmol_l ?? '');
        setCl(data.cl_mmol_l ?? '');
        setCa(data.ca_mmol_l ?? '');
        setMg(data.mg_mmol_l ?? '');
        setPhos(data.phosphate_mmol_l ?? '');

        setHb(data.hb_g_dl ?? '');
        setHct(data.hct_pct ?? '');
        setWbc(data.wbc_10e3_uL ?? '');
        setPlt(data.platelets_10e3_uL ?? '');
        setAlbumin(data.albumin_g_dl ?? '');
        setGluF(data.glucose_fasting_mg_dl ?? '');
        setGluR(data.glucose_random_mg_dl ?? '');
        setCrp(data.crp_mg_l ?? '');

        setUrine24(data.urine_output_24h_ml ?? '');
        setUrineCat((data.urine_category as Opt) ?? 'Normal');

        setScr24(data.scr_24h_mg_dl ?? '');
        setScr48(data.scr_48h_mg_dl ?? '');
        setScr72(data.scr_72h_mg_dl ?? '');
      }
      setLoading(false);
    })();
  }, [encounterId]);

  // ---------- normal ranges (sex/age-aware)
  const norms = useMemo(() => {
    const sex = (patient?.sex ?? null) as Sex;
    const age = patient?.age_years ?? null;
    const adult = (age ?? 18) >= 18;
    const male = sex === 'M';
    const female = sex === 'F';

    const HR = adult ? '60–100 /min' : 'age-dependent';
    const RR = adult ? '12–20 /min' : 'age-dependent';
    const TEMP = '36.1–37.2 °C';
    const HB = adult
      ? male ? '13.5–17.5 g/dL' : female ? '12.0–16.0 g/dL' : '12.0–17.5 g/dL'
      : '11–16 g/dL (age-dependent)';
    const HCT = adult
      ? male ? '41–53 %' : female ? '36–46 %' : '36–53 %'
      : '33–45 % (age-dependent)';
    const SCr = adult
      ? female ? '≈0.5–1.1 mg/dL' : male ? '≈0.7–1.3 mg/dL' : '≈0.6–1.3 mg/dL'
      : '≈0.3–1.0 mg/dL (age-dependent)';

    return {
      SBP: '90–120 mmHg',
      DBP: '60–80 mmHg',
      HR, RR, TEMP,
      SpO2: '≥94 % (room air)',
      SCr,
      eGFR: '≥60 mL/min/1.73m²',
      BUN: '7–20 mg/dL',
      Na: '135–145 mmol/L',
      K: '3.5–5.0 mmol/L',
      HCO3: '22–28 mmol/L',
      Cl: '98–106 mmol/L',
      Ca: '2.1–2.6 mmol/L',
      Mg: '0.70–1.05 mmol/L',
      Phos: '0.81–1.45 mmol/L',
      Hb: HB,
      Hct: HCT,
      WBC: '4.0–11.0 ×10³/µL',
      Plt: '150–450 ×10³/µL',
      Alb: '3.5–5.0 g/dL',
      GluF: '70–99 mg/dL',
      GluR: '< 140 mg/dL (random)',
      CRP: '< 5 mg/L',
      Urine24: adult ? '≈1500 mL/day' : 'age-dependent',
    };
  }, [patient]);

  const save = async () => {
    if (!encounterId) { alert('Pick an encounter'); return; }

    const payload = {
      encounter_id: encounterId,

      sbp_mmHg: num(sbp),
      dbp_mmHg: num(dbp),
      hr_min: num(hr),
      rr_min: num(rr),
      temp_c: num(tempC),
      spo2_pct: num(spo2),

      scr_baseline_mg_dl: num(scrBase),
      egfr: num(egfr),
      bun_mg_dl: num(bun),

      na_mmol_l: num(na),
      k_mmol_l: num(k),
      hco3_mmol_l: num(hco3),
      cl_mmol_l: num(cl),
      ca_mmol_l: num(ca),
      mg_mmol_l: num(mg),
      phosphate_mmol_l: num(phos),

      hb_g_dl: num(hb),
      hct_pct: num(hct),
      wbc_10e3_uL: num(wbc),
      platelets_10e3_uL: num(plt),
      albumin_g_dl: num(albumin),
      glucose_fasting_mg_dl: num(gluF),
      glucose_random_mg_dl: num(gluR),
      crp_mg_l: num(crp),

      urine_output_24h_ml: num(urine24),
      urine_category: urineCat,

      scr_24h_mg_dl: num(scr24),
      scr_48h_mg_dl: num(scr48),
      scr_72h_mg_dl: num(scr72),
    };

    const { error } = await supabase
      .from('labs')
      .upsert(payload, { onConflict: 'encounter_id' });

    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main style={{ padding: 20, maxWidth: 1000 }}>
      <p><a href={`/patients/${patientId}`}>&larr; Back to Patient</a></p>
      <h1>Labs</h1>
      {loading && <p>Loading…</p>}

      {/* Encounter picker */}
      <label>
        Encounter{' '}
        <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
          {encounters.map(e => (
            <option key={e.id} value={e.id}>
              {e.id}
            </option>
          ))}
        </select>
      </label>

      {/* Show context */}
      {patient && (
        <p style={{ color: '#666' }}>
          Context: Sex <b>{patient.sex ?? '—'}</b>, Age <b>{patient.age_years ?? '—'}</b> years
        </p>
      )}

      <div style={{ height: 12 }} />

      {/* Vitals */}
      <h3>Vitals</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>SBP (mmHg) <Norm text={norms.SBP} />
          <input type="number" value={sbp} onChange={e => setSbp(e.target.value)} />
        </label>
        <label>DBP (mmHg) <Norm text={norms.DBP} />
          <input type="number" value={dbp} onChange={e => setDbp(e.target.value)} />
        </label>

        <label>HR (/min) <Norm text={norms.HR} />
          <input type="number" value={hr} onChange={e => setHr(e.target.value)} />
        </label>
        <label>RR (/min) <Norm text={norms.RR} />
          <input type="number" value={rr} onChange={e => setRr(e.target.value)} />
        </label>

        <label>Temp (°C) <Norm text={norms.TEMP} />
          <input type="number" step="0.1" value={tempC} onChange={e => setTempC(e.target.value)} />
        </label>
        <label>SpO₂ (%) <Norm text={norms.SpO2} />
          <input type="number" value={spo2} onChange={e => setSpo2(e.target.value)} />
        </label>
      </div>

      {/* Renal & electrolytes */}
      <h3 style={{ marginTop: 18 }}>Renal &amp; Electrolytes</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>SCr baseline (mg/dL) <Norm text={norms.SCr} />
          <input type="number" step="0.01" value={scrBase} onChange={e => setScrBase(e.target.value)} />
        </label>
        <label>BUN (mg/dL) <Norm text={norms.BUN} />
          <input type="number" value={bun} onChange={e => setBun(e.target.value)} />
        </label>

        <label>eGFR <Norm text={norms.eGFR} />
          <input type="number" value={egfr} onChange={e => setEgfr(e.target.value)} />
        </label>
        <label>Na (mmol/L) <Norm text={norms.Na} />
          <input type="number" step="0.1" value={na} onChange={e => setNa(e.target.value)} />
        </label>

        <label>K (mmol/L) <Norm text={norms.K} />
          <input type="number" step="0.1" value={k} onChange={e => setK(e.target.value)} />
        </label>
        <label>Cl (mmol/L) <Norm text={norms.Cl} />
          <input type="number" step="0.1" value={cl} onChange={e => setCl(e.target.value)} />
        </label>

        <label>HCO₃ (mmol/L) <Norm text={norms.HCO3} />
          <input type="number" step="0.1" value={hco3} onChange={e => setHco3(e.target.value)} />
        </label>
        <label>Ca (mmol/L) <Norm text={norms.Ca} />
          <input type="number" step="0.01" value={ca} onChange={e => setCa(e.target.value)} />
        </label>

        <label>Mg (mmol/L) <Norm text={norms.Mg} />
          <input type="number" step="0.01" value={mg} onChange={e => setMg(e.target.value)} />
        </label>
        <label>Phosphate (mmol/L) <Norm text={norms.Phos} />
          <input type="number" step="0.01" value={phos} onChange={e => setPhos(e.target.value)} />
        </label>
      </div>

      {/* Hematology & others */}
      <h3 style={{ marginTop: 18 }}>Hematology &amp; Others</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>Hb (g/dL) <Norm text={norms.Hb} />
          <input type="number" step="0.1" value={hb} onChange={e => setHb(e.target.value)} />
        </label>
        <label>Hct (%) <Norm text={norms.Hct} />
          <input type="number" step="0.1" value={hct} onChange={e => setHct(e.target.value)} />
        </label>

        <label>WBC (10³/µL) <Norm text={norms.WBC} />
          <input type="number" step="0.1" value={wbc} onChange={e => setWbc(e.target.value)} />
        </label>
        <label>Platelets (10³/µL) <Norm text={norms.Plt} />
          <input type="number" step="1" value={plt} onChange={e => setPlt(e.target.value)} />
        </label>

        <label>Albumin (g/dL) <Norm text={norms.Alb} />
          <input type="number" step="0.1" value={albumin} onChange={e => setAlbumin(e.target.value)} />
        </label>
        <label>Glucose fasting (mg/dL) <Norm text={norms.GluF} />
          <input type="number" value={gluF} onChange={e => setGluF(e.target.value)} />
        </label>

        <label>Glucose random (mg/dL) <Norm text={norms.GluR} />
          <input type="number" value={gluR} onChange={e => setGluR(e.target.value)} />
        </label>
        <label>CRP (mg/L) <Norm text={norms.CRP} />
          <input type="number" step="0.1" value={crp} onChange={e => setCrp(e.target.value)} />
        </label>
      </div>

      {/* Urine */}
      <h3 style={{ marginTop: 18 }}>Urine</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>Urine output 24h (mL) <Norm text={norms.Urine24} />
          <input type="number" value={urine24} onChange={e => setUrine24(e.target.value)} />
        </label>
        <label>Category
          <select value={urineCat} onChange={e => setUrineCat(e.target.value as Opt)}>
            <option>Normal</option>
            <option>Oliguria</option>
            <option>Anuria</option>
          </select>
        </label>
      </div>

      {/* Serial SCr */}
      <h3 style={{ marginTop: 18 }}>Serial SCr</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>SCr 24h (mg/dL)
          <input type="number" step="0.01" value={scr24} onChange={e => setScr24(e.target.value)} />
        </label>
        <label>SCr 48h (mg/dL)
          <input type="number" step="0.01" value={scr48} onChange={e => setScr48(e.target.value)} />
        </label>
        <label>SCr 72h (mg/dL)
          <input type="number" step="0.01" value={scr72} onChange={e => setScr72(e.target.value)} />
        </label>
      </div>

      <div style={{ height: 16 }} />
      <button onClick={save}>Save</button>
    </main>
  );
}
