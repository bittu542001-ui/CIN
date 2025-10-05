// pages/history-risk/new.tsx
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type Opt = 'Yes' | 'No';

const NORM = {
  HBA1C: '4.0–5.6 %',
  LVEF: '50–70 %',
  HGB: '12–17.5 g/dL',
  ALB: '3.5–5.0 g/dL',
  SCr: '≈0.6–1.3 mg/dL',
  EGFR: '≥60 mL/min/1.73m²',
  BUN: '7–20 mg/dL',
};

export default function NewHistoryRisk() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');
  const [busy, setBusy] = useState(false);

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

  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // Load encounters (latest first)
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('encounter load error', error);
        return;
      }
      setEncounters(data ?? []);
      if ((data ?? []).length > 0) setEncounterId(String((data as any[])[0].id));
    })();
  }, []);

  const save = async () => {
    if (!encounterId) { alert('Pick an encounter'); return; }
    setBusy(true);
    const { error } = await supabase.from('history_risk').upsert(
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
    setBusy(false);
    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main className="min-h-screen bg-base-200 p-6">
      <div className="container mx-auto max-w-4xl">
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h1 className="text-2xl font-semibold mb-4">Add History &amp; Risk</h1>

            <div className="form-control mb-4">
              <label className="label"><span className="label-text">Encounter</span></label>
              <select
                className="select select-bordered"
                value={encounterId}
                onChange={e => setEncounterId(e.target.value)}
              >
                <option value="">-- Select encounter --</option>
                {encounters.map(e => (
                  <option key={e.id} value={e.id}>
                    {e.id} {e.created_at ? `— ${new Date(e.created_at).toISOString().slice(0,10)}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Row 1 */}
              <div>
                <label className="label"><span className="label-text">Diabetes</span></label>
                <select className="select select-bordered" value={diabetes} onChange={e=>setDiabetes(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">HbA1c %</span>
                  <span className="badge badge-ghost ml-2 text-xs">{NORM.HBA1C}</span>
                </label>
                <input className="input input-bordered" type="number" step="0.1" value={hba1c} onChange={e=>setHba1c(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">Hypertension</span></label>
                <select className="select select-bordered" value={hypertension} onChange={e=>setHypertension(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Dyslipidemia</span></label>
                <select className="select select-bordered" value={dyslipidemia} onChange={e=>setDyslipidemia(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">CKD</span></label>
                <select className="select select-bordered" value={ckd} onChange={e=>setCkd(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">CKD Stage</span></label>
                <input className="input input-bordered" value={ckdStage} onChange={e=>setCkdStage(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">On Dialysis</span></label>
                <select className="select select-bordered" value={onDialysis} onChange={e=>setOnDialysis(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Prior contrast (7d)</span></label>
                <select className="select select-bordered" value={priorContrast7d} onChange={e=>setPriorContrast7d(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Previous CIN</span></label>
                <select className="select select-bordered" value={prevCin} onChange={e=>setPrevCin(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">LVEF %</span>
                  <span className="badge badge-ghost ml-2 text-xs">{NORM.LVEF}</span>
                </label>
                <input className="input input-bordered" type="number" value={lvef} onChange={e=>setLvef(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">Prior IHD / MI</span></label>
                <select className="select select-bordered" value={ihd} onChange={e=>setIhd(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">PAD</span></label>
                <select className="select select-bordered" value={pad} onChange={e=>setPad(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Cerebrovascular disease</span></label>
                <select className="select select-bordered" value={cva} onChange={e=>setCva(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">CHF NYHA III/IV</span></label>
                <select className="select select-bordered" value={chfNyha34} onChange={e=>setChfNyha34(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Anemia</span></label>
                <select className="select select-bordered" value={anemia} onChange={e=>setAnemia(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Anemia Hb (g/dL)</span>
                  <span className="badge badge-ghost ml-2 text-xs">{NORM.HGB}</span>
                </label>
                <input className="input input-bordered" type="number" step="0.1" value={hb} onChange={e=>setHb(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">Hypoalbuminemia</span></label>
                <select className="select select-bordered" value={hypoAlb} onChange={e=>setHypoAlb(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Albumin (g/dL)</span>
                  <span className="badge badge-ghost ml-2 text-xs">{NORM.ALB}</span>
                </label>
                <input className="input input-bordered" type="number" step="0.1" value={albumin} onChange={e=>setAlbumin(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">Baseline SCr (mg/dL)</span>
                  <span className="badge badge-ghost ml-2 text-xs">{NORM.SCr}</span>
                </label>
                <input className="input input-bordered" type="number" step="0.01" value={scr} onChange={e=>setScr(e.target.value)} />
              </div>
              <div>
                <label className="label"><span className="label-text">Baseline eGFR</span>
                  <span className="badge badge-ghost ml-2 text-xs">{NORM.EGFR}</span>
                </label>
                <input className="input input-bordered" type="number" step="1" value={egfr} onChange={e=>setEgfr(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">BUN (mg/dL)</span>
                  <span className="badge badge-ghost ml-2 text-xs">{NORM.BUN}</span>
                </label>
                <input className="input input-bordered" type="number" step="1" value={bun} onChange={e=>setBun(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">Smoking</span></label>
                <select className="select select-bordered" value={smoking} onChange={e=>setSmoking(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Alcohol</span></label>
                <select className="select select-bordered" value={alcohol} onChange={e=>setAlcohol(e.target.value as Opt)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="label"><span className="label-text">Nephrotoxic drugs within 48h (list)</span></label>
                <input className="input input-bordered w-full" value={nephro48h} onChange={e=>setNephro48h(e.target.value)} />
              </div>
            </div>

            <div className="mt-6 card-actions justify-end">
              <button className={`btn btn-primary ${busy ? 'loading' : ''}`} onClick={save} disabled={busy}>
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
