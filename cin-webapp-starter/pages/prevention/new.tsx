// pages/prevention/new.tsx
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };
const yesno: Opt[] = [{ value: 'No', label: 'No' }, { value: 'Yes', label: 'Yes' }];

export default function PreventionNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  // Hydration
  const [protocol, setProtocol] = useState('Normal saline'); // NS / NaHCO3 / None / Other
  const [timing, setTiming] = useState('Pre+Post');          // Pre / Pre+Post / Post
  const [rate, setRate] = useState('');
  const [duration, setDuration] = useState('');
  const [total, setTotal] = useState('');

  // Diuretics
  const [diuretics, setDiuretics] = useState('No');
  const [diureticsNote, setDiureticsNote] = useState('');

  // NAC
  const [nac, setNac] = useState('No');
  const [nacDose, setNacDose] = useState('');
  const [nacRoute, setNacRoute] = useState('');

  // Statins
  const [statinHigh, setStatinHigh] = useState('No');
  const [statinName, setStatinName] = useState('');
  const [statinDose, setStatinDose] = useState('');

  // Vitamins/others
  const [vitC, setVitC] = useState('No');
  const [vitCDose, setVitCDose] = useState('');
  const [theo, setTheo] = useState(''); // theophylline or other

  // Strategies / withheld meds
  const [contrastMin, setContrastMin] = useState('');
  const [withheld, setWithheld] = useState('');

  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    supabase.from('encounters')
      .select('id, admission_date, created_at, patients(initials)')
      .order('admission_date', { ascending: false })
      .then(({ data, error }) => {
        if (error) setMsg(error.message);
        else setEncounters(data || []);
      });
  }, []);

  const save = async () => {
    setMsg(null);
    if (!encounterId) { setMsg('Pick encounter'); return; }
    setBusy(true);

    const { error } = await supabase.from('prevention_measures').insert({
      encounter_id: encounterId,

      hydration_protocol: protocol,
      hydration_timing: timing,
      hydration_rate_ml_hr: rate ? Number(rate) : null,
      hydration_duration_hr: duration ? Number(duration) : null,
      hydration_total_ml: total ? Number(total) : null,

      diuretics_used: diuretics,
      diuretics_note: diureticsNote || null,

      nac_used: nac,
      nac_dose_mg: nacDose || null,
      nac_route: nacRoute || null,

      statin_pre_high_dose: statinHigh,
      statin_name: statinName || null,
      statin_dose_mg: statinDose || null,

      vitamin_c_used: vitC,
      vitamin_c_dose: vitCDose || null,

      theophylline_or_other: theo || null,

      contrast_minimization: contrastMin || null,
      withheld_nephrotoxics: withheld || null
    });

    setBusy(false);
    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main className="min-h-screen bg-base-200 p-6">
      <div className="container mx-auto max-w-3xl">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h1 className="text-2xl font-semibold mb-3">Add Prevention Measures</h1>

            <div className="form-control mb-4">
              <label className="label"><span className="label-text">Encounter</span></label>
              <select
                className="select select-bordered"
                value={encounterId}
                onChange={e => setEncounterId(e.target.value)}
              >
                <option value="">-- Select --</option>
                {encounters.map((e: any) => (
                  <option key={e.id} value={e.id}>
                    {`${e.patients?.initials ?? 'NoInit'} — ${e.admission_date ? new Date(e.admission_date).toISOString().slice(0,10) : (e.created_at ? new Date(e.created_at).toISOString().slice(0,10) : e.id)}`}
                  </option>
                ))}
              </select>
            </div>

            <h3 className="text-lg font-medium mt-2">Hydration</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="label"><span className="label-text">Protocol</span></label>
                <select className="select select-bordered" value={protocol} onChange={e => setProtocol(e.target.value)}>
                  <option>Normal saline</option>
                  <option>NaHCO3</option>
                  <option>None</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Timing</span></label>
                <select className="select select-bordered" value={timing} onChange={e => setTiming(e.target.value)}>
                  <option>Pre</option>
                  <option>Pre+Post</option>
                  <option>Post</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Rate (mL/h)</span></label>
                <input className="input input-bordered" type="number" value={rate} onChange={e => setRate(e.target.value)} placeholder="e.g. 100" />
              </div>

              <div>
                <label className="label"><span className="label-text">Duration (h)</span></label>
                <input className="input input-bordered" type="number" value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g. 12" />
              </div>

              <div>
                <label className="label"><span className="label-text">Total (mL)</span></label>
                <input className="input input-bordered" type="number" value={total} onChange={e => setTotal(e.target.value)} placeholder="e.g. 1200" />
              </div>
            </div>

            <h3 className="text-lg font-medium mt-4">Diuretics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="label"><span className="label-text">Used</span></label>
                <select className="select select-bordered" value={diuretics} onChange={e => setDiuretics(e.target.value)}>
                  {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Note</span></label>
                <input className="input input-bordered" placeholder="name/dose if any" value={diureticsNote} onChange={e => setDiureticsNote(e.target.value)} />
              </div>
            </div>

            <h3 className="text-lg font-medium mt-4">N-acetylcysteine (NAC)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="label"><span className="label-text">Used</span></label>
                <select className="select select-bordered" value={nac} onChange={e => setNac(e.target.value)}>
                  {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Dose (mg)</span></label>
                <input className="input input-bordered" value={nacDose} onChange={e => setNacDose(e.target.value)} placeholder="e.g. 600" />
              </div>
              <div>
                <label className="label"><span className="label-text">Route</span></label>
                <input className="input input-bordered" value={nacRoute} onChange={e => setNacRoute(e.target.value)} placeholder="IV / PO" />
              </div>
            </div>

            <h3 className="text-lg font-medium mt-4">Statins</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="label"><span className="label-text">Pre high dose?</span></label>
                <select className="select select-bordered" value={statinHigh} onChange={e => setStatinHigh(e.target.value)}>
                  {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Name</span></label>
                <input className="input input-bordered" value={statinName} onChange={e => setStatinName(e.target.value)} placeholder="e.g. Atorvastatin" />
              </div>
              <div>
                <label className="label"><span className="label-text">Dose (mg)</span></label>
                <input className="input input-bordered" value={statinDose} onChange={e => setStatinDose(e.target.value)} placeholder="e.g. 40" />
              </div>
            </div>

            <h3 className="text-lg font-medium mt-4">Vitamins / Others</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="label"><span className="label-text">Vitamin C used?</span></label>
                <select className="select select-bordered" value={vitC} onChange={e => setVitC(e.target.value)}>
                  {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label"><span className="label-text">Vitamin C dose</span></label>
                <input className="input input-bordered" value={vitCDose} onChange={e => setVitCDose(e.target.value)} placeholder="mg" />
              </div>
              <div>
                <label className="label"><span className="label-text">Theophylline / Other</span></label>
                <input className="input input-bordered" value={theo} onChange={e => setTheo(e.target.value)} placeholder="specify if used" />
              </div>
            </div>

            <h3 className="text-lg font-medium mt-4">Strategies</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="label"><span className="label-text">Contrast minimization strategies</span></label>
                <input className="input input-bordered" value={contrastMin} onChange={e => setContrastMin(e.target.value)} placeholder="e.g., low volume, iso-osmolar" />
              </div>
              <div>
                <label className="label"><span className="label-text">Withheld nephrotoxic meds</span></label>
                <input className="input input-bordered" value={withheld} onChange={e => setWithheld(e.target.value)} placeholder="e.g., NSAIDs, metformin" />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
              <button className="btn btn-ghost" onClick={() => router.back()}>Cancel</button>
              <button className={`btn btn-primary ${busy ? 'loading' : ''}`} onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
            </div>

            {msg && <div className={`mt-3 ${msg === 'Saved' ? 'text-green-600' : 'text-red-600'}`}>{msg}</div>}
          </div>
        </div>
      </div>
    </main>
  );
}
