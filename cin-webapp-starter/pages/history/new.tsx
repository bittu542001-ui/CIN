import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };
const yesno: Opt[] = [{value:'No',label:'No'},{value:'Yes',label:'Yes'}];
const diabetes: Opt[] = [
  {value:'No',label:'No'},
  {value:'Oral agents',label:'Oral agents'},
  {value:'Insulin',label:'Insulin'}
];
const smoke: Opt[] = [
  {value:'No',label:'No'},
  {value:'Current',label:'Current'},
  {value:'Ex-smoker',label:'Ex-smoker'}
];

export default function HistoryNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');
  const [dm, setDm] = useState('No');
  const [hba1c, setHba1c] = useState('');
  const [htn, setHtn] = useState('No');
  const [dys, setDys] = useState('No');
  const [ckd, setCkd] = useState('No');
  const [ckdStage, setCkdStage] = useState('');
  const [dialysis, setDialysis] = useState('No');
  const [priorContrast, setPriorContrast] = useState('No');
  const [prevCin, setPrevCin] = useState('No');
  const [lvef, setLvef] = useState('');
  const [ihd, setIhd] = useState('No');
  const [pad, setPad] = useState('No');
  const [cva, setCva] = useState('No');
  const [chf, setChf] = useState('No');
  const [anemia, setAnemia] = useState('No');
  const [hb, setHb] = useState('');
  const [hypoalb, setHypoalb] = useState('No');
  const [alb, setAlb] = useState('');
  const [scr, setScr] = useState('');
  const [egfr, setEgfr] = useState('');
  const [bun, setBun] = useState('');
  const [smoking, setSmoking] = useState('No');
  const [alcohol, setAlcohol] = useState('No');
  const [nephrotoxics, setNephrotoxics] = useState('');
  const [msg, setMsg] = useState<string|null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase.from('encounters')
      .select('id, admission_date, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data, error }) => {
        if (error) setMsg(error.message);
        else setEncounters(data || []);
      });
  }, []);

  const save = async () => {
    setMsg(null);
    if (!encounterId) { setMsg('Pick encounter'); return; }
    const { error } = await supabase.from('history_risk').insert({
      encounter_id: encounterId,
      diabetes: dm,
      hba1c_pct: hba1c ? Number(hba1c) : null,
      htn, dyslipidemia: dys,
      ckd,
      ckd_stage: ckdStage ? Number(ckdStage) : null,
      on_dialysis: dialysis,
      prior_contrast_7d: priorContrast,
      prev_cin: prevCin,
      lvef_pct: lvef ? Number(lvef) : null,
      ihd_prior_mi: ihd,
      pad, cerebrovascular: cva,
      chf_nyha_3_4: chf,
      anemia_yes: anemia,
      anemia_hb_g_dl: hb ? Number(hb) : null,
      hypoalbuminemia: hypoalb,
      albumin_g_dl: alb ? Number(alb) : null,
      baseline_scr_mg_dl: scr ? Number(scr) : null,
      baseline_egfr: egfr ? Number(egfr) : null,
      bun_mg_dl: bun ? Number(bun) : null,
      smoking,
      alcohol,
      nephrotoxics_48h: nephrotoxics || null
    });
    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add History & Risk</h1>
      <div style={{ display: 'grid', gap: 8, maxWidth: 560 }}>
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

        <label>Diabetes
          <select value={dm} onChange={e=>setDm(e.target.value)}>
            {diabetes.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>HbA1c (%) <input type="number" step="0.1" value={hba1c} onChange={e=>setHba1c(e.target.value)} /></label>

        <label>Hypertension
          <select value={htn} onChange={e=>setHtn(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>Dyslipidemia
          <select value={dys} onChange={e=>setDys(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>CKD
          <select value={ckd} onChange={e=>setCkd(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>CKD Stage <input type="number" value={ckdStage} onChange={e=>setCkdStage(e.target.value)} /></label>
        <label>On Dialysis
          <select value={dialysis} onChange={e=>setDialysis(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>Prior contrast (7d)
          <select value={priorContrast} onChange={e=>setPriorContrast(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Previous CIN
          <select value={prevCin} onChange={e=>setPrevCin(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>LVEF (%) <input type="number" value={lvef} onChange={e=>setLvef(e.target.value)} /></label>

        <label>Prior MI / IHD
          <select value={ihd} onChange={e=>setIhd(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>PAD
          <select value={pad} onChange={e=>setPad(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Cerebrovascular
          <select value={cva} onChange={e=>setCva(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>CHF NYHA III/IV
          <select value={chf} onChange={e=>setChf(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>Anemia
          <select value={anemia} onChange={e=>setAnemia(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Hb (g/dL) <input type="number" step="0.1" value={hb} onChange={e=>setHb(e.target.value)} /></label>

        <label>Hypoalbuminemia
          <select value={hypoalb} onChange={e=>setHypoalb(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label>Albumin (g/dL) <input type="number" step="0.1" value={alb} onChange={e=>setAlb(e.target.value)} /></label>

        <label>Baseline SCr (mg/dL) <input type="number" step="0.01" value={scr} onChange={e=>setScr(e.target.value)} /></label>
        <label>Baseline eGFR <input type="number" step="0.1" value={egfr} onChange={e=>setEgfr(e.target.value)} /></label>
        <label>BUN (mg/dL) <input type="number" step="0.1" value={bun} onChange={e=>setBun(e.target.value)} /></label>

        <label>Smoking
          <select value={smoking} onChange={e=>setSmoking(e.target.value)}>
            {smoke.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Alcohol
          <select value={alcohol} onChange={e=>setAlcohol(e.target.value)}>{yesno.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>

        <label>Nephrotoxic drugs (last 48h)
          <input placeholder="e.g., NSAIDs, aminoglycosides" value={nephrotoxics} onChange={e=>setNephrotoxics(e.target.value)} />
        </label>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg==='Saved'?'green':'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
