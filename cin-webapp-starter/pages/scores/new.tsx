import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };
const yesno: Opt[] = [{value:'No',label:'No'},{value:'Yes',label:'Yes'}];

export default function ScoresNew() {
  const [encounters, setEncounters] = useState&lt;any[]&gt;([]);
  const [encounterId, setEncounterId] = useState('');

  // Mehran 2004 components
  const [mHypo, setMHypo] = useState('No');
  const [mIabp, setMIabp] = useState('No');
  const [mChf, setMChf] = useState('No');
  const [mAge75, setMAge75] = useState('No');
  const [mAnemia, setMAnemia] = useState('No');
  const [mDm, setMDm] = useState('No');
  const [mContrast, setMContrast] = useState('');
  const [mScrCat, setMScrCat] = useState(''); // 1.5-2 / 2-3 / &gt;3 mg/dL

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

  const [msg, setMsg] = useState&lt;string|null&gt;(null);
  const router = useRouter();

  useEffect(() =&gt; {
    supabase.from('encounters')
      .select('id, admission_date, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data, error }) =&gt; { if (error) setMsg(error.message); else setEncounters(data||[]); });
  }, []);

  // Auto-calc totals (simple approximate weights — adjust if you have exact weights)
  useEffect(() =&gt; {
    // This is placeholder logic. Replace with your own scoring weights if needed.
    let m = 0;
    if(mHypo==='Yes') m+=5; if(mIabp==='Yes') m+=5; if(mChf==='Yes') m+=5; if(mAge75==='Yes') m+=4;
    if(mAnemia==='Yes') m+=3; if(mDm==='Yes') m+=3;
    if(Number(mContrast)&gt;0) m+=Math.min(15, Number(mContrast)/20);
    if(mScrCat==='2-3') m+=4; else if(mScrCat==='&gt;3') m+=6;
    setMehranTotal(Math.round(m));

    let m2=0; if(m2Lvef==='Yes') m2+=2; if(m2HbLt11==='Yes') m2+=2; if(m2Glucose==='Yes') m2+=1;
    if(m2Chf==='Yes') m2+=2; if(m2Age75==='Yes') m2+=2; if(m2Bleed==='Yes') m2+=2;
    if(m2SlowNoFlow==='Yes') m2+=2; if(m2Complex==='Yes') m2+=1;
    setM2Total(m2);

    let acef=0;
    if(Number(acefLvef)&gt;0 && Number(acefAge)&gt;0){
      acef = Number(acefAge)/Number(acefLvef);
      if(Number(acefScr)&gt;2) acef += 1;
    }
    setAcefScore(Number(acef.toFixed(2)));
  }, [mHypo,mIabp,mChf,mAge75,mAnemia,mDm,mContrast,mScrCat,m2Lvef,m2HbLt11,m2Glucose,m2Chf,m2Age75,m2Bleed,m2SlowNoFlow,m2Complex,acefAge,acefLvef,acefScr]);

  const save = async () =&gt; {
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
      acef_indicator_scr_gt2: Number(acefScr)&gt;2?1:0,
      acef_score: acefScore
    });

    if (error) setMsg(error.message); else { setMsg('Saved'); router.push('/'); }
  };

  return (
    &lt;main&gt;
      &lt;h1&gt;Add Scores&lt;/h1&gt;
      &lt;div style={{ display:'grid', gap:8, maxWidth:640 }}&gt;
        &lt;label&gt;Encounter
          &lt;select value={encounterId} onChange={e=&gt;setEncounterId(e.target.value)}&gt;
            &lt;option value=""&gt;-- Select --&lt;/option&gt;
            {encounters.map((e:any)=&gt;(
              &lt;option key={e.id} value={e.id}&gt;
                {e.patients?.initials || 'NoInit'} — {e.admission_date || 'no date'}
              &lt;/option&gt;
            ))}
          &lt;/select&gt;
        &lt;/label&gt;

        &lt;h3&gt;Mehran 2004&lt;/h3&gt;
        &lt;label&gt;Hypotension &lt;select value={mHypo} onChange={e=&gt;setMHypo(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;IABP &lt;select value={mIabp} onChange={e=&gt;setMIabp(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;CHF &lt;select value={mChf} onChange={e=&gt;setMChf(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Age &gt;75 &lt;select value={mAge75} onChange={e=&gt;setMAge75(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Anemia &lt;select value={mAnemia} onChange={e=&gt;setMAnemia(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Diabetes &lt;select value={mDm} onChange={e=&gt;setMDm(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Contrast (mL) &lt;input type="number" value={mContrast} onChange={e=&gt;setMContrast(e.target.value)} /&gt;&lt;/label&gt;
        &lt;label&gt;Baseline SCr category
          &lt;select value={mScrCat} onChange={e=&gt;setMScrCat(e.target.value)}&gt;
            &lt;option value=""&gt;-- Select --&lt;/option&gt;
            &lt;option value="1.5-2"&gt;1.5–2&lt;/option&gt;
            &lt;option value="2-3"&gt;2–3&lt;/option&gt;
            &lt;option value="&gt;3"&gt;&gt;3&lt;/option&gt;
          &lt;/select&gt;
        &lt;/label&gt;
        &lt;p&gt;&lt;b&gt;Total Mehran Score: {mehranTotal}&lt;/b&gt;&lt;/p&gt;

        &lt;h3&gt;Mehran-2&lt;/h3&gt;
        &lt;label&gt;Presentation &lt;input placeholder="Stable/ACS/Shock" value={m2Presentation} onChange={e=&gt;setM2Presentation(e.target.value)} /&gt;&lt;/label&gt;
        &lt;label&gt;eGFR category &lt;input placeholder="&gt;=60/&lt;60/&lt;30" value={m2Egfr} onChange={e=&gt;setM2Egfr(e.target.value)} /&gt;&lt;/label&gt;
        &lt;label&gt;LVEF&lt;40% &lt;select value={m2Lvef} onChange={e=&gt;setM2Lvef(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Diabetes category &lt;input placeholder="No/Oral/Insulin" value={m2Diabetes} onChange={e=&gt;setM2Diabetes(e.target.value)} /&gt;&lt;/label&gt;
        &lt;label&gt;Hb&lt;11g/dL &lt;select value={m2HbLt11} onChange={e=&gt;setM2HbLt11(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Basal glucose &gt;=150mg/dL &lt;select value={m2Glucose} onChange={e=&gt;setM2Glucose(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;CHF on presentation &lt;select value={m2Chf} onChange={e=&gt;setM2Chf(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Age &gt;75 &lt;select value={m2Age75} onChange={e=&gt;setM2Age75(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Contrast category &lt;input placeholder="&lt;100/100-200/&gt;200" value={m2ContrastCat} onChange={e=&gt;setM2ContrastCat(e.target.value)} /&gt;&lt;/label&gt;
        &lt;label&gt;Procedural bleed &lt;select value={m2Bleed} onChange={e=&gt;setM2Bleed(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Slow/no flow &lt;select value={m2SlowNoFlow} onChange={e=&gt;setM2SlowNoFlow(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;label&gt;Complex anatomy &lt;select value={m2Complex} onChange={e=&gt;setM2Complex(e.target.value)}&gt;{yesno.map(o=&gt;&lt;option key={o.value} value={o.value}&gt;{o.label}&lt;/option&gt;)}&lt;/select&gt;&lt;/label&gt;
        &lt;p&gt;&lt;b&gt;Total Mehran-2 Score (approx): {m2Total}&lt;/b&gt;&lt;/p&gt;

        &lt;h3&gt;ACEF&lt;/h3&gt;
        &lt;div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}&gt;
          &lt;label&gt;Age (years) &lt;input type="number" value={acefAge} onChange={e=&gt;setAcefAge(e.target.value)} /&gt;&lt;/label&gt;
          &lt;label&gt;LVEF (%) &lt;input type="number" value={acefLvef} onChange={e=&gt;setAcefLvef(e.target.value)} /&gt;&lt;/label&gt;
          &lt;label&gt;SCr (mg/dL) &lt;input type="number" value={acefScr} onChange={e=&gt;setAcefScr(e.target.value)} /&gt;&lt;/label&gt;
        &lt;/div&gt;
        &lt;p&gt;&lt;b&gt;ACEF Score (approx): {acefScore}&lt;/b&gt;&lt;/p&gt;

        &lt;button onClick={save}&gt;Save&lt;/button&gt;
        {msg && &lt;p style={{ color: msg==='Saved' ? 'green' : 'red' }}&gt;{msg}&lt;/p&gt;}
      &lt;/div&gt;
    &lt;/main&gt;
  );
}
