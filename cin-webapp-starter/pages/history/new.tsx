import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };

const yesno: Opt[] = [
  { value: 'No', label: 'No' },
  { value: 'Yes', label: 'Yes' }
];

const dmTypes: Opt[] = [
  { value: 'No', label: 'No' },
  { value: 'Oral agents', label: 'Oral agents' },
  { value: 'Insulin', label: 'Insulin' }
];

export default function HistoryRiskNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  // CRF fields
  const [diabetes, setDiabetes] = useState('No');
  const [hba1c, setHba1c] = useState('');

  const [htn, setHtn] = useState('No');
  const [dyslipidemia, setDyslipidemia] = useState('No');

  const [ckd, setCkd] = useState('No');
  const [ckdStage, setCkdStage] = useState('');
  const [onDialysis, setOnDialysis] = useState('No');

  const [priorContrast, setPriorContrast] = useState('No');
  const [prevCin, setPrevCin] = useState('No');

  const [lvef, setLvef] = useState('');

  const [ihd, setIhd] = useState('No');
  const [pad, setPad] = useState('No');
  const [cvd, setCvd] = useState('No');
  const [chfNyha, setChfNyha] = useState('No');

  const [anemiaYes, setAnemiaYes] = useState('No');
  const [anemiaHb, setAnemiaHb] = useState('');

  const [hypoAlb, setHypoAlb] = useState('No');
  const [albumin, setAlbumin] = useState('');

  const [baselineScr, setBaselineScr] = useState('');
  const [baselineEgfr, setBaselineEgfr] = useState('');
  const [bun, setBun] = useState('');

  const [smoking, setSmoking] = useState('No');
  const [alcohol, setAlcohol] = useState('No');

  const [nephrotoxics, setNephrotoxics] = useState('');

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

  const save = async () => {
    setMsg(null);
    if (!encounterId) { setMsg('Pick encounter'); return; }

    const { error } = await supabase.from('history_risk').insert({
      encounter_id: encounterId,

      diabetes,
      hba1c_pct: hba1c ? Number(hba1c) : null,

      htn,
      dyslipidemia,

      ckd,
      ckd_stage: ckdStage ? Number(ckdStage) : null,
      on_dialysis: onDialysis,

      prior_contrast_7d: priorContrast,
      prev_cin: prevCin,

      lvef_pct: lvef ? Number(lvef) : null,

      ihd_prior_mi: ihd,
      pad,
      cerebrovascular: cvd,
      chf_nyha_3_4: chfNyha,

      anemia_yes: anemiaYes,
      anemia_hb_g_dl: anemiaHb ? Number(anemiaHb) : null,

      hypoalbuminemia: hypoAlb,
      albumin_g_dl: albumin ? Number(albumin) : null,

      baseline_scr_mg_dl: baselineScr ? Number(baselineScr) : null,
      baseline_egfr: baselineEgfr ? Number(baselineEgfr) : null,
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
      <div style={{ display: 'grid', gap: 8, maxWidth: 640 }}>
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
          <select value={diabetes} onChange={e=>setDiabetes(e.target.value)}>
            {dmTypes.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>HbA1c % <input type="number" step="0.1" value={hba1c} onChange={e=>setHba1c(e.target.value)} /></label>

        <label>Hypertension
          <select value={htn} onChange={e=>setHtn(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Dyslipidemia
          <select value={dyslipidemia} onChange={e=>setDyslipidemia(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>CKD
          <select value={ckd} onChange={e=>setCkd(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>CKD Stage <input type="number" value={ckdStage} onChange={e=>setCkdStage(e.target.value)} /></label>
        <label>On Dialysis
          <select value={onDialysis} onChange={e=>setOnDialysis(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Prior Contrast within 7 days
          <select value={priorContrast} onChange={e=>setPriorContrast(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Previous CIN
          <select value={prevCin} onChange={e=>setPrevCin(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>LVEF % <input type="number" step="0.1" value={lvef} onChange={e=>setLvef(e.target.value)} /></label>

        <label>Prior IHD / MI
          <select value={ihd} onChange={e=>setIhd(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>PAD
          <select value={pad} onChange={e=>setPad(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Cerebrovascular disease
          <select value={cvd} onChange={e=>setCvd(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>CHF NYHA III/IV
          <select value={chfNyha} onChange={e=>setChfNyha(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Anemia
          <select value={anemiaYes} onChange={e=>setAnemiaYes(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Anemia Hb (g/dL) <input type="number" step="0.1" value={anemiaHb} onChange={e=>setAnemiaHb(e.target.value)} /></label>

        <label>Hypoalbuminemia
          <select value={hypoAlb} onChange={e=>setHypoAlb(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Albumin (g/dL) <input type="number" step="0.1" value={albumin} onChange={e=>setAlbumin(e.target.value)} /></label>

        <label>Baseline SCr (mg/dL) <input type="number" step="0.01" value={baselineScr} onChange={e=>setBaselineScr(e.target.value)} /></label>
        <label>Baseline eGFR <input type="number" step="0.1" value={baselineEgfr} onChange={e=>setBaselineEgfr(e.target.value)} /></label>
        <label>BUN (mg/dL) <input type="number" step="0.1" value={bun} onChange={e=>setBun(e.target.value)} /></label>

        <label>Smoking
          <select value={smoking} onChange={e=>setSmoking(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Alcohol
          <select value={alcohol} onChange={e=>setAlcohol(e.target.value)}>
            {yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Nephrotoxic drugs within 48h
          <input placeholder="list them" value={nephrotoxics} onChange={e=>setNephrotoxics(e.target.value)} />
        </label>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg==='Saved' ? 'green' : 'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
