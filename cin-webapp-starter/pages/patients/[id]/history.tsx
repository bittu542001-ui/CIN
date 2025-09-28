import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../../lib/supabase';

type Opt = 'Yes' | 'No';

const NORM = {
  HBA1C: '4.0–5.6 % (non-diabetic)',
  LVEF: '50–70 %',
  HGB: '12–17.5 g/dL',
  ALB: '3.5–5.0 g/dL',
  SCr: '≈0.6–1.3 mg/dL',
  EGFR: '≥60 mL/min/1.73m²',
  BUN: '7–20 mg/dL',
};

export default function HistoryRiskPage() {
  const router = useRouter();
  const { id } = router.query; // patient id

  // encounters
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // toggles
  const [diabetes, setDiabetes] = useState<Opt>('No');
  const [hypertension, setHypertension] = useState<Opt>('No');
  const [dyslipidemia, setDyslipidemia] = useState<Opt>('No');
  const [ckd, setCkd] = useState<Opt>('No');
  const [onDialysis, setOnDialysis] = useState<Opt>('No');
  const [priorContrast7d, setPriorContrast7d] = useState<Opt>('No');
  const [prevCin, setPrevCin] = useState<Opt>('No');
  const [ihd, setIhd] = useState<Opt>('No');
  const [pad, setPad] = useState<Opt>('No');
  const [cva, setCva] = useState<Opt>('No');
  const [chfNyha34, setChfNyha34] = useState<Opt>('No');
  const [anemia, setAnemia] = useState<Opt>('No');
  const [hypoAlb, setHypoAlb] = useState<Opt>('No');
  const [smoking, setSmoking] = useState<Opt>('No');
  const [alcohol, setAlcohol] = useState<Opt>('No');

  // numbers / text
  const [hba1c, setHba1c] = useState('');
  const [ckdStage, setCkdStage] = useState('');
  const [lvef, setLvef] = useState('');
  const [hb, setHb] = useState('');
  const [albumin, setAlbumin] = useState('');
  const [scr, setScr] = useState('');
  const [egfr, setEgfr] = useState('');
  const [bun, setBun] = useState('');
  const [nephro48h, setNephro48h] = useState('');

  const [loading, setLoading] = useState(false);

  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // -------- load encounters (robust sorting)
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
      const getTime = (e: any) =>
        new Date(
          e.date || e.encounter_date || e.performed_at || e.created_at || 0
        ).getTime();
      const list = (data ?? []).sort((a, b) => getTime(b) - getTime(a));
      setEncounters(list);
      if (list.length > 0) setEncounterId(list[0].id);
      setLoading(false);
    })();
  }, [id]);

  // -------- load existing history_risk row for this encounter
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('history_risk')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      if (error && (error as any).code !== 'PGRST116') {
        alert(error.message);
        setLoading(false);
        return;
      }
      if (data) {
        setDiabetes((data.diabetes as Opt) ?? 'No');
        setHba1c(data.hba1c_pct ?? '');
        setHypertension((data.hypertension as Opt) ?? 'No');
        setDyslipidemia((data.dyslipidemia as Opt) ?? 'No');
        setCkd((data.ckd as Opt) ?? 'No');
        setCkdStage(data.ckd_stage ?? '');
        setOnDialysis((data.on_dialysis as Opt) ?? 'No');
        setPriorContrast7d((data.prior_contrast_7d as Opt) ?? 'No');
        setPrevCin((data.previous_cin as Opt) ?? 'No');
        setLvef(data.lvef_pct ?? '');
        setIhd((data.prior_ihd_mi as Opt) ?? 'No');
        setPad((data.pad as Opt) ?? 'No');
        setCva((data.cvd as Opt) ?? 'No');
        setChfNyha34((data.chf_nyha_iii_iv as Opt) ?? 'No');
        setAnemia((data.anemia as Opt) ?? 'No');
        setHb(data.anemia_hb_g_dl ?? '');
        setHypoAlb((data.hypoalbuminemia as Opt) ?? 'No');
        setAlbumin(data.albumin_g_dl ?? '');
        setScr(data.baseline_scr_mg_dl ?? '');
        setEgfr(data.baseline_egfr ?? '');
        setBun(data.bun_mg_dl ?? '');
        setSmoking((data.smoking as Opt) ?? 'No');
        setAlcohol((data.alcohol as Opt) ?? 'No');
        setNephro48h(data.nephrotoxic_48h ?? '');
      }
      setLoading(false);
    })();
  }, [encounterId]);

  // -------- save (upsert)
  const save = async () => {
    if (!encounterId) { alert('Please choose an encounter'); return; }
    setLoading(true);
    const { error } = await supabase
      .from('history_risk')
      .upsert(
        {
          encounter_id: encounterId,
          diabetes,
          hba1c_pct: num(hba1c),
          hypertension,
          dyslipidemia,
          ckd,
          ckd_stage: ckdStage || null,
          on_dialysis: onDialysis,
          prior_contrast_7d: priorContrast7d,
          previous_cin: prevCin,
          lvef_pct: num(lvef),
          prior_ihd_mi: ihd,
          pad,
          cvd: cva,
          chf_nyha_iii_iv: chfNyha34,
          anemia,
          anemia_hb_g_dl: num(hb),
          hypoalbuminemia: hypoAlb,
          albumin_g_dl: num(albumin),
          baseline_scr_mg_dl: num(scr),
          baseline_egfr: num(egfr),
          bun_mg_dl: num(bun),
          smoking,
          alcohol,
          nephrotoxic_48h: nephro48h || null,
        },
        { onConflict: 'encounter_id' }
      );
    setLoading(false);
    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main style={{ padding: 20, maxWidth: 900 }}>
      <p><a href={`/patients/${id}`}>&lt; Back to Patient</a></p>
      <h1>Add History &amp; Risk</h1>

      <label>Encounter{' '}
        <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
          {encounters.map(e => (
            <option key={e.id} value={e.id}>{e.id}</option>
          ))}
        </select>
      </label>

      <div style={{ height: 12 }} />

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
        <label>Diabetes{' '}
          <select value={diabetes} onChange={e=>setDiabetes(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>HbA1c % <small style={{color:'#666'}}>Norm {NORM.HBA1C}</small>
          <input type="number" step="0.1" value={hba1c} onChange={e=>setHba1c(e.target.value)} />
        </label>

        <label>Hypertension{' '}
          <select value={hypertension} onChange={e=>setHypertension(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>Dyslipidemia{' '}
          <select value={dyslipidemia} onChange={e=>setDyslipidemia(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>CKD{' '}
          <select value={ckd} onChange={e=>setCkd(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>CKD Stage
          <input value={ckdStage} onChange={e=>setCkdStage(e.target.value)} />
        </label>

        <label>On Dialysis{' '}
          <select value={onDialysis} onChange={e=>setOnDialysis(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>Prior Contrast within 7 days{' '}
          <select value={priorContrast7d} onChange={e=>setPriorContrast7d(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Previous CIN{' '}
          <select value={prevCin} onChange={e=>setPrevCin(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>LVEF % <small style={{color:'#666'}}>Norm {NORM.LVEF}</small>
          <input type="number" step="1" value={lvef} onChange={e=>setLvef(e.target.value)} />
        </label>

        <label>Prior IHD / MI{' '}
          <select value={ihd} onChange={e=>setIhd(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>PAD{' '}
          <select value={pad} onChange={e=>setPad(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Cerebrovascular disease{' '}
          <select value={cva} onChange={e=>setCva(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>CHF NYHA III/IV{' '}
          <select value={chfNyha34} onChange={e=>setChfNyha34(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label>Anemia{' '}
          <select value={anemia} onChange={e=>setAnemia(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>Anemia Hb (g/dL) <small style={{color:'#666'}}>Ref {NORM.HGB}</small>
          <input type="number" step="0.1" value={hb} onChange={e=>setHb(e.target.value)} />
        </label>

        <label>Hypoalbuminemia{' '}
          <select value={hypoAlb} onChange={e=>setHypoAlb(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>Albumin (g/dL) <small style={{color:'#666'}}>Norm {NORM.ALB}</small>
          <input type="number" step="0.1" value={albumin} onChange={e=>setAlbumin(e.target.value)} />
        </label>

        <label>Baseline SCr (mg/dL) <small style={{color:'#666'}}>Ref {NORM.SCr}</small>
          <input type="number" step="0.01" value={scr} onChange={e=>setScr(e.target.value)} />
        </label>
        <label>Baseline eGFR <small style={{color:'#666'}}>Norm {NORM.EGFR}</small>
          <input type="number" step="1" value={egfr} onChange={e=>setEgfr(e.target.value)} />
        </label>

        <label>BUN (mg/dL) <small style={{color:'#666'}}>Norm {NORM.BUN}</small>
          <input type="number" step="1" value={bun} onChange={e=>setBun(e.target.value)} />
        </label>

        <label>Smoking{' '}
          <select value={smoking} onChange={e=>setSmoking(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>
        <label>Alcohol{' '}
          <select value={alcohol} onChange={e=>setAlcohol(e.target.value as Opt)}>
            <option>No</option><option>Yes</option>
          </select>
        </label>

        <label style={{ gridColumn: '1 / span 2' }}>
          Nephrotoxic drugs within 48h (list)
          <input value={nephro48h} onChange={e=>setNephro48h(e.target.value)} />
        </label>
      </div>

      <div style={{ height: 16 }} />
      <button disabled={loading} onClick={save}>{loading ? 'Saving…' : 'Save'}</button>
    </main>
  );
}
