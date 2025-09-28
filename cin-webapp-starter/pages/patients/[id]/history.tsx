import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';

// Dropdown options
const yesNo = [
  { value: 'No', label: 'No' },
  { value: 'Yes', label: 'Yes' },
];

function num(v: string) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

export default function HistoryRiskByPatient() {
  const router = useRouter();
  const { id } = router.query; // patient_id

  // encounters for this patient
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // history_risk row for selected encounter
  const [row, setRow] = useState<any>(null);
  const [loadingEnc, setLoadingEnc] = useState(true);
  const [loadingRow, setLoadingRow] = useState(false);
  const [saving, setSaving] = useState(false);

  // 1) load encounters
  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoadingEnc(true);
      const { data, error } = await supabase
        .from('encounters')
        .select('id, enc_date, enc_type')
        .eq('patient_id', id)
        .order('enc_date', { ascending: false });
      if (error) { alert(error.message); return; }
      setEncounters(data || []);
      if ((data || []).length && !encounterId) setEncounterId((data![0] as any).id);
      setLoadingEnc(false);
    })();
  }, [id]);

  // 2) load history_risk for selected encounter
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      setLoadingRow(true);
      const { data, error } = await supabase
        .from('history_risk')          // <-- change if your table name differs
        .select('*')
        .eq('encounter_id', encounterId)
        .limit(1)
        .maybeSingle();
      if (error) { alert(error.message); return; }
      setRow(data ?? { patient_id: id, encounter_id: encounterId });
      setLoadingRow(false);
    })();
  }, [encounterId, id]);

  function set(name: string, value: any) {
    setRow((r:any) => ({ ...r, [name]: value }));
  }

  async function save() {
    if (!encounterId) { alert('Please select encounter'); return; }
    setSaving(true);
    const payload = { ...row, patient_id: id, encounter_id: encounterId };
    const { data, error } = await supabase
      .from('history_risk')            // <-- change if needed
      .upsert(payload, { onConflict: 'encounter_id' })
      .select()
      .single();
    setSaving(false);
    if (error) { alert(error.message); return; }
    setRow(data);
    alert('Saved!');
  }

  if (loadingEnc) return <main style={{padding:20}}><p>Loading…</p></main>;

  return (
    <main style={{ padding: 20, maxWidth: 900 }}>
      <h1>History & Risk — Patient {id}</h1>
      <div style={{ marginBottom: 12 }}>
        <Link href={`/patients/${id}`}>← Back to Patient</Link>
      </div>

      {/* encounter picker */}
      <div style={{margin:'8px 0'}}>
        <label>Encounter&nbsp;</label>
        <select value={encounterId} onChange={e=>setEncounterId(e.target.value)}>
          <option value="">-- Select --</option>
          {encounters.map(e => (
            <option key={e.id} value={e.id}>
              {e.enc_date ?? '—'} {e.enc_type ? `(${e.enc_type})` : ''}
            </option>
          ))}
        </select>
        &nbsp;&nbsp;
        <Link href="/encounters/new">+ Add Encounter</Link>
      </div>

      {loadingRow ? <p>Loading…</p> : row && (
        <form onSubmit={e=>{e.preventDefault(); save();}}>
          <div style={{display:'grid', gridTemplateColumns:'repeat(2, minmax(280px, 1fr))', gap:'12px'}}>

            {/* Booleans / flags */}
            <label>Diabetes
              <select value={row.diabetes ?? 'No'} onChange={e=>set('diabetes', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label>HbA1c %
              <input type="number" step="0.1" value={row.hba1c_pct ?? ''} onChange={e=>set('hba1c_pct', num(e.target.value))}/>
            </label>

            <label>Hypertension
              <select value={row.hypertension ?? 'No'} onChange={e=>set('hypertension', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Dyslipidemia
              <select value={row.dyslipidemia ?? 'No'} onChange={e=>set('dyslipidemia', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>CKD
              <select value={row.ckd ?? 'No'} onChange={e=>set('ckd', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label>CKD Stage
              <input value={row.ckd_stage ?? ''} onChange={e=>set('ckd_stage', e.target.value)} />
            </label>

            <label>On Dialysis
              <select value={row.on_dialysis ?? 'No'} onChange={e=>set('on_dialysis', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Prior Contrast (within 7 days)
              <select value={row.prior_contrast_7d ?? 'No'} onChange={e=>set('prior_contrast_7d', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Previous CIN
              <select value={row.previous_cin ?? 'No'} onChange={e=>set('previous_cin', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>LVEF %
              <input type="number" step="0.1" value={row.lvef_pct ?? ''} onChange={e=>set('lvef_pct', num(e.target.value))}/>
            </label>

            <label>Prior IHD / MI
              <select value={row.prior_ihd_mi ?? 'No'} onChange={e=>set('prior_ihd_mi', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>PAD
              <select value={row.pad ?? 'No'} onChange={e=>set('pad', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Cerebrovascular disease
              <select value={row.cvd ?? 'No'} onChange={e=>set('cvd', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>CHF NYHA III/IV
              <select value={row.chf_nyha_iii_iv ?? 'No'} onChange={e=>set('chf_nyha_iii_iv', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Anemia
              <select value={row.anemia ?? 'No'} onChange={e=>set('anemia', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Anemia Hb (g/dL)
              <input type="number" step="0.1" value={row.anemia_hb_g_dl ?? ''} onChange={e=>set('anemia_hb_g_dl', num(e.target.value))}/>
            </label>

            <label>Hypoalbuminemia
              <select value={row.hypoalbuminemia ?? 'No'} onChange={e=>set('hypoalbuminemia', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Albumin (g/dL)
              <input type="number" step="0.1" value={row.albumin_g_dl ?? ''} onChange={e=>set('albumin_g_dl', num(e.target.value))}/>
            </label>

            <label>Baseline SCr (mg/dL)
              <input type="number" step="0.01" value={row.scr_baseline_mg_dl ?? ''} onChange={e=>set('scr_baseline_mg_dl', num(e.target.value))}/>
            </label>

            <label>Baseline eGFR
              <input type="number" step="0.1" value={row.egfr_baseline ?? ''} onChange={e=>set('egfr_baseline', num(e.target.value))}/>
            </label>

            <label>BUN (mg/dL)
              <input type="number" step="0.1" value={row.bun_mg_dl ?? ''} onChange={e=>set('bun_mg_dl', num(e.target.value))}/>
            </label>

            <label>Smoking
              <select value={row.smoking ?? 'No'} onChange={e=>set('smoking', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Alcohol
              <select value={row.alcohol ?? 'No'} onChange={e=>set('alcohol', e.target.value)}>
                {yesNo.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>

            <label>Nephrotoxic drugs within 48h (list)
              <input value={row.nephrotoxins_48h ?? ''} onChange={e=>set('nephrotoxins_48h', e.target.value)}/>
            </label>

          </div>

          <div style={{marginTop:16}}>
            <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      )}
    </main>
  );
}
