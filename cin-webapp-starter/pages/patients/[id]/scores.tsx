import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../../lib/supabase';

// small types for yes/no selects
type OptYN = 'Yes' | 'No';
const yesno: OptYN[] = ['No', 'Yes'];

// ------- helpers
const num = (v: string) => (v.trim() === '' ? null : Number(v));

// Risk band (Mehran 2004)
function mehranBand(total: number) {
  if (total <= 5) return { band: 'Low (0–5)', cin: 7.5, dialysis: 0.04 };
  if (total <= 10) return { band: 'Moderate (6–10)', cin: 14.0, dialysis: 0.12 };
  if (total <= 15) return { band: 'High (11–15)', cin: 26.1, dialysis: 1.09 };
  return { band: 'Very high (≥16)', cin: 57.3, dialysis: 12.6 };
}

// Mehran-2 interpretation (per your CRF)
function mehran2Interp(total: number) {
  if (total <= 2) return 'Low (0–2)';
  if (total <= 7) return 'Moderate (3–7)';
  if (total <= 11) return 'High (8–11)';
  return 'Very high (≥12)';
}

// ACEF band (commonly used)
function acefBand(score: number) {
  if (score <= 1.0) return 'Low (≤1.0)';
  if (score <= 1.5) return 'Intermediate (1.1–1.5)';
  return 'High (>1.5)';
}

