// pages/scores/new.tsx
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';

type Opt = { value: string; label: string };
const YESNO: Opt[] = [{ value: 'No', label: 'No' }, { value: 'Yes', label: 'Yes' }];

export default function Scores() {
  const router = useRouter();

  // Pick encounter (required)
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('encounters')
      .select('id, admission_date, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data }) => setEncounters(data || []));
  }, []);

  /* ================= MEHRAN ================= */
  const [mHypo, setMHypo] = useState('No');
  const [mIabp, setMIabp] = useState('No');
  const [mChf, setMChf] = useState('No');
  const [mAge75, setMAge75] = useState('No');
  const [mAnemia, setMAnemia] = useState('No');
  const [mDm, setMDm] = useState('No');
  const [mContrastMl, setMContrastMl] = useState<string>('');
  const [mScrCat, setMScrCat] = useState('');

  const mehranPoints = useMemo(() => {
    let p = 0;
    if (mHypo === 'Yes') p += 5;
    if (mIabp === 'Yes') p += 5;
    if (mChf === 'Yes') p += 5;
    if (mAge75 === 'Yes') p += 4;
    if (mAnemia === 'Yes') p += 3;
    if (mDm === 'Yes') p += 3;
    const c = Math.max(0, Math.floor(Number(mContrastMl || '0') / 100));
    p += c;
    if (mScrCat === '1.5-2') p += 4;
    else if (mScrCat === '2-3') p += 8;
    else if (mScrCat === '>3') p += 11;
    return p;
  }, [mHypo, mIabp, mChf, mAge75, mAnemia, mDm, mContrastMl, mScrCat]);

  const mehranRisk = useMemo(() => {
    const s = mehranPoints;
    if (s <= 5) return { band: 'Low (0–5)', cin: '7.5%', dialysis: '0.04%' };
    if (s <= 10) return { band: 'Moderate (6–10)', cin: '14%', dialysis: '0.12%' };
    if (s <= 15) return { band: 'High (11–15)', cin: '26.1%', dialysis: '1.09%' };
    return { band: 'Very High (≥16)', cin: '57.3%', dialysis: '12.6%' };
  }, [mehranPoints]);

  /* =============== MEHRAN-2 (Model1 + Model2) =============== */
  const [m2Pres, setM2Pres] = useState('Stable/Asymptomatic angina');
  const [m2Egfr, setM2Egfr] = useState('>=60');
  const [m2Lvef40, setM2Lvef40] = useState('No');
  const [m2DmCat, setM2DmCat] = useState('None');
  const [m2HbLt11, setM2HbLt11] = useState('No');
  const [m2BasalG150, setM2BasalG150] = useState('No');
  const [m2ChfPres, setM2ChfPres] = useState('No');
  const [m2Age75, setM2Age75] = useState('No');

  const [m2ContrastCat, setM2ContrastCat] = useState('<100');
  const [m2Bleed, setM2Bleed] = useState('No');
  const [m2SlowNoFlow, setM2SlowNoFlow] = useState('No');
  const [m2Complex, setM2Complex] = useState('No');

  const m2PrePoints = useMemo(() => {
    let p = 0;
    if (m2Pres.toLowerCase().includes('unstable')) p += 2;
    else if (m2Pres.toLowerCase().includes('nstemi')) p += 4;
    else if (m2Pres.toLowerCase().includes('stemi')) p += 8;
    if (m2Egfr === '30-59') p += 1;
    else if (m2Egfr === '<30') p += 4;
    if (m2Lvef40 === 'Yes') p += 2;
    if (m2DmCat === 'Non-insulin') p += 1;
    else if (m2DmCat === 'Insulin') p += 2;
    if (m2HbLt11 === 'Yes') p += 2;
    if (m2BasalG150 === 'Yes') p += 1;
    if (m2ChfPres === 'Yes') p += 1;
    if (m2Age75 === 'Yes') p += 1;
    return p;
  }, [m2Pres, m2Egfr, m2Lvef40, m2DmCat, m2HbLt11, m2BasalG150, m2ChfPres, m2Age75]);

  const m2ProcPoints = useMemo(() => {
    let p = 0;
    if (m2ContrastCat === '100-199') p += 1;
    else if (m2ContrastCat === '200-299') p += 2;
    else if (m2ContrastCat === '>=300') p += 4;
    if (m2Bleed === 'Yes') p += 2;
    if (m2SlowNoFlow === 'Yes') p += 2;
    if (m2Complex === 'Yes') p += 1;
    return p;
  }, [m2ContrastCat, m2Bleed, m2SlowNoFlow, m2Complex]);

  const m2Total = m2PrePoints + m2ProcPoints;
  const m2Interpret = useMemo(() => {
    if (m2Total <= 2) return 'Low (0–2)';
    if (m2Total <= 7) return 'Moderate (3–7)';
    if (m2Total <= 11) return 'High (8–11)';
    return 'Very high (≥12)';
  }, [m2Total]);

  /* ================= ACEF ================= */
  const [acefAge, setAcefAge] = useState<string>('');
  const [acefLvef, setAcefLvef] = useState<string>('');
  const [acefScr, setAcefScr] = useState<string>('');

  const acefScore = useMemo(() => {
    const age = Number(acefAge || '0');
    const lvef = Number(acefLvef || '0');
    const scr = Number(acefScr || '0');
    if (age <= 0 || lvef <= 0) return 0;
    let s = age / lvef;
    if (scr > 2) s += 1;
    return Number(s.toFixed(2));
  }, [acefAge, acefLvef, acefScr]);

  const acefInterpret = useMemo(() => {
    const s = acefScore;
    if (s <= 1.0) return 'Low (≤1.0)';
    if (s <= 1.5) return 'Intermediate (1.1–1.5)';
    return 'High (>1.5)';
  }, [acefScore]);

  // ---------------- SAVE ----------------
  const save = async () => {
    if (!encounterId) { setMsg('Pick encounter'); return; }
    setMsg(null);
    setBusy(true);

    const { error } = await supabase.from('scores').insert({
      encounter_id: encounterId,

      // MEHRAN
      mehran_hypotension: mHypo,
      mehran_iabp: mIabp,
      mehran_chf: mChf,
      mehran_age_gt75: mAge75,
      mehran_anemia_hb_lt11: mAnemia,
      mehran_diabetes: mDm,
      mehran_contrast_ml: mContrastMl ? Number(mContrastMl) : null,
      mehran_baseline_scr_cat: mScrCat,
      mehran_total: mehranPoints,
      mehran_risk_band: mehranRisk.band,
      mehran_risk_cin_pct: mehranRisk.cin,
      mehran_risk_dialysis_pct: mehranRisk.dialysis,

      // MEHRAN-2
      m2_presentation: m2Pres,
      m2_egfr_cat: m2Egfr,
      m2_lvef_lt40: m2Lvef40,
      m2_diabetes_cat: m2DmCat,
      m2_hb_lt11: m2HbLt11,
      m2_basal_glucose_ge150: m2BasalG150,
      m2_chf_on_presentation: m2ChfPres,
      m2_age_gt75: m2Age75,
      m2_pre_points: m2PrePoints,

      m2_contrast_cat: m2ContrastCat,
      m2_procedural_bleed: m2Bleed,
      m2_slow_no_flow: m2SlowNoFlow,
      m2_complex_anatomy: m2Complex,
      m2_proc_points: m2ProcPoints,

      m2_total: m2Total,
      m2_interpretation: m2Interpret,

      // ACEF
      acef_age_years: acefAge ? Number(acefAge) : null,
      acef_lvef_pct: acefLvef ? Number(acefLvef) : null,
      acef_scr_mg_dl: acefScr ? Number(acefScr) : null,
      acef_score: acefScore,
      acef_interpretation: acefInterpret
    });

    setBusy(false);
    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  // -------------- UI --------------
  return (
    <main className="min-h-screen bg-base-200 p-6">
      <div className="container mx-auto max-w-5xl">
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h1 className="text-2xl font-semibold mb-4">Scores — Mehran, Mehran-2, ACEF</h1>

            <div className="form-control mb-4">
              <label className="label"><span className="label-text">Encounter</span></label>
              <select className="select select-bordered" value={encounterId} onChange={e => setEncounterId(e.target.value)}>
                <option value="">-- Select --</option>
                {encounters.map((e: any) => (
                  <option key={e.id} value={e.id}>
                    {`${e.patients?.initials ?? 'NoInit'} — ${e.admission_date ? new Date(e.admission_date).toISOString().slice(0,10) : (e.created_at ? new Date(e.created_at).toISOString().slice(0,10) : e.id)}`}
                  </option>
                ))}
              </select>
            </div>

            {/* MEHRAN */}
            <section className="border rounded-md p-4 mb-4">
              <h3 className="font-medium mb-2">1) Mehran (2004)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="label"><span className="label-text">Hypotension</span></label>
                  <select className="select select-bordered w-full" value={mHypo} onChange={e => setMHypo(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
                <div>
                  <label className="label"><span className="label-text">IABP used</span></label>
                  <select className="select select-bordered w-full" value={mIabp} onChange={e => setMIabp(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>

                <div>
                  <label className="label"><span className="label-text">CHF (severe)</span></label>
                  <select className="select select-bordered w-full" value={mChf} onChange={e => setMChf(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
                <div>
                  <label className="label"><span className="label-text">Age &gt;75</span></label>
                  <select className="select select-bordered w-full" value={mAge75} onChange={e => setMAge75(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>

                <div>
                  <label className="label"><span className="label-text">Anemia (Hb &lt;11)</span></label>
                  <select className="select select-bordered w-full" value={mAnemia} onChange={e => setMAnemia(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
                <div>
                  <label className="label"><span className="label-text">Diabetes</span></label>
                  <select className="select select-bordered w-full" value={mDm} onChange={e => setMDm(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>

                <div>
                  <label className="label"><span className="label-text">Contrast volume (mL)</span></label>
                  <input className="input input-bordered w-full" type="number" value={mContrastMl} onChange={e => setMContrastMl(e.target.value)} />
                  <small className="text-sm">1 point per 100 mL</small>
                </div>

                <div>
                  <label className="label"><span className="label-text">Baseline SCr category</span></label>
                  <select className="select select-bordered w-full" value={mScrCat} onChange={e => setMScrCat(e.target.value)}>
                    <option value="">-- Select --</option>
                    <option value="1.5-2">1.5–2 mg/dL (4 pts)</option>
                    <option value="2-3">2.0–3.0 mg/dL (8 pts)</option>
                    <option value=">3">&gt;3.0 mg/dL (11 pts)</option>
                  </select>
                </div>
              </div>

              <div className="mt-3">
                <div className="badge badge-outline mr-2">Total: {mehranPoints}</div>
                <div className="badge badge-accent mr-2">{mehranRisk.band}</div>
                <small className="ml-2">CIN: {mehranRisk.cin} · Dialysis: {mehranRisk.dialysis}</small>
              </div>
            </section>

            {/* MEHRAN-2 */}
            <section className="border rounded-md p-4 mb-4">
              <h3 className="font-medium mb-2">2) Mehran-2</h3>

              <div className="text-sm font-medium mb-2">Pre-procedural (Model-1)</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="label"><span className="label-text">Presentation</span></label>
                  <select className="select select-bordered w-full" value={m2Pres} onChange={e => setM2Pres(e.target.value)}>
                    <option>Stable/Asymptomatic angina</option>
                    <option>Unstable angina</option>
                    <option>NSTEMI</option>
                    <option>STEMI</option>
                  </select>
                </div>
                <div>
                  <label className="label"><span className="label-text">eGFR category</span></label>
                  <select className="select select-bordered w-full" value={m2Egfr} onChange={e => setM2Egfr(e.target.value)}>
                    <option value=">=60">&ge;60</option>
                    <option value="30-59">30–59</option>
                    <option value="<30">&lt;30</option>
                  </select>
                </div>

                <div>
                  <label className="label"><span className="label-text">LVEF &lt;40%</span></label>
                  <select className="select select-bordered w-full" value={m2Lvef40} onChange={e => setM2Lvef40(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
                <div>
                  <label className="label"><span className="label-text">Diabetes category</span></label>
                  <select className="select select-bordered w-full" value={m2DmCat} onChange={e => setM2DmCat(e.target.value)}>
                    <option>None</option>
                    <option>Non-insulin</option>
                    <option>Insulin</option>
                  </select>
                </div>

                <div>
                  <label className="label"><span className="label-text">Hb &lt;11 g/dL</span></label>
                  <select className="select select-bordered w-full" value={m2HbLt11} onChange={e => setM2HbLt11(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
                <div>
                  <label className="label"><span className="label-text">Basal glucose &ge;150</span></label>
                  <select className="select select-bordered w-full" value={m2BasalG150} onChange={e => setM2BasalG150(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>

                <div>
                  <label className="label"><span className="label-text">CHF on presentation</span></label>
                  <select className="select select-bordered w-full" value={m2ChfPres} onChange={e => setM2ChfPres(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
                <div>
                  <label className="label"><span className="label-text">Age &gt;75</span></label>
                  <select className="select select-bordered w-full" value={m2Age75} onChange={e => setM2Age75(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
              </div>

              <div className="mt-3 text-sm"><b>Pre-procedural points:</b> {m2PrePoints}</div>

              <div className="divider"></div>

              <div className="text-sm font-medium mb-2">Procedural (Model-2)</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="label"><span className="label-text">Contrast category</span></label>
                  <select className="select select-bordered w-full" value={m2ContrastCat} onChange={e => setM2ContrastCat(e.target.value)}>
                    <option value="<100">&lt;100 mL</option>
                    <option value="100-199">100–199 mL</option>
                    <option value="200-299">200–299 mL</option>
                    <option value=">=300">&ge;300 mL</option>
                  </select>
                </div>
                <div>
                  <label className="label"><span className="label-text">Procedural bleed</span></label>
                  <select className="select select-bordered w-full" value={m2Bleed} onChange={e => setM2Bleed(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>

                <div>
                  <label className="label"><span className="label-text">Slow/no flow</span></label>
                  <select className="select select-bordered w-full" value={m2SlowNoFlow} onChange={e => setM2SlowNoFlow(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
                <div>
                  <label className="label"><span className="label-text">Complex anatomy</span></label>
                  <select className="select select-bordered w-full" value={m2Complex} onChange={e => setM2Complex(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                </div>
              </div>

              <div className="mt-3">
                <div className="badge badge-outline mr-2">Procedural points: {m2ProcPoints}</div>
                <div className="badge badge-success mr-2">Total: {m2Total}</div>
                <small className="ml-2">Interpretation: {m2Interpret}</small>
              </div>
            </section>

            {/* ACEF */}
            <section className="border rounded-md p-4 mb-4">
              <h3 className="font-medium mb-2">3) ACEF</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="label"><span className="label-text">Age (years)</span></label>
                  <input className="input input-bordered w-full" type="number" value={acefAge} onChange={e => setAcefAge(e.target.value)} />
                </div>
                <div>
                  <label className="label"><span className="label-text">LVEF (%)</span></label>
                  <input className="input input-bordered w-full" type="number" value={acefLvef} onChange={e => setAcefLvef(e.target.value)} />
                </div>
                <div>
                  <label className="label"><span className="label-text">Serum creatinine (mg/dL)</span></label>
                  <input className="input input-bordered w-full" type="number" step="0.1" value={acefScr} onChange={e => setAcefScr(e.target.value)} />
                </div>
              </div>

              <div className="mt-3">
                <div className="badge badge-outline mr-2">ACEF = {acefScore}</div>
                <small className="ml-2">{acefInterpret}</small>
              </div>
            </section>

            <div className="flex justify-end gap-3">
              <button className="btn btn-ghost" onClick={() => router.back()}>Cancel</button>
              <button className={`btn btn-primary ${busy ? 'loading' : ''}`} onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save all scores'}</button>
            </div>

            {msg && <div className={`mt-3 ${msg === 'Saved' ? 'text-green-600' : 'text-red-600'}`}>{msg}</div>}
          </div>
        </div>
      </div>
    </main>
  );
}
