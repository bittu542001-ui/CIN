import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };
const yesno: Opt[] = [{value:'No',label:'No'},{value:'Yes',label:'Yes'}];

export default function ScoresNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  // Mehran 2004 components
  const [mHypo, setMHypo] = useState('No');
  const [mIabp, setMIabp] = useState('No');
  const [mChf, setMChf] = useState('No');
  const [mAge75, setMAge75] = useState('No');
  const [mAnemia, setMAnemia] = useState('No');
  const [mDm, setMDm] = useState('No');
  const [mContrast, setMContrast] = useState('');
  const [mScrCat, setMScrCat] = useState(''); // 1.5-2 / 2-3 / >3 mg/dL

  // Mehran2 simplified — just store categories
  const [m2Presentation, setM2Presentation] = useState('');
  const [m2Egfr, setM2Egfr] = useState('');
  const [m2Lvef, setM2Lvef] = useState('No');
  const [m2Diabetes, setM2Diabetes] = useState('');
  const [m2HbLt11, setM2HbLt11] = useState('No');
  const [m2Glucose, setM2Glucose] = useState('No');
  const [m2Chf, setM2Chf] = useState('No');
  const [m2Age75, setM2Age75] = useState('No');
  const [m2ContrastCat, setM2ContrastCat] = useState('');
  const [m2Bleed, setM2Bleed] = useState('No');
  const [m2SlowNoFlow, setM2SlowNoFlow] = useState('No');
  const [m2Complex, setM2Complex] = useState('No');

  // ACEF
  const [acefAge, setAcefAge] = useState('');
  const [acefLvef, setAcefLvef] = useState('');
  const [acefScr, setAcefScr] = useState('');

  // totals
  const [mehranTotal, setMehranTotal] = useState(0);
  const [m2Total, setM2Total] = useState(0);
  const [acefScore, setAcefScore] = useState(0);

  const [msg, setMsg] = useState<string|null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase.from('encounters')
      .select('id, admission_date, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data, error }) => { if (error) setMsg(error.message); else setEncounters(data||[]); });
  }, []);

  // Auto-calc totals (simple approximate weights — adjust if you have exact weights)
  useEffect(() => {
    // This is placeholder logic. Replace with your own scoring weights if needed.
    let m = 0;
    if(mHypo==='Yes') m+=5; if(mIabp==='Yes') m+=5; if(mChf==='Yes') m+=5; if(mAge75==='Yes') m+=4;
    if(mAnemia==='Yes') m+=3; if(mDm==='Yes') m+=3;
    if(Number(mContrast)>0) m+=Math.min(15, Number(mContrast)/20);
    if(mScrCat==='2-3') m+=4; else if(mScrCat==='>3') m+=6;
    setMehranTotal(Math.round(m));

    let m2=0; if(m2Lvef==='Yes') m2+=2; if(m2HbLt11==='Yes') m2+=2; if(m2Glucose==='Yes') m2+=1;
    if(m2Chf==='Yes') m2+=2; if(m2Age75==='Yes') m2+=2; if(m2Bleed==='Yes') m2+=2;
    if(m2SlowNoFlow==='Yes') m2+=2; if(m2Complex==='Yes') m2+=1;
    setM2Total(m2);

    let acef=0;
    if(Number(acefLvef)>0 && Number(acefAge)>0){
      acef = Number(acefAge)/Number(acefLvef);
      if(Number(acefScr)>2) acef += 1;
    }
    setAcefScore(Number(acef.toFixed(2)));
  }, [mHypo,mIabp,mChf,mAge75,mAnemia,mDm,mContrast,mScrCat,m2Lvef,m2HbLt11,m2Glucose,m2Chf,m2Age75,m2Bleed,m2SlowNoFlow,m2Complex,acefAge,acefLvef,acefScr]);

  const save = async () => {
    setMsg(null);
    if (!encounterId) { setMsg('Pick encounter'); return; }

    const { error } = await supabase.from('scores').insert({
      encounter_id: encounterId,

      mehran_hypotension: mHypo,
      mehran_iabp: mIabp,
      mehran_chf: mChf,
      mehran_age_gt75: mAge75,
      mehran_anemia: mAnemia,
      mehran_dm: mDm,
      mehran_contrast_ml: mContrast ? Number(mContrast):null,
      mehran_baseline_scr_cat: mScrCat,
      mehran_total: mehranTotal,

      m2_presentation: m2Presentation,
      m2_egfr_cat: m2Egfr,
      m2_lvef_lt40: m2Lvef,
      m2_diabetes_cat: m2Diabetes,
      m2_hb_lt11: m2HbLt11,
      m2_basal_glucose_ge150: m2Glucose,
      m2_chf_on_presentation: m2Chf,
      m2_age_gt75: m2Age75,
      m2_contrast_cat: m2ContrastCat,
      m2_procedural_bleed: m2Bleed,
      m2_slow_no_flow: m2SlowNoFlow,
      m2_complex_anatomy: m2Complex,
      m2_total: m2Total,

      acef_age_years: acefAge ? Number(acefAge):null,
      acef_lvef_pct: acefLvef ? Number(acefLvef):null,
      acef_scr_mg_dl: acefScr ? Number(acefScr):null,
      acef_indicator_scr_gt2: Number(acefScr)>2?1:0,
      acef_score: acefScore
    });

    if (error) setMsg(error.message); else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Scores</h1>
      <div style={{ display:'grid', gap:8, maxWidth:640 }}>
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

        <h3>Mehran 2004</h3>
        <label>Hypotension <select value={mHypo} onChange={e=>setMHypo(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>IABP <select value={mIabp} onChange={e=>setMIabp(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>CHF <select value={mChf} onChange={e=>setMChf(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Age >75 <select value={mAge75} onChange={e=>setMAge75(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Anemia <select value={mAnemia} onChange={e=>setMAnemia(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Diabetes <select value={mDm} onChange={e=>setMDm(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Contrast (mL) <input type="number" value={mContrast} onChange={e=>setMContrast(e.target.value)} /></label>
        <label>Baseline SCr category
          <select value={mScrCat} onChange={e=>setMScrCat(e.target.value)}>
            <option value="">-- Select --</option>
            <option value="1.5-2">1.5–2</option>
            <option value="2-3">2–3</option>
            <option value=">3">>3</option>
          </select>
        </label>
        <p><b>Total Mehran Score: {mehranTotal}</b></p>

        <h3>Mehran-2</h3>
        <label>Presentation <input placeholder="Stable/ACS/Shock" value={m2Presentation} onChange={e=>setM2Presentation(e.target.value)} /></label>
        <label>eGFR category <input placeholder=">=60/<60/<30" value={m2Egfr} onChange={e=>setM2Egfr(e.target.value)} /></label>
        <label>LVEF<40% <select value={m2Lvef} onChange={e=>setM2Lvef(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Diabetes category <input placeholder="No/Oral/Insulin" value={m2Diabetes} onChange={e=>setM2Diabetes(e.target.value)} /></label>
        <label>Hb<11g/dL <select value={m2HbLt11} onChange={e=>setM2HbLt11(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Basal glucose >=150mg/dL <select value={m2Glucose} onChange={e=>setM2Glucose(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>CHF on presentation <select value={m2Chf} onChange={e=>setM2Chf(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Age >75 <select value={m2Age75} onChange={e=>setM2Age75(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Contrast category <input placeholder="<100/100-200/>200" value={m2ContrastCat} onChange={e=>setM2ContrastCat(e.target.value)} /></label>
        <label>Procedural bleed <select value={m2Bleed} onChange={e=>setM2Bleed(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Slow/no flow <select value={m2SlowNoFlow} onChange={e=>setM2SlowNoFlow(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>Complex anatomy <select value={m2Complex} onChange={e=>setM2Complex(e.target.value)}>{yesno.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <p><b>Total Mehran-2 Score (approx): {m2Total}</b></p>

        <h3>ACEF</h3>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
          <label>Age (years) <input type="number" value={acefAge} onChange={e=>setAcefAge(e.target.value)} /></label>
          <label>LVEF (%) <input type="number" value={acefLvef} onChange={e=>setAcefLvef(e.target.value)} /></label>
          <label>SCr (mg/dL) <input type="number" value={acefScr} onChange={e=>setAcefScr(e.target.value)} /></label>
        </div>
        <p><b>ACEF Score (approx): {acefScore}</b></p>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg==='Saved' ? 'green' : 'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
