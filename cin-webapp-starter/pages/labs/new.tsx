// pages/labs/new.tsx
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';

type Opt = 'Normal' | 'Oliguria' | 'Anuria';
type Sex = 'M' | 'F' | 'Other' | null;

function Norm({ text }: { text: string }) {
  return <small className="text-sm text-gray-400 ml-2">Norm {text}</small>;
}

export default function LabsNew() {
  // encounter + linked patient context
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');
  const [patient, setPatient] = useState<{ sex: Sex; age_years: number | null } | null>(null);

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

  const [busy, setBusy] = useState(false);

  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // ---------------- Load encounters (latest first)
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('encounters')
        .select('id, admission_date, created_at, patient_id, patients(initials)')
        .order('created_at', { ascending: false });
      if (error) {
        console.error(error);
        return;
      }
      setEncounters(data ?? []);
      if ((data ?? []).length > 0) setEncounterId(String((data as any[])[0].id));
    })();
  }, []);

  // ---------------- Load patient context when encounter changes
  useEffect(() => {
    (async () => {
      if (!encounterId) { setPatient(null); return; }
      const { data: enc, error: e1 } = await supabase
        .from('encounters')
        .select('patient_id')
        .eq('id', encounterId)
        .maybeSingle();
      if (e1) { console.error(e1); setPatient(null); return; }
      if (!enc) { setPatient(null); return; }

      const { data: pat, error: e2 } = await supabase
        .from('patients')
        .select('sex, age_years')
        .eq('id', (enc as any).patient_id)
        .maybeSingle();

      if (e2) { console.error(e2); setPatient(null); return; }
      setPatient(pat ?? null);
    })();
  }, [encounterId]);

  // ---------------- Normal ranges (adult defaults; adapt by sex/age where meaningful)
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
      HR,
      RR,
      TEMP,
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

    setBusy(true);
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

    setBusy(false);
    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main className="min-h-screen bg-base-200 p-6">
      <div className="container mx-auto max-w-5xl">
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h1 className="text-2xl font-semibold mb-4">Add Labs (Full)</h1>

            {/* Encounter picker */}
            <div className="form-control mb-4">
              <label className="label"><span className="label-text">Encounter</span></label>
              <select className="select select-bordered" value={encounterId} onChange={e => setEncounterId(e.target.value)}>
                <option value="">-- Select encounter --</option>
                {encounters.map(e => (
                  <option key={e.id} value={e.id}>
                    {`${e.patients?.initials ?? 'NoInit'} — ${e.admission_date ? new Date(e.admission_date).toISOString().slice(0,10) : (e.created_at ? new Date(e.created_at).toISOString().slice(0,10) : e.id)}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Vitals */}
            <h3 className="text-lg font-medium mt-2">Vitals</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block">
                <span className="label-text">SBP (mmHg) <Norm text={norms.SBP} /></span>
                <input className="input input-bordered w-full" type="number" value={sbp} onChange={e => setSbp(e.target.value)} />
              </label>
              <label className="block">
                <span className="label-text">DBP (mmHg) <Norm text={norms.DBP} /></span>
                <input className="input input-bordered w-full" type="number" value={dbp} onChange={e => setDbp(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">HR (/min) <Norm text={norms.HR} /></span>
                <input className="input input-bordered w-full" type="number" value={hr} onChange={e => setHr(e.target.value)} />
              </label>
              <label className="block">
                <span className="label-text">RR (/min) <Norm text={norms.RR} /></span>
                <input className="input input-bordered w-full" type="number" value={rr} onChange={e => setRr(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Temp (°C) <Norm text={norms.TEMP} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={tempC} onChange={e => setTempC(e.target.value)} />
              </label>
              <label className="block">
                <span className="label-text">SpO₂ (%) <Norm text={norms.SpO2} /></span>
                <input className="input input-bordered w-full" type="number" step="1" value={spo2} onChange={e => setSpo2(e.target.value)} />
              </label>
            </div>

            {/* Renal & electrolytes */}
            <h3 className="text-lg font-medium mt-6">Renal &amp; Electrolytes</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block">
                <span className="label-text">SCr baseline (mg/dL) <Norm text={norms.SCr} /></span>
                <input className="input input-bordered w-full" type="number" step="0.01" value={scrBase} onChange={e => setScrBase(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">BUN (mg/dL) <Norm text={norms.BUN} /></span>
                <input className="input input-bordered w-full" type="number" step="1" value={bun} onChange={e => setBun(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">eGFR <Norm text={norms.eGFR} /></span>
                <input className="input input-bordered w-full" type="number" step="1" value={egfr} onChange={e => setEgfr(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Na (mmol/L) <Norm text={norms.Na} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={na} onChange={e => setNa(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">K (mmol/L) <Norm text={norms.K} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={k} onChange={e => setK(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Cl (mmol/L) <Norm text={norms.Cl} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={cl} onChange={e => setCl(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">HCO₃ (mmol/L) <Norm text={norms.HCO3} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={hco3} onChange={e => setHco3(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Ca (mmol/L) <Norm text={norms.Ca} /></span>
                <input className="input input-bordered w-full" type="number" step="0.01" value={ca} onChange={e => setCa(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Mg (mmol/L) <Norm text={norms.Mg} /></span>
                <input className="input input-bordered w-full" type="number" step="0.01" value={mg} onChange={e => setMg(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Phosphate (mmol/L) <Norm text={norms.Phos} /></span>
                <input className="input input-bordered w-full" type="number" step="0.01" value={phos} onChange={e => setPhos(e.target.value)} />
              </label>
            </div>

            {/* Hematology & others */}
            <h3 className="text-lg font-medium mt-6">Hematology &amp; Others</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block">
                <span className="label-text">Hb (g/dL) <Norm text={norms.Hb} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={hb} onChange={e => setHb(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Hct (%) <Norm text={norms.Hct} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={hct} onChange={e => setHct(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">WBC (10³/µL) <Norm text={norms.WBC} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={wbc} onChange={e => setWbc(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Platelets (10³/µL) <Norm text={norms.Plt} /></span>
                <input className="input input-bordered w-full" type="number" step="1" value={plt} onChange={e => setPlt(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Albumin (g/dL) <Norm text={norms.Alb} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={albumin} onChange={e => setAlbumin(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Glucose fasting (mg/dL) <Norm text={norms.GluF} /></span>
                <input className="input input-bordered w-full" type="number" step="1" value={gluF} onChange={e => setGluF(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Glucose random (mg/dL) <Norm text={norms.GluR} /></span>
                <input className="input input-bordered w-full" type="number" step="1" value={gluR} onChange={e => setGluR(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">CRP (mg/L) <Norm text={norms.CRP} /></span>
                <input className="input input-bordered w-full" type="number" step="0.1" value={crp} onChange={e => setCrp(e.target.value)} />
              </label>
            </div>

            {/* Urine */}
            <h3 className="text-lg font-medium mt-6">Urine</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block">
                <span className="label-text">Urine output 24h (mL) <Norm text={norms.Urine24} /></span>
                <input className="input input-bordered w-full" type="number" step="1" value={urine24} onChange={e => setUrine24(e.target.value)} />
              </label>

              <label className="block">
                <span className="label-text">Category</span>
                <select className="select select-bordered w-full" value={urineCat} onChange={e => setUrineCat(e.target.value as Opt)}>
                  <option>Normal</option>
                  <option>Oliguria</option>
                  <option>Anuria</option>
                </select>
              </label>
            </div>

            {/* Serial SCr */}
            <h3 className="text-lg font-medium mt-6">Serial SCr</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block">
                <span className="label-text">SCr 24h (mg/dL)</span>
                <input className="input input-bordered w-full" type="number" step="0.01" value={scr24} onChange={e => setScr24(e.target.value)} />
              </label>
              <label className="block">
                <span className="label-text">SCr 48h (mg/dL)</span>
                <input className="input input-bordered w-full" type="number" step="0.01" value={scr48} onChange={e => setScr48(e.target.value)} />
              </label>
              <label className="block md:col-span-2">
                <span className="label-text">SCr 72h (mg/dL)</span>
                <input className="input input-bordered w-full" type="number" step="0.01" value={scr72} onChange={e => setScr72(e.target.value)} />
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button className="btn btn-ghost" onClick={() => { setEncounterId(''); setPatient(null); }}>Clear</button>
              <button className={`btn btn-primary ${busy ? 'loading' : ''}`} onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
