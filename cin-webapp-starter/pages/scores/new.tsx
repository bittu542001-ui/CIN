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

  useEffect(() => {
    supabase
      .from('encounters')
      .select('id, admission_date, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data }) => setEncounters(data || []));
  }, []);

  /* =========================================================
     1) MEHRAN 2004  (exact to your CRF)
     Predictors & points:
      - Hypotension (5)
      - IABP during procedure (5)
      - CHF (5)
      - Age >75 (4)
      - Anemia = Hb <11 g/dL (3)
      - Diabetes (3)
      - Contrast volume: 1 point per 100 mL (floor)
      - Baseline SCr: 1.5–2 -> 4; 2–3 -> 8; >3 -> 11
     Risk stratification (CIN / dialysis):
      Low 0–5: 7.5% / 0.04%
      Moderate 6–10: 14% / 0.12%
      High 11–15: 26.1% / 1.09%
      Very High ≥16: 57.3% / 12.6%
  ========================================================== */
  const [mHypo, setMHypo] = useState('No');
  const [mIabp, setMIabp] = useState('No');
  const [mChf, setMChf] = useState('No');
  const [mAge75, setMAge75] = useState('No');
  const [mAnemia, setMAnemia] = useState('No');
  const [mDm, setMDm] = useState('No');
  const [mContrastMl, setMContrastMl] = useState<string>('');
  const [mScrCat, setMScrCat] = useState(''); // "1.5-2" | "2-3" | ">3"

  const mehranPoints = useMemo(() => {
    let p = 0;
    if (mHypo === 'Yes') p += 5;
    if (mIabp === 'Yes') p += 5;
    if (mChf === 'Yes') p += 5;
    if (mAge75 === 'Yes') p += 4;
    if (mAnemia === 'Yes') p += 3;
    if (mDm === 'Yes') p += 3;
    const c = Math.max(0, Math.floor(Number(mContrastMl || '0') / 100));
    p += c; // 1 point per 100 mL
    if (mScrCat === '1.5-2') p += 4;
    else if (mScrCat === '2-3') p += 8;
    else if (mScrCat === '>3') p += 11;
    return p;
  }, [mHypo, mIabp, mChf, mAge75, mAnemia, mDm, mContrastMl, mScrCat]);

  const mehranRisk = useMemo(() => {
    // returns {band, cin, dialysis}
    const s = mehranPoints;
    if (s <= 5) return { band: 'Low (0–5)', cin: '7.5%', dialysis: '0.04%' };
    if (s <= 10) return { band: 'Moderate (6–10)', cin: '14%', dialysis: '0.12%' };
    if (s <= 15) return { band: 'High (11–15)', cin: '26.1%', dialysis: '1.09%' };
    return { band: 'Very High (≥16)', cin: '57.3%', dialysis: '12.6%' };
  }, [mehranPoints]);

  /* =========================================================
     2) MEHRAN-2  (pre-procedural Model 1 + procedural Model 2)
     Model 1 (pre):
      Presentation: Stable 0 | UA 2 | NSTEMI 4 | STEMI 8
      eGFR: ≥60 ->0 | 30–59 ->1 | <30 ->4
      LVEF <40% ->2
      Diabetes: None 0 | Non-insulin 1 | Insulin 2
      Hb <11 ->2
      Basal glucose ≥150 ->1
      CHF on presentation ->1
      Age >75 ->1
     Model 2 (procedural):
      Contrast: <100 ->0 | 100–199 ->1 | 200–299 ->2 | ≥300 ->4
      Procedural bleed ->2
      Slow/no flow post-procedure ->2
      Complex anatomy ->1
     Interpretation (total):
      Low 0–2 | Moderate 3–7 | High 8–11 | Very high ≥12
  ========================================================== */
  // Model 1
  const [m2Pres, setM2Pres] = useState('Stable/Asymptomatic angina');
  const [m2Egfr, setM2Egfr] = useState('>=60');
  const [m2Lvef40, setM2Lvef40] = useState('No');
  const [m2DmCat, setM2DmCat] = useState('None');
  const [m2HbLt11, setM2HbLt11] = useState('No');
  const [m2BasalG150, setM2BasalG150] = useState('No');
  const [m2ChfPres, setM2ChfPres] = useState('No');
  const [m2Age75, setM2Age75] = useState('No');

  // Model 2
  const [m2ContrastCat, setM2ContrastCat] = useState('<100');
  const [m2Bleed, setM2Bleed] = useState('No');
  const [m2SlowNoFlow, setM2SlowNoFlow] = useState('No');
  const [m2Complex, setM2Complex] = useState('No');

  const m2PrePoints = useMemo(() => {
    let p = 0;
    // Presentation
    if (m2Pres.toLowerCase().includes('unstable')) p += 2;
    else if (m2Pres.toLowerCase().includes('nstemi')) p += 4;
    else if (m2Pres.toLowerCase().includes('stemi')) p += 8;
    // eGFR
    if (m2Egfr === '30-59') p += 1;
    else if (m2Egfr === '<30') p += 4;
    // others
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

  /* =========================================================
     3) ACEF  (exact to your CRF)
     ACEF = Age (years) / LVEF (%) + (SCr >2 mg/dL ? 1 : 0)
     Interpretation:
      ≤1.0 Low | 1.1–1.5 Intermediate | >1.5 High
  ========================================================== */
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
  const [msg, setMsg] = useState<string | null>(null);
  const save = async () => {
    if (!encounterId) { setMsg('Pick encounter'); return; }
    setMsg(null);

    const { error } = await supabase.from('scores').insert({
      encounter_id: encounterId,

      // MEHRAN components + result
      mehran_hypotension: mHypo,
      mehran_iabp: mIabp,
      mehran_chf: mChf,
      mehran_age_gt75: mAge75,
      mehran_anemia_hb_lt11: mAnemia,
      mehran_diabetes: mDm,
      mehran_contrast_ml: mContrastMl ? Number(mContrastMl) : null,
      mehran_baseline_scr_cat: mScrCat, // "1.5-2" | "2-3" | ">3"
      mehran_total: mehranPoints,
      mehran_risk_band: mehranRisk.band,
      mehran_risk_cin_pct: mehranRisk.cin,
      mehran_risk_dialysis_pct: mehranRisk.dialysis,

      // MEHRAN-2 Model 1 + Model 2 + totals
      m2_presentation: m2Pres,
      m2_egfr_cat: m2Egfr,             // ">=60"|"30-59"|"<30"
      m2_lvef_lt40: m2Lvef40,          // Yes/No
      m2_diabetes_cat: m2DmCat,        // None|Non-insulin|Insulin
      m2_hb_lt11: m2HbLt11,            // Yes/No
      m2_basal_glucose_ge150: m2BasalG150, // Yes/No
      m2_chf_on_presentation: m2ChfPres,   // Yes/No
      m2_age_gt75: m2Age75,            // Yes/No
      m2_pre_points: m2PrePoints,

      m2_contrast_cat: m2ContrastCat,  // "<100"|"100-199"|"200-299"|">=300"
      m2_procedural_bleed: m2Bleed,    // Yes/No
      m2_slow_no_flow: m2SlowNoFlow,   // Yes/No
      m2_complex_anatomy: m2Complex,   // Yes/No
      m2_proc_points: m2ProcPoints,

      m2_total: m2Total,
      m2_interpretation: m2Interpret,

      // ACEF inputs + result
      acef_age_years: acefAge ? Number(acefAge) : null,
      acef_lvef_pct: acefLvef ? Number(acefLvef) : null,
      acef_scr_mg_dl: acefScr ? Number(acefScr) : null,
      acef_score: acefScore,
      acef_interpretation: acefInterpret
    });

    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  // -------------- UI --------------
  return (
    <main style={{ padding: 16 }}>
      <h1>Scores — Mehran, Mehran-2, ACEF</h1>

      <div style={{ display: 'grid', gap: 12, maxWidth: 920 }}>
        <label>Encounter
          <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
            <option value="">-- Select --</option>
            {encounters.map((e: any) => (
              <option key={e.id} value={e.id}>
                {e.patients?.initials || 'NoInit'} — {e.admission_date || 'no date'}
              </option>
            ))}
          </select>
        </label>

        {/* MEHRAN */}
        <section style={{ border: '1px solid #ddd', padding: 12 }}>
          <h3>1) Mehran (2004)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label>Hypotension
              <select value={mHypo} onChange={e => setMHypo(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>IABP used during procedure
              <select value={mIabp} onChange={e => setMIabp(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>CHF (NYHA III/IV or pulmonary edema)
              <select value={mChf} onChange={e => setMChf(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Age &gt;75 years
              <select value={mAge75} onChange={e => setMAge75(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Anemia (Hb &lt;11 g/dL)
              <select value={mAnemia} onChange={e => setMAnemia(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Diabetes (any treatment)
              <select value={mDm} onChange={e => setMDm(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Contrast volume (mL)
              <input type="number" value={mContrastMl} onChange={e => setMContrastMl(e.target.value)} />
              <small> 1 point / 100 mL</small>
            </label>
            <label>Baseline SCr category
              <select value={mScrCat} onChange={e => setMScrCat(e.target.value)}>
                <option value="">-- Select --</option>
                <option value="1.5-2">1.5–2 mg/dL (4 pts)</option>
                <option value="2-3">2.0–3.0 mg/dL (8 pts)</option>
                <option value=">3">&gt;3.0 mg/dL (11 pts)</option>
              </select>
            </label>
          </div>

          <p><b>Total Mehran Score:</b> {mehranPoints}</p>
          <p><b>Risk band:</b> {mehranRisk.band} — <b>Risk of CIN:</b> {mehranRisk.cin} — <b>Risk of Dialysis:</b> {mehranRisk.dialysis}</p>
        </section>

        {/* MEHRAN-2 */}
        <section style={{ border: '1px solid #ddd', padding: 12 }}>
          <h3>2) Mehran-2</h3>
          <h4>Pre-procedural (Model-1)</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label>Presentation
              <select value={m2Pres} onChange={e => setM2Pres(e.target.value)}>
                <option>Stable/Asymptomatic angina</option>
                <option>Unstable angina</option>
                <option>NSTEMI</option>
                <option>STEMI</option>
              </select>
            </label>
            <label>eGFR category
              <select value={m2Egfr} onChange={e => setM2Egfr(e.target.value)}>
                <option value=">=60">&ge;60 mL/min/1.73m²</option>
                <option value="30-59">30–59 mL/min/1.73m²</option>
                <option value="<30">&lt;30 mL/min/1.73m²</option>
              </select>
            </label>
            <label>LVEF &lt;40%
              <select value={m2Lvef40} onChange={e => setM2Lvef40(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Diabetes category
              <select value={m2DmCat} onChange={e => setM2DmCat(e.target.value)}>
                <option>None</option>
                <option>Non-insulin</option>
                <option>Insulin</option>
              </select>
            </label>
            <label>Hemoglobin &lt;11 g/dL
              <select value={m2HbLt11} onChange={e => setM2HbLt11(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Basal glucose &ge;150 mg/dL
              <select value={m2BasalG150} onChange={e => setM2BasalG150(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>CHF on presentation
              <select value={m2ChfPres} onChange={e => setM2ChfPres(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Age &gt;75
              <select value={m2Age75} onChange={e => setM2Age75(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
          </div>
          <p><b>Pre-procedural points:</b> {m2PrePoints}</p>

          <h4>Procedural (Model-2)</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label>Contrast category
              <select value={m2ContrastCat} onChange={e => setM2ContrastCat(e.target.value)}>
                <option value="<100">&lt;100 mL (0)</option>
                <option value="100-199">100–199 mL (1)</option>
                <option value="200-299">200–299 mL (2)</option>
                <option value=">=300">&ge;300 mL (4)</option>
              </select>
            </label>
            <label>Procedural bleed
              <select value={m2Bleed} onChange={e => setM2Bleed(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Slow / no flow post-procedure
              <select value={m2SlowNoFlow} onChange={e => setM2SlowNoFlow(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>Complex anatomy
              <select value={m2Complex} onChange={e => setM2Complex(e.target.value)}>{YESNO.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
          </div>
          <p><b>Procedural points:</b> {m2ProcPoints}</p>

          <p><b>Total Mehran-2 score:</b> {m2Total} — <b>Interpretation:</b> {m2Interpret}</p>
        </section>

        {/* ACEF */}
        <section style={{ border: '1px solid #ddd', padding: 12 }}>
          <h3>3) ACEF</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <label>Age (years)
              <input type="number" value={acefAge} onChange={e => setAcefAge(e.target.value)} />
            </label>
            <label>LVEF (%)
              <input type="number" value={acefLvef} onChange={e => setAcefLvef(e.target.value)} />
            </label>
            <label>Serum Creatinine (mg/dL)
              <input type="number" step="0.1" value={acefScr} onChange={e => setAcefScr(e.target.value)} />
            </label>
          </div>
          <p><b>ACEF = Age/LVEF + (SCr &gt;2 ? 1 : 0) =&nbsp;{acefScore}</b> — <b>{acefInterpret}</b></p>
        </section>

        <button onClick={save}>Save all scores</button>
        {msg && <p style={{ color: msg === 'Saved' ? 'green' : 'crimson' }}>{msg}</p>}
      </div>
    </main>
  );
}
