// pages/baseline/new.tsx
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';

type Opt = 'Yes' | 'No';
type Killip = 'I' | 'II' | 'III' | 'IV';
type HFSeverity = 'None' | 'Mild' | 'Moderate' | 'Severe';
type Support = 'None' | 'O2' | 'NIV' | 'Invasive ventilation';

export default function NewBaseline() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  const [killip, setKillip] = useState<Killip>('I');
  const [hr, setHr] = useState('');
  const [spo2, setSpo2] = useState('');
  const [sbp, setSbp] = useState('');
  const [dbp, setDbp] = useState('');
  const [map, setMap] = useState('');
  const [rr, setRr] = useState('');
  const [tempF, setTempF] = useState('');
  const [hypotension, setHypotension] = useState<Opt>('No');
  const [vasopressors, setVasopressors] = useState<Opt>('No');
  const [vasoNote, setVasoNote] = useState('');
  const [hfSeverity, setHfSeverity] = useState<HFSeverity>('None');
  const [support, setSupport] = useState<Support>('None');

  useEffect(() => {
    if (sbp && dbp) {
      const numS = Number(sbp), numD = Number(dbp);
      const m = (numD + (numS - numD) / 3).toFixed(1);
      setMap(m);
    } else setMap('');
  }, [sbp, dbp]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('encounters').select('*').order('created_at', { ascending: false });
      if (data) {
        setEncounters(data);
        if (data.length) setEncounterId(String(data[0].id));
      }
    })();
  }, []);

  const save = async () => {
    if (!encounterId) return alert('Please select an encounter');
    setLoading(true);

    const num = (v: string) => (v.trim() === '' ? null : Number(v));
    const { error } = await supabase.from('baseline_clinical').upsert({
      encounter_id: Number(encounterId),
      killip,
      hr_bpm: num(hr),
      spo2_pct: num(spo2),
      sbp_mmhg: num(sbp),
      dbp_mmhg: num(dbp),
      map_mmhg: num(map),
      resp_rate_min: num(rr),
      temp_f: num(tempF),
      hypotension: hypotension === 'Yes',
      vasopressors: vasopressors === 'Yes',
      vasopressor_note: vasoNote || null,
      hf_severity: hfSeverity,
      baseline_support: support
    }, { onConflict: 'encounter_id' });

    setLoading(false);
    if (error) alert(error.message);
    else router.push('/');
  };

  return (
    <main className="min-h-screen bg-base-200 flex items-center justify-center p-6">
      <div className="card w-full max-w-5xl bg-base-100 shadow-xl">
        <div className="card-body">
          <h2 className="card-title text-2xl font-bold mb-4">Add Baseline Clinical</h2>

          {/* Encounter */}
          <div className="form-control mb-4">
            <label className="label"><span className="label-text">Encounter</span></label>
            <select className="select select-bordered" value={encounterId} onChange={e => setEncounterId(e.target.value)}>
              {encounters.map(e => (
                <option key={e.id} value={e.id}>
                  {`A — ${new Date(e.created_at).toISOString().slice(0, 10)}`}
                </option>
              ))}
            </select>
          </div>

          {/* Clinical Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Killip Class</label>
              <select className="select select-bordered" value={killip} onChange={e => setKillip(e.target.value as Killip)}>
                {(['I','II','III','IV'] as Killip[]).map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>

            <div>
              <label className="label">SpO₂ (%)</label>
              <input type="number" className="input input-bordered w-full" value={spo2} onChange={e=>setSpo2(e.target.value)} />
            </div>

            <div>
              <label className="label">Heart Rate (bpm)</label>
              <input type="number" className="input input-bordered w-full" value={hr} onChange={e=>setHr(e.target.value)} />
            </div>

            <div>
              <label className="label">Systolic BP (mmHg)</label>
              <input type="number" className="input input-bordered w-full" value={sbp} onChange={e=>setSbp(e.target.value)} />
            </div>

            <div>
              <label className="label">Diastolic BP (mmHg)</label>
              <input type="number" className="input input-bordered w-full" value={dbp} onChange={e=>setDbp(e.target.value)} />
            </div>

            <div>
              <label className="label">MAP (auto)</label>
              <input readOnly className="input input-bordered w-full bg-gray-100" value={map} />
            </div>

            <div>
              <label className="label">Respiratory Rate (/min)</label>
              <input type="number" className="input input-bordered w-full" value={rr} onChange={e=>setRr(e.target.value)} />
            </div>

            <div>
              <label className="label">Temperature (°F)</label>
              <input type="number" className="input input-bordered w-full" value={tempF} onChange={e=>setTempF(e.target.value)} />
            </div>

            <div>
              <label className="label">Hypotension</label>
              <select className="select select-bordered" value={hypotension} onChange={e=>setHypotension(e.target.value as Opt)}>
                <option>No</option><option>Yes</option>
              </select>
            </div>

            <div>
              <label className="label">Vasopressors</label>
              <select className="select select-bordered" value={vasopressors} onChange={e=>setVasopressors(e.target.value as Opt)}>
                <option>No</option><option>Yes</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="label">Vasopressor Note</label>
              <input className="input input-bordered w-full" placeholder="e.g., norepinephrine 0.1 µg/kg/min" value={vasoNote} onChange={e=>setVasoNote(e.target.value)} />
            </div>

            <div>
              <label className="label">Heart Failure Severity</label>
              <select className="select select-bordered" value={hfSeverity} onChange={e=>setHfSeverity(e.target.value as HFSeverity)}>
                <option>None</option><option>Mild</option><option>Moderate</option><option>Severe</option>
              </select>
            </div>

            <div>
              <label className="label">Baseline Support</label>
              <select className="select select-bordered" value={support} onChange={e=>setSupport(e.target.value as Support)}>
                <option>None</option><option>O2</option><option>NIV</option><option>Invasive ventilation</option>
              </select>
            </div>
          </div>

          {/* Save Button */}
          <div className="card-actions justify-end mt-6">
            <button onClick={save} disabled={loading} className={`btn btn-primary ${loading ? 'loading' : ''}`}>
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
