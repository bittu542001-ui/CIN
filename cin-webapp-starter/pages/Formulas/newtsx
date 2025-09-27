import { useMemo, useState } from 'react';

type Sex = 'Male' | 'Female';

export default function Formulas() {
  // Common inputs
  const [age, setAge] = useState<string>('');
  const [sex, setSex] = useState<Sex>('Male');
  const [weightKg, setWeightKg] = useState<string>('');   // kg
  const [heightCm, setHeightCm] = useState<string>('');   // cm
  const [scrBase, setScrBase] = useState<string>('');     // mg/dL
  const [scrPeak, setScrPeak] = useState<string>('');     // mg/dL

  // LVEF inputs
  const [edv, setEdv] = useState<string>('');             // mL
  const [esv, setEsv] = useState<string>('');             // mL

  // Urine output inputs
  const [urineMl, setUrineMl] = useState<string>('');     // mL
  const [uoHours, setUoHours] = useState<string>('');     // hours

  // helpers
  const num = (v: string) => (v === '' ? NaN : Number(v));

  // BMI
  const bmi = useMemo(() => {
    const w = num(weightKg), hM = num(heightCm) / 100;
    if (isNaN(w) || isNaN(hM) || hM <= 0) return NaN;
    return Number((w / (hM * hM)).toFixed(2));
  }, [weightKg, heightCm]);

  const bmiCat = useMemo(() => {
    if (isNaN(bmi)) return '';
    if (bmi >= 30) return 'Obese (≥30)';
    if (bmi >= 25) return 'Overweight (25–29.9)';
    return 'Normal (18.5–24.9)';
  }, [bmi]);

  // Cockcroft–Gault CrCl (mL/min)
  const crcl = useMemo(() => {
    const A = num(age), W = num(weightKg), S = num(scrBase);
    if ([A, W, S].some(x => isNaN(x) || x <= 0)) return NaN;
    const femaleFactor = sex === 'Female' ? 0.85 : 1;
    const val = ((140 - A) * W * femaleFactor) / (72 * S);
    return Number(val.toFixed(1));
  }, [age, weightKg, scrBase, sex]);

  // CKD-EPI 2009 eGFR
  const egfr = useMemo(() => {
    const A = num(age), S = num(scrBase);
    if ([A, S].some(x => isNaN(x) || x <= 0)) return NaN;
    const k = sex === 'Female' ? 0.7 : 0.9;
    const a = sex === 'Female' ? -0.329 : -0.411;
    const ratio = S / k;
    const minTerm = Math.min(ratio, 1);
    const maxTerm = Math.max(ratio, 1);
    let e = 141 * Math.pow(minTerm, a) * Math.pow(maxTerm, -1.209) * Math.pow(0.993, A);
    if (sex === 'Female') e *= 1.018; // per your CRF
    return Number(e.toFixed(0));
  }, [age, scrBase, sex]);

  // LVEF
  const lvef = useMemo(() => {
    const EDV = num(edv), ESV = num(esv);
    if ([EDV, ESV].some(x => isNaN(x)) || EDV <= 0 || ESV < 0 || ESV > EDV) return NaN;
    return Number((((EDV - ESV) / EDV) * 100).toFixed(1));
  }, [edv, esv]);

  // Urine output rate (mL/kg/hr)
  const uoRate = useMemo(() => {
    const U = num(urineMl), W = num(weightKg), H = num(uoHours);
    if ([U, W, H].some(x => isNaN(x)) || W <= 0 || H <= 0) return NaN;
    return Number((U / (W * H)).toFixed(2));
  }, [urineMl, weightKg, uoHours]);

  const akiByUO = useMemo(() => {
    if (isNaN(uoRate)) return '';
    // KDIGO criterion: <0.5 mL/kg/hr for ≥6 h
    const H = num(uoHours);
    if (isNaN(H) || H <= 0) return '';
    return (uoRate < 0.5 && H >= 6) ? 'AKI-positive by urine output' : 'No AKI by urine output';
  }, [uoRate, uoHours]);

  // SCr deltas for CIN definitions
  const dScrAbs = useMemo(() => {
    const base = num(scrBase), peak = num(scrPeak);
    if ([base, peak].some(x => isNaN(x) || x <= 0)) return NaN;
    return Number((peak - base).toFixed(2));
  }, [scrBase, scrPeak]);

  const dScrPct = useMemo(() => {
    const base = num(scrBase), peak = num(scrPeak);
    if ([base, peak].some(x => isNaN(x) || x <= 0)) return NaN;
    return Number((((peak / base) - 1) * 100).toFixed(1));
  }, [scrBase, scrPeak]);

  // CIN flags (timing window is clinical; here we only compute biochemical criteria)
  const cinESUR = useMemo(() => {
    if (isNaN(dScrAbs) || isNaN(dScrPct)) return '';
    const flag = (dScrAbs >= 0.5) || (dScrPct >= 25);
    return flag ? 'CIN by ESUR: YES (ΔSCr ≥0.5 mg/dL or ≥25%)' : 'CIN by ESUR: NO';
  }, [dScrAbs, dScrPct]);

  const cinKDIGO = useMemo(() => {
    if (isNaN(dScrAbs) || isNaN(dScrPct) || isNaN(uoRate)) return '';
    const scrFlag = (dScrAbs >= 0.3) || (dScrPct >= 50); // ≥1.5× baseline ≈ ≥50% rise
    const uoFlag = uoRate < 0.5 && num(uoHours) >= 6;
    return (scrFlag || uoFlag)
      ? 'CIN/AKI by KDIGO: YES (ΔSCr ≥0.3 in 48h, or ≥1.5× in 7d, or UO <0.5 for ≥6h)'
      : 'CIN/AKI by KDIGO: NO';
  }, [dScrAbs, dScrPct, uoRate, uoHours]);

  return (
    <main style={{ padding: 16, maxWidth: 900 }}>
      <h1>Clinical Formulas (Auto-calc)</h1>

      <section style={{ border: '1px solid #ddd', padding: 12, marginTop: 12 }}>
        <h3>Inputs</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label>Age (years)
            <input type="number" value={age} onChange={e=>setAge(e.target.value)} />
          </label>
          <label>Sex
            <select value={sex} onChange={e=>setSex(e.target.value as Sex)}>
              <option>Male</option>
              <option>Female</option>
            </select>
          </label>
          <label>Weight (kg)
            <input type="number" value={weightKg} onChange={e=>setWeightKg(e.target.value)} />
          </label>
          <label>Height (cm)
            <input type="number" value={heightCm} onChange={e=>setHeightCm(e.target.value)} />
          </label>
          <label>Baseline SCr (mg/dL)
            <input type="number" step="0.01" value={scrBase} onChange={e=>setScrBase(e.target.value)} />
          </label>
          <label>Peak SCr (mg/dL)
            <input type="number" step="0.01" value={scrPeak} onChange={e=>setScrPeak(e.target.value)} />
          </label>
          <label>EDV (mL)
            <input type="number" value={edv} onChange={e=>setEdv(e.target.value)} />
          </label>
          <label>ESV (mL)
            <input type="number" value={esv} onChange={e=>setEsv(e.target.value)} />
          </label>
          <label>Urine volume (mL)
            <input type="number" value={urineMl} onChange={e=>setUrineMl(e.target.value)} />
          </label>
          <label>Urine time (hours)
            <input type="number" value={uoHours} onChange={e=>setUoHours(e.target.value)} />
          </label>
        </div>
      </section>

      <section style={{ border: '1px solid #ddd', padding: 12, marginTop: 12 }}>
        <h3>Results</h3>
        <ul>
          <li><b>BMI:</b> {isNaN(bmi) ? '—' : `${bmi} (${bmiCat})`}</li>
          <li><b>Cockcroft–Gault CrCl:</b> {isNaN(crcl) ? '—' : `${crcl} mL/min`}</li>
          <li><b>CKD-EPI 2009 eGFR:</b> {isNaN(egfr) ? '—' : `${egfr} mL/min/1.73m²`}</li>
          <li><b>LVEF:</b> {isNaN(lvef) ? '—' : `${lvef}%`}</li>
          <li><b>Urine output rate:</b> {isNaN(uoRate) ? '—' : `${uoRate} mL/kg/hr`} {akiByUO && `— ${akiByUO}`}</li>
          <li><b>ΔSCr (absolute):</b> {isNaN(dScrAbs) ? '—' : `${dScrAbs} mg/dL`}</li>
          <li><b>ΔSCr (percent):</b> {isNaN(dScrPct) ? '—' : `${dScrPct}%`}</li>
          <li>{cinESUR}</li>
          <li>{cinKDIGO}</li>
        </ul>
        <p style={{fontSize:12,opacity:0.7}}>
          Notes: ESUR window 48–72 h; KDIGO windows 48 h / 7 d; here we compute biochemistry and urine criteria—apply clinical timing as appropriate.
        </p>
      </section>
    </main>
  );
}