export default function PatientScores() {
  const router = useRouter();
  const { id } = router.query;                // patient_id
  const patientId = Array.isArray(id) ? id[0] : id;

  // ----- Encounters list & selected encounter
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  // ----- Mehran (2004)
  const [mHypo, setMHypo] = useState<OptYN>('No');
  const [mIabp, setMIabp] = useState<OptYN>('No');
  const [mChf, setMChf] = useState<OptYN>('No');
  const [mAge75, setMAge75] = useState<OptYN>('No');
  const [mAnemia, setMAnemia] = useState<OptYN>('No');
  const [mDm, setMDm] = useState<OptYN>('No');
  const [mContrast, setMContrast] = useState<string>(''); // mL
  const [mScrCat, setMScrCat] = useState<'1.5–2.0' | '2.0–3.0' | '>3.0' | ''>('');

  // ----- Mehran-2 (Model-1 / pre-proc)
  const [m2Pres, setM2Pres] = useState<'Stable/Asymptomatic angina'|'Unstable angina'|'NSTEMI'|'STEMI'>('Stable/Asymptomatic angina');
  const [m2Lvef40, setM2Lvef40] = useState<OptYN>('No');
  const [m2Hb11, setM2Hb11] = useState<OptYN>('No');
  const [m2Chf, setM2Chf] = useState<OptYN>('No');
  const [m2EgfrCat, setM2EgfrCat] = useState<'≥60 mL/min/1.73m²'|'30–59 mL/min/1.73m²'|'<30 mL/min/1.73m²'>('≥60 mL/min/1.73m²');
  const [m2DmCat, setM2DmCat] = useState<'None'|'Non-insulin'|'Insulin'>('None');
  const [m2Gluc150, setM2Gluc150] = useState<OptYN>('No');
  const [m2Age75, setM2Age75] = useState<OptYN>('No');
  // ----- Mehran-2 (Model-2 / procedural)
  const [m2ContrastCat, setM2ContrastCat] = useState<'<100 mL (0)'|'100–199 mL (1)'|'200–299 mL (2)'|'≥300 mL (4)'>('<100 mL (0)');
  const [m2Bleed, setM2Bleed] = useState<OptYN>('No');
  const [m2Slow, setM2Slow] = useState<OptYN>('No');
  const [m2Complex, setM2Complex] = useState<OptYN>('No');

  // ----- ACEF
  const [acefAge, setAcefAge] = useState<string>('');     // years
  const [acefLvef, setAcefLvef] = useState<string>('');   // %
  const [acefScr, setAcefScr] = useState<string>('');     // mg/dL

  // ====== derived/calculated values ======
  const mehranTotal = useMemo(() => {
    let t = 0;
    if (mHypo === 'Yes') t += 5;
    if (mIabp === 'Yes') t += 5;
    if (mChf === 'Yes') t += 5;
    if (mAge75 === 'Yes') t += 4;
    if (mAnemia === 'Yes') t += 3;
    if (mDm === 'Yes') t += 3;
    // contrast: 1 point per 100 mL
    const c = Number(mContrast || '0');
    t += Math.floor(c / 100);
    // SCr category adds 4/8/11
    if (mScrCat === '1.5–2.0') t += 4;
    else if (mScrCat === '2.0–3.0') t += 8;
    else if (mScrCat === '>3.0') t += 11;
    return t;
  }, [mHypo, mIabp, mChf, mAge75, mAnemia, mDm, mContrast, mScrCat]);

  const mehranInfo = useMemo(() => mehranBand(mehranTotal), [mehranTotal]);

  const mehran2Model1 = useMemo(() => {
    let t = 0;
    // presentation
    t += (m2Pres === 'Unstable angina') ? 2 : (m2Pres === 'NSTEMI') ? 4 : (m2Pres === 'STEMI') ? 8 : 0;
    // eGFR
    t += (m2EgfrCat === '30–59 mL/min/1.73m²') ? 1 : (m2EgfrCat === '<30 mL/min/1.73m²') ? 4 : 0;
    // LVEF < 40%
    if (m2Lvef40 === 'Yes') t += 2;
    // Diabetes
    t += (m2DmCat === 'Non-insulin') ? 1 : (m2DmCat === 'Insulin') ? 2 : 0;
    // Hemoglobin <11
    if (m2Hb11 === 'Yes') t += 2;
    // CHF on presentation
    if (m2Chf === 'Yes') t += 1;
    // Basal glucose ≥150
    if (m2Gluc150 === 'Yes') t += 1;
    // Age >75
    if (m2Age75 === 'Yes') t += 1;
    return t;
  }, [m2Pres, m2EgfrCat, m2Lvef40, m2DmCat, m2Hb11, m2Chf, m2Gluc150, m2Age75]);

  const mehran2Model2 = useMemo(() => {
    let t = 0;
    // Contrast category mapped to 0/1/2/4
    t += m2ContrastCat === '100–199 mL (1)' ? 1
      : m2ContrastCat === '200–299 mL (2)' ? 2
      : m2ContrastCat === '≥300 mL (4)' ? 4 : 0;
    if (m2Bleed === 'Yes') t += 2;
    if (m2Slow === 'Yes') t += 2;
    if (m2Complex === 'Yes') t += 1;
    return t;
  }, [m2ContrastCat, m2Bleed, m2Slow, m2Complex]);

  const mehran2Total = mehran2Model1 + mehran2Model2;
  const mehran2Text = mehran2Interp(mehran2Total);

  const acef = useMemo(() => {
    const age = Number(acefAge || '0');
    const lvef = Number(acefLvef || '0');
    const scr = Number(acefScr || '0');
    if (!age || !lvef) return 0;
    const add = scr > 2.0 ? 1 : 0;
    return age / lvef + add;
  }, [acefAge, acefLvef, acefScr]);
  const acefText = acefBand(acef);

  // ====== load encounters for this patient ======
  useEffect(() => {
    if (!patientId) return;
    (async () => {
      setLoading(true);
      // get all columns; sort by any date-like column we can find
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', patientId);

      if (error) {
        alert(error.message);
        setLoading(false);
        return;
      }

      const getTime = (e: any) =>
        new Date(e.date || e.encounter_date || e.performed_at || e.created_at || 0).getTime();
      const list = (data ?? []).sort((a, b) => getTime(b) - getTime(a));
      setEncounters(list);
      if (list.length > 0) setEncounterId(list[0].id);
      setLoading(false);
    })();
  }, [patientId]);

  // ====== load existing scores row when encounter changes ======
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('scores')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      if (error && (error as any).code !== 'PGRST116') {
        alert(error.message);
        setLoading(false);
        return;
      }

      if (data) {
        // populate form from existing row
        setMHypo(data.m_hypotension ? 'Yes' : 'No');
        setMIabp(data.m_iabp ? 'Yes' : 'No');
        setMChf(data.m_chf ? 'Yes' : 'No');
        setMAge75(data.m_age75 ? 'Yes' : 'No');
        setMAnemia(data.m_anemia ? 'Yes' : 'No');
        setMDm(data.m_diabetes ? 'Yes' : 'No');
        setMContrast(data.m_contrast_ml?.toString() ?? '');
        setMScrCat(data.m_scr_cat || '');

        setM2Pres(data.m2_presentation || 'Stable/Asymptomatic angina');
        setM2Lvef40(data.m2_lvef_lt40 ? 'Yes' : 'No');
        setM2Hb11(data.m2_hb_lt11 ? 'Yes' : 'No');
        setM2Chf(data.m2_chf ? 'Yes' : 'No');
        setM2EgfrCat(data.m2_egfr_cat || '≥60 mL/min/1.73m²');
        setM2DmCat(data.m2_dm_cat || 'None');
        setM2Gluc150(data.m2_glucose_ge150 ? 'Yes' : 'No');
        setM2Age75(data.m2_age75 ? 'Yes' : 'No');

        // procedural
        setM2ContrastCat(
          data.m2_contrast_cat || '<100 mL (0)'
        );
        setM2Bleed(data.m2_bleed ? 'Yes' : 'No');
        setM2Slow(data.m2_slow_flow ? 'Yes' : 'No');
        setM2Complex(data.m2_complex ? 'Yes' : 'No');

        setAcefAge(data.acef_age?.toString() ?? '');
        setAcefLvef(data.acef_lvef?.toString() ?? '');
        setAcefScr(data.acef_scr?.toString() ?? '');
      }
      setLoading(false);
    })();
  }, [encounterId]);

  // ====== save (upsert) ======
  const save = async () => {
    if (!encounterId) { alert('Please choose an encounter'); return; }

    const payload: any = {
      encounter_id: encounterId,

      // mehran (store booleans/values + totals + interpretation)
      m_hypotension: mHypo === 'Yes',
      m_iabp: mIabp === 'Yes',
      m_chf: mChf === 'Yes',
      m_age75: mAge75 === 'Yes',
      m_anemia: mAnemia === 'Yes',
      m_diabetes: mDm === 'Yes',
      m_contrast_ml: num(mContrast),
      m_scr_cat: mScrCat || null,
      mehran_total: mehranTotal,
      mehran_risk_band: mehranInfo.band,
      mehran_risk_cin_pct: mehranInfo.cin,
      mehran_risk_dialysis_pct: mehranInfo.dialysis,

      // mehran-2
      m2_presentation: m2Pres,
      m2_egfr_cat: m2EgfrCat,
      m2_lvef_lt40: m2Lvef40 === 'Yes',
      m2_dm_cat: m2DmCat,
      m2_hb_lt11: m2Hb11 === 'Yes',
      m2_chf: m2Chf === 'Yes',
      m2_glucose_ge150: m2Gluc150 === 'Yes',
      m2_age75: m2Age75 === 'Yes',
      m2_contrast_cat: m2ContrastCat,
      m2_bleed: m2Bleed === 'Yes',
      m2_slow_flow: m2Slow === 'Yes',
      m2_complex: m2Complex === 'Yes',
      mehran2_model1: mehran2Model1,
      mehran2_model2: mehran2Model2,
      mehran2_total: mehran2Total,
      mehran2_interpretation: mehran2Text,

      // acef
      acef_age: num(acefAge),
      acef_lvef: num(acefLvef),
      acef_scr: num(acefScr),
      acef_total: acef,
      acef_band: acefText
    };

    const { error } = await supabase
      .from('scores')
      .upsert(payload, { onConflict: 'encounter_id' });

    if (error) alert(error.message);
    else alert('Saved');
  };

  // ------- UI pieces
  const Row = ({ children }: any) => <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'center' }}>{children}</div>;

  if (!patientId) return <p>Loading…</p>;

  return (
    <main style={{ padding: 20 }}>
      <p><a href={`/patients/${patientId}`}>&lt; Back to Patient</a></p>
      <h1>Scores — Mehran, Mehran-2, ACEF</h1>

      <label>Encounter{' '}
        <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
          {encounters.map(e => (
            <option key={e.id} value={e.id}>
              {e.label || e.reason || e.presentation || e.procedure_type || 'Encounter'} — {new Date(e.date || e.encounter_date || e.performed_at || e.created_at).toLocaleString()}
            </option>
          ))}
        </select>
      </label>

      <section style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
        <h2>1) Mehran (2004)</h2>

        <Row>
          <label>Hypotension
            <select value={mHypo} onChange={e => setMHypo(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
          <label>IABP used during procedure
            <select value={mIabp} onChange={e => setMIabp(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>

          <label>CHF (NYHA III/IV or pulmonary edema)
            <select value={mChf} onChange={e => setMChf(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
          <label>Age &gt;75 years
            <select value={mAge75} onChange={e => setMAge75(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>

          <label>Anemia (Hb &lt;11 g/dL)
            <select value={mAnemia} onChange={e => setMAnemia(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
          <label>Diabetes (any treatment)
            <select value={mDm} onChange={e => setMDm(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>

          <label>Contrast volume (mL) — 1 point / 100 mL
            <input type="number" value={mContrast} onChange={e => setMContrast(e.target.value)} />
          </label>
          <label>Baseline SCr category
            <select value={mScrCat} onChange={e => setMScrCat(e.target.value as any)}>
              <option value="">-- Select --</option>
              <option value="1.5–2.0">1.5–2.0 mg/dL (4)</option>
              <option value="2.0–3.0">2.0–3.0 mg/dL (8)</option>
              <option value=">3.0">&gt;3.0 mg/dL (11)</option>
            </select>
          </label>
        </Row>

        <p><b>Total Mehran Score:</b> {mehranTotal}</p>
        <p>
          <b>Risk band:</b> {mehranInfo.band} — <b>Risk of CIN:</b> {mehranInfo.cin}% — <b>Risk of Dialysis:</b> {mehranInfo.dialysis}%
        </p>
      </section>

      <section style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
        <h2>2) Mehran-2</h2>

        <h3>Pre-procedural (Model-1)</h3>
        <Row>
          <label>Presentation
            <select value={m2Pres} onChange={e => setM2Pres(e.target.value as any)}>
              <option>Stable/Asymptomatic angina</option>
              <option>Unstable angina</option>
              <option>NSTEMI</option>
              <option>STEMI</option>
            </select>
          </label>
          <label>eGFR category
            <select value={m2EgfrCat} onChange={e => setM2EgfrCat(e.target.value as any)}>
              <option>≥60 mL/min/1.73m²</option>
              <option>30–59 mL/min/1.73m²</option>
              <option>&lt;30 mL/min/1.73m²</option>
            </select>
          </label>

          <label>LVEF &lt;40%
            <select value={m2Lvef40} onChange={e => setM2Lvef40(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
          <label>Diabetes category
            <select value={m2DmCat} onChange={e => setM2DmCat(e.target.value as any)}>
              <option>None</option>
              <option>Non-insulin</option>
              <option>Insulin</option>
            </select>
          </label>

          <label>Hemoglobin &lt;11 g/dL
            <select value={m2Hb11} onChange={e => setM2Hb11(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
          <label>CHF on presentation
            <select value={m2Chf} onChange={e => setM2Chf(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>

          <label>Basal glucose ≥150 mg/dL
            <select value={m2Gluc150} onChange={e => setM2Gluc150(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
          <label>Age &gt;75
            <select value={m2Age75} onChange={e => setM2Age75(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
        </Row>
        <p><b>Pre-procedural points:</b> {mehran2Model1}</p>

        <h3>Procedural (Model-2)</h3>
        <Row>
          <label>Contrast category
            <select value={m2ContrastCat} onChange={e => setM2ContrastCat(e.target.value as any)}>
              <option>&lt;100 mL (0)</option>
              <option>100–199 mL (1)</option>
              <option>200–299 mL (2)</option>
              <option>≥300 mL (4)</option>
            </select>
          </label>
          <label>Procedural bleed
            <select value={m2Bleed} onChange={e => setM2Bleed(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>

          <label>Slow / no flow post-procedure
            <select value={m2Slow} onChange={e => setM2Slow(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
          <label>Complex anatomy
            <select value={m2Complex} onChange={e => setM2Complex(e.target.value as OptYN)}>{yesno.map(v => <option key={v}>{v}</option>)}</select>
          </label>
        </Row>
        <p><b>Procedural points:</b> {mehran2Model2}</p>

        <p><b>Total Mehran-2 score:</b> {mehran2Total} — <b>Interpretation:</b> {mehran2Text}</p>
      </section>

      <section style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
        <h2>3) ACEF</h2>
        <Row>
          <label>Age (years)
            <input type="number" value={acefAge} onChange={e => setAcefAge(e.target.value)} />
          </label>
          <label>LVEF (%)
            <input type="number" value={acefLvef} onChange={e => setAcefLvef(e.target.value)} />
          </label>
          <label>Serum Creatinine (mg/dL)
            <input type="number" value={acefScr} onChange={e => setAcefScr(e.target.value)} />
          </label>
          <div>
            <b>ACEF =</b> {acef.toFixed(2)} — <b>{acefText}</b>
          </div>
        </Row>
      </section>

      <div style={{ marginTop: 16 }}>
        <button onClick={save} disabled={loading}>Save scores</button>
      </div>
    </main>
  );
}
