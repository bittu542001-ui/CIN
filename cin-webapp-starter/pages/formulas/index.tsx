// pages/formulas/index.tsx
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
    if (sex === 'Female') e *= 1.018;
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

  // CIN flags (biochemical)
  const cinESUR = useMemo(() => {
    if (isNaN(dScrAbs) || isNaN(dScrPct)) return '';
    const flag = (dScrAbs >= 0.5) || (dScrPct >= 25);
    return flag ? 'CIN by ESUR: YES (ΔSCr ≥0.5 mg/dL or ≥25%)' : 'CIN by ESUR: NO';
  }, [dScrAbs, dScrPct]);

  const cinKDIGO = useMemo(() => {
    if (isNaN(dScrAbs) || isNaN(dScrPct) || isNaN(uoRate)) return '';
    const scrFlag = (dScrAbs >= 0.3) || (dScrPct >= 50);
    const uoFlag = uoRate < 0.5 && num(uoHours) >= 6;
    return (scrFlag || uoFlag)
      ? 'CIN/AKI by KDIGO: YES (ΔSCr ≥0.3 in 48h, or ≥1.5× in 7d, or UO <0.5 for ≥6h)'
      : 'CIN/AKI by KDIGO: NO';
  }, [dScrAbs, dScrPct, uoRate, uoHours]);

  return (
    <main className="min-h-screen bg-base-200 p-6">
      <div className="container mx-auto max-w-4xl">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h1 className="text-2xl font-semibold mb-4">Clinical Formulas (Auto-calc)</h1>

            <section className="mb-4">
              <h2 className="text-lg font-medium mb-2">Inputs</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block">
                  <span className="label-text">Age (years)</span>
                  <input className="input input-bordered w-full" type="number" value={age} onChange={e => setAge(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">Sex</span>
                  <select className="select select-bordered w-full" value={sex} onChange={e => setSex(e.target.value as Sex)}>
                    <option>Male</option>
                    <option>Female</option>
                  </select>
                </label>

                <label className="block">
                  <span className="label-text">Weight (kg)</span>
                  <input className="input input-bordered w-full" type="number" value={weightKg} onChange={e => setWeightKg(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">Height (cm)</span>
                  <input className="input input-bordered w-full" type="number" value={heightCm} onChange={e => setHeightCm(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">Baseline SCr (mg/dL)</span>
                  <input className="input input-bordered w-full" type="number" step="0.01" value={scrBase} onChange={e => setScrBase(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">Peak SCr (mg/dL)</span>
                  <input className="input input-bordered w-full" type="number" step="0.01" value={scrPeak} onChange={e => setScrPeak(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">EDV (mL)</span>
                  <input className="input input-bordered w-full" type="number" value={edv} onChange={e => setEdv(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">ESV (mL)</span>
                  <input className="input input-bordered w-full" type="number" value={esv} onChange={e => setEsv(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">Urine volume (mL)</span>
                  <input className="input input-bordered w-full" type="number" value={urineMl} onChange={e => setUrineMl(e.target.value)} />
                </label>

                <label className="block">
                  <span className="label-text">Urine time (hours)</span>
                  <input className="input input-bordered w-full" type="number" value={uoHours} onChange={e => setUoHours(e.target.value)} />
                </label>
              </div>
            </section>

            <section className="mb-2">
              <h2 className="text-lg font-medium mb-2">Results</h2>
              <div className="grid grid-cols-1 gap-2">
                <div className="prose">
                  <p><strong>BMI:</strong> {isNaN(bmi) ? '—' : `${bmi} (${bmiCat})`}</p>
                  <p><strong>Cockcroft–Gault CrCl:</strong> {isNaN(crcl) ? '—' : `${crcl} mL/min`}</p>
                  <p><strong>CKD-EPI 2009 eGFR:</strong> {isNaN(egfr) ? '—' : `${egfr} mL/min/1.73m²`}</p>
                  <p><strong>LVEF:</strong> {isNaN(lvef) ? '—' : `${lvef}%`}</p>
                  <p><strong>Urine output rate:</strong> {isNaN(uoRate) ? '—' : `${uoRate} mL/kg/hr`} {akiByUO && <span className="ml-2 text-sm text-gray-500">— {akiByUO}</span>}</p>
                  <p><strong>ΔSCr (absolute):</strong> {isNaN(dScrAbs) ? '—' : `${dScrAbs} mg/dL`}</p>
                  <p><strong>ΔSCr (percent):</strong> {isNaN(dScrPct) ? '—' : `${dScrPct}%`}</p>
                  <p className="mt-2">{cinESUR}</p>
                  <p>{cinKDIGO}</p>
                </div>

                <div className="flex gap-2 mt-3">
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      // copy results summary to clipboard
                      const out = [
                        `BMI: ${isNaN(bmi) ? '—' : `${bmi} (${bmiCat})`}`,
                        `CrCl (Cockcroft–Gault): ${isNaN(crcl) ? '—' : `${crcl} mL/min`}`,
                        `eGFR (CKD-EPI): ${isNaN(egfr) ? '—' : `${egfr} mL/min/1.73m²`}`,
                        `LVEF: ${isNaN(lvef) ? '—' : `${lvef}%`}`,
                        `Urine output rate: ${isNaN(uoRate) ? '—' : `${uoRate} mL/kg/hr`}`,
                        `ΔSCr (abs): ${isNaN(dScrAbs) ? '—' : `${dScrAbs} mg/dL`}`,
                        `ΔSCr (%): ${isNaN(dScrPct) ? '—' : `${dScrPct}%`}`,
                        `${cinESUR}`,
                        `${cinKDIGO}`
                      ].join('\n');
                      navigator.clipboard?.writeText(out).then(() => {
                        // small visual feedback
                        (document.activeElement as HTMLElement)?.blur();
                        alert('Results copied to clipboard');
                      }).catch(() => alert('Copy failed'));
                    }}
                  >
                    Copy results
                  </button>

                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      // clear inputs
                      setAge(''); setSex('Male'); setWeightKg(''); setHeightCm(''); setScrBase(''); setScrPeak('');
                      setEdv(''); setEsv(''); setUrineMl(''); setUoHours('');
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <p className="text-xs text-gray-500 mt-3">
                Notes: ESUR window 48–72 h; KDIGO windows 48 h / 7 d. These are biochemical/urine calculations — apply clinical timing/context.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
