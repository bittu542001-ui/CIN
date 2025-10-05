import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

export default function NewEncounter() {
  const [patients, setPatients] = useState<any[]>([]);
  const [patientId, setPatientId] = useState('');
  const [admission, setAdmission] = useState('');
  const [discharge, setDischarge] = useState('');
  const [los, setLos] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase
      .from('patients')
      .select('id, initials, dob')
      .then(({ data, error }) => {
        if (error) setMsg(error.message);
        else setPatients(data || []);
      });
  }, []);

  const save = async () => {
    setMsg(null);
    const { error } = await supabase.from('encounters').insert({
      patient_id: patientId || null,
      admission_date: admission || null,
      discharge_date: discharge || null,
      los_days: los ? Number(los) : null,
    });
    if (error) setMsg(error.message);
    else {
      setMsg('Saved');
      router.push('/');
    }
  };

  return (
    <main className="min-h-screen bg-base-200 py-8">
      <div className="container mx-auto max-w-2xl px-4">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h1 className="card-title text-2xl">Add Encounter</h1>

            <div className="grid gap-4 mt-4">
              {/* Patient select */}
              <label className="form-control">
                <span className="label">
                  <span className="label-text">Patient</span>
                </span>
                <select
                  className="select select-bordered w-full"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.initials} {p.dob ? `(${p.dob})` : ''}
                    </option>
                  ))}
                </select>
              </label>

              {/* Admission date */}
              <label className="form-control">
                <span className="label">
                  <span className="label-text">Admission</span>
                </span>
                <input
                  type="date"
                  className="input input-bordered w-full"
                  value={admission}
                  onChange={(e) => setAdmission(e.target.value)}
                />
              </label>

              {/* Discharge date */}
              <label className="form-control">
                <span className="label">
                  <span className="label-text">Discharge</span>
                </span>
                <input
                  type="date"
                  className="input input-bordered w-full"
                  value={discharge}
                  onChange={(e) => setDischarge(e.target.value)}
                />
              </label>

              {/* LOS */}
              <label className="form-control">
                <span className="label">
                  <span className="label-text">LOS (days)</span>
                </span>
                <input
                  type="number"
                  min={0}
                  className="input input-bordered w-full"
                  value={los}
                  onChange={(e) => setLos(e.target.value)}
                />
              </label>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button className="btn btn-primary" onClick={save}>
                  Save
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={() => router.push('/')}
                >
                  Cancel
                </button>
                {msg && (
                  <div
                    className={`ml-4 px-3 py-1 rounded ${
                      msg.toLowerCase().includes('error') ? 'bg-red-200' : 'bg-green-200'
                    }`}
                  >
                    <small>{msg}</small>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
