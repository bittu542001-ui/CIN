import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

export default function LabsFullNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  // vitals (optional duplicates for analysis convenience)
  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [hr, setHr] = useState('');
  const [rr, setRr] = useState('');
  const [tempC, setTempC] = useState('');
  const [spo2, setSpo2] = useState('');

  // renal & electrolytes (baseline)
  const [scrBase, setScrBase] = useState('');
  const [bun, setBun] = useState('');
  const [egfr, setEgfr] = useState('');
  const [na, setNa] = useState('');
  const [k, setK] = useState('');
  const [cl, setCl] = useState('');
  const [hco3, setHco3] = useState('');
  const [ca, setCa] = useState('');
  const [mg, setMg] = useState('');
  const [phos, setPhos] = useState('');

  // hematology & others
  const [hb, setHb] = useState('');
  const [hct, setHct] = useState('');
  const [wbc, setWbc] = useState('');
  const [plt, setPlt] = useState('');
  const [alb, setAlb] = useState('');
  const [gluF, setGluF] = useState('');
  const [gluR, setGluR] = useState('');
  const [crp, setCrp] = useState('');

  // urine
  const [urine24, setUrine24] = useState('');
  const [urineCat, setUrineCat] = useState(''); // Oliguria/Normal/Anuria

  // serial SCr
  const [scr24, setScr24] = useState('');
  const [scr48, setScr48] = useState('');
  const [scr72, setScr72] = useState('');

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

    const { error } = await supabase.from('labs_full').insert({
      encounter_id: encounterId,
      bp_sys_mmhg: bpSys ? Number(bpSys) : null,
      bp_dia_mmhg: bpDia ? Number(bpDia) : null,
      hr_bpm: hr ? Number(hr) : null,
      resp_rate_min: rr ? Number(rr) : null,
      temperature_c: tempC ? Number(tempC) : null,
      spo2_pct: spo2 ? Number(spo2) : null,

      scr_baseline_mg_dl: scrBase ? Number(scrBase) : null,
      bun_mg_dl: bun ? Number(bun) : null,
      egfr_ml_min_1_73: egfr ? Number(egfr) : null,
      na_mmol_l: na ? Number(na) : null,
      k_mmol_l: k ? Number(k) : null,
      cl_mmol_l: cl ? Number(cl) : null,
      hco3_mmol_l: hco3 ? Number(hco3) : null,
      ca_mmol_l: ca ? Number(ca) : null,
      mg_mmol_l: mg ? Number(mg) : null,
      phosphate_mmol_l: phos ? Number(phos) : null,

      hb_g_dl: hb ? Number(hb) : null,
      hct_pct: hct ? Number(hct) : null,
      wbc_x10e3_ul: wbc ? Number(wbc) : null,
      platelets_x10e3_ul: plt ? Number(plt) : null,
      albumin_g_dl: alb ? Number(alb) : null,
      glucose_fasting_mg_dl: gluF ? Number(gluF) : null,
      glucose_random_mg_dl: gluR ? Number(gluR) : null,
      crp_mg_l: crp ? Number(crp) : null,

      urine_output_24h_ml: urine24 ? Number(urine24) : null,
      urine_category: urineCat || null,

      scr_24h_mg_dl: scr24 ? Number(scr24) : null,
      scr_48h_mg_dl: scr48 ? Number(scr48) : null,
      scr_72h_mg_dl: scr72 ? Number(scr72) : null
    });

    if (error) setMsg(error.message); else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Labs (Full)</h1>
      <div style={{ display:'grid', gap:8, maxWidth:720 }}>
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

        <h3>Vitals</h3>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <label>SBP (mmHg) <input type="number" value={bpSys} onChange={e=>setBpSys(e.target.value)} /></label>
          <label>DBP (mmHg) <input type="number" value={bpDia} onChange={e=>setBpDia(e.target.value)} /></label>
          <label>HR (/min) <input type="number" value={hr} onChange={e=>setHr(e.target.value)} /></label>
          <label>RR (/min) <input type="number" value={rr} onChange={e=>setRr(e.target.value)} /></label>
          <label>Temp (°C) <input type="number" step="0.1" value={tempC} onChange={e=>setTempC(e.target.value)} /></label>
          <label>SpO₂ (%) <input type="number" value={spo2} onChange={e=>setSpo2(e.target.value)} /></label>
        </div>

        <h3>Renal & Electrolytes</h3>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <label>SCr baseline (mg/dL) <input type="number" step="0.01" value={scrBase} onChange={e=>setScrBase(e.target.value)} /></label>
          <label>BUN (mg/dL) <input type="number" step="0.1" value={bun} onChange={e=>setBun(e.target.value)} /></label>
          <label>eGFR <input type="number" step="0.1" value={egfr} onChange={e=>setEgfr(e.target.value)} /></label>
          <label>Na (mmol/L) <input type="number" step="1" value={na} onChange={e=>setNa(e.target.value)} /></label>
          <label>K (mmol/L) <input type="number" step="0.1" value={k} onChange={e=>setK(e.target.value)} /></label>
          <label>Cl (mmol/L) <input type="number" step="1" value={cl} onChange={e=>setCl(e.target.value)} /></label>
          <label>HCO₃ (mmol/L) <input type="number" step="0.5" value={hco3} onChange={e=>setHco3(e.target.value)} /></label>
          <label>Ca (mmol/L) <input type="number" step="0.01" value={ca} onChange={e=>setCa(e.target.value)} /></label>
          <label>Mg (mmol/L) <input type="number" step="0.01" value={mg} onChange={e=>setMg(e.target.value)} /></label>
          <label>Phosphate (mmol/L) <input type="number" step="0.01" value={phos} onChange={e=>setPhos(e.target.value)} /></label>
        </div>

        <h3>Hematology & Others</h3>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <label>Hb (g/dL) <input type="number" step="0.1" value={hb} onChange={e=>setHb(e.target.value)} /></label>
          <label>Hct (%) <input type="number" step="0.1" value={hct} onChange={e=>setHct(e.target.value)} /></label>
          <label>WBC (10³/µL) <input type="number" step="0.1" value={wbc} onChange={e=>setWbc(e.target.value)} /></label>
          <label>Platelets (10³/µL) <input type="number" step="1" value={plt} onChange={e=>setPlt(e.target.value)} /></label>
          <label>Albumin (g/dL) <input type="number" step="0.1" value={alb} onChange={e=>setAlb(e.target.value)} /></label>
          <label>Glucose fasting (mg/dL) <input type="number" step="1" value={gluF} onChange={e=>setGluF(e.target.value)} /></label>
          <label>Glucose random (mg/dL) <input type="number" step="1" value={gluR} onChange={e=>setGluR(e.target.value)} /></label>
          <label>CRP (mg/L) <input type="number" step="0.1" value={crp} onChange={e=>setCrp(e.target.value)} /></label>
        </div>

        <h3>Urine</h3>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <label>Urine output 24h (mL) <input type="number" step="1" value={urine24} onChange={e=>setUrine24(e.target.value)} /></label>
          <label>Category
            <select value={urineCat} onChange={e=>setUrineCat(e.target.value)}>
              <option value="">-- Select --</option>
              <option value="Oliguria">Oliguria</option>
              <option value="Normal">Normal</option>
              <option value="Anuria">Anuria</option>
            </select>
          </label>
        </div>

        <h3>Serial SCr</h3>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <label>SCr 24h (mg/dL) <input type="number" step="0.01" value={scr24} onChange={e=>setScr24(e.target.value)} /></label>
          <label>SCr 48h (mg/dL) <input type="number" step="0.01" value={scr48} onChange={e=>setScr48(e.target.value)} /></label>
          <label>SCr 72h (mg/dL) <input type="number" step="0.01" value={scr72} onChange={e=>setScr72(e.target.value)} /></label>
        </div>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg==='Saved' ? 'green' : 'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
