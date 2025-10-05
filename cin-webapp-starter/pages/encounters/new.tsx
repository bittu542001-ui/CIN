import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

export default function NewEncounter() {
  const [patients, setPatients] = useState<any[]>([]);
  const [patientId, setPatientId] = useState('');
  const [admission, setAdmission] = useState('');
  const [discharge, setDischarge] = useState('');
  const [los, setLos] = useState('');
  const [msg, setMsg] = useState<string|null>(null);
  const router = useRouter();

  useEffect(() => {
    // <-- SELECT only columns that exist in your table. change 'initials' -> 'name' if needed.
    supabase.from('patients').select('id, initials').then(({ data, error })=>{
      if (error) setMsg(error.message);
      else setPatients(data||[]);
    });
  }, []);

  const save = async () => {
    setMsg(null);
    const { error } = await supabase.from('encounters').insert({
      patient_id: patientId || null,
      admission_date: admission || null,
      discharge_date: discharge || null,
      los_days: los ? Number(los) : null
    });
    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main className="min-h-screen flex items-start justify-center p-6 bg-base-200">
      <div className="w-full max-w-lg">
        <div className="card bg-base-100 shadow-xl p-6">
          <h1 className="text-xl font-semibold mb-4">Add Encounter</h1>

          <div className="space-y-4">
            <label className="form-control">
              <span className="label"><span className="label-text">Patient</span></span>
              <select
                className="select select-bordered w-full"
                value={patientId}
                onChange={e=>setPatientId(e.target.value)}
              >
                <option value="">-- Select --</option>
                {patients.map(p =>
                  <option key={p.id} value={p.id}>
                    {p.initials ?? `#${p.id}`}
                  </option>
                )}
              </select>
            </label>

            <label className="form-control">
              <span className="label"><span className="label-text">Admission</span></span>
              <input className="input input-bordered" type="date" value={admission} onChange={e=>setAdmission(e.target.value)} />
            </label>

            <label className="form-control">
              <span className="label"><span className="label-text">Discharge</span></span>
              <input className="input input-bordered" type="date" value={discharge} onChange={e=>setDischarge(e.target.value)} />
            </label>

            <label className="form-control">
              <span className="label"><span className="label-text">LOS (days)</span></span>
              <input className="input input-bordered" type="number" value={los} onChange={e=>setLos(e.target.value)} />
            </label>

            <div className="flex items-center gap-3">
              <button onClick={save} className="btn btn-primary">Save</button>
              <button onClick={()=>router.back()} className="btn btn-ghost">Cancel</button>
              {msg && <div className="badge badge-accent ml-4">{msg}</div>}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
