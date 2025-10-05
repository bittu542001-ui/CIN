// pages/outcomes/new.tsx
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type YesNo = 'No' | 'Yes';

export default function NewOutcome() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  // fields
  const [cinESUR, setCinESUR] = useState<YesNo>('No');
  const [cinKDIGO, setCinKDIGO] = useState<YesNo>('No');
  const [dialysis, setDialysis] = useState<YesNo>('No');
  const [death, setDeath] = useState<YesNo>('No');
  const [scrPeak, setScrPeak] = useState('');
  const [scrPeakDate, setScrPeakDate] = useState('');
  const [notes, setNotes] = useState('');

  // load all encounters
  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('encounters')
        .select('id, admission_date, created_at, patients(initials)')
        .order('created_at', { ascending: false });
      setLoading(false);
      if (error) {
        console.error(error);
        return;
      }
      setEncounters(data ?? []);
      if ((data ?? []).length > 0) setEncounterId(String((data as any[])[0].id));
    })();
  }, []);

  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  const save = async () => {
    if (!encounterId) { alert('Pick an encounter'); return; }
    setBusy(true);
    const payload = {
      encounter_id: encounterId,
      cin_esur_flag: cinESUR === 'Yes',
      cin_kdigo_flag: cinKDIGO === 'Yes',
      dialysis: dialysis === 'Yes',
      death: death === 'Yes',
      scr_peak_mg_dl: num(scrPeak),
      scr_peak_date: scrPeakDate || null,
      notes: notes || null,
    };
    const { error } = await supabase.from('outcomes').upsert(payload, { onConflict: 'encounter_id' });
    setBusy(false);
    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main className="min-h-screen bg-base-200 p-6">
      <div className="container mx-auto max-w-2xl">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h1 className="text-2xl font-semibold mb-4">Add Outcomes</h1>

            {loading ? (
              <div className="mb-4">Loading encounters…</div>
            ) : (
              <div className="form-control mb-4">
                <label className="label"><span className="label-text">Encounter</span></label>
                <select
                  className="select select-bordered"
                  value={encounterId}
                  onChange={e => setEncounterId(e.target.value)}
                >
                  <option value="">-- Select encounter --</option>
                  {encounters.map(e => (
                    <option key={e.id} value={e.id}>
                      {`${e.patients?.initials ?? 'NoInit'} — ${e.admission_date ? new Date(e.admission_date).toISOString().slice(0,10) : (e.created_at ? new Date(e.created_at).toISOString().slice(0,10) : e.id)}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="label"><span className="label-text">CIN (ESUR)</span></label>
                <select className="select select-bordered" value={cinESUR} onChange={e => setCinESUR(e.target.value as YesNo)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">CIN (KDIGO)</span></label>
                <select className="select select-bordered" value={cinKDIGO} onChange={e => setCinKDIGO(e.target.value as YesNo)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Dialysis</span></label>
                <select className="select select-bordered" value={dialysis} onChange={e => setDialysis(e.target.value as YesNo)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Death</span></label>
                <select className="select select-bordered" value={death} onChange={e => setDeath(e.target.value as YesNo)}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Peak SCr (mg/dL)</span></label>
                <input className="input input-bordered w-full" type="number" step="0.01" value={scrPeak} onChange={e => setScrPeak(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">Peak SCr date</span></label>
                <input className="input input-bordered w-full" type="date" value={scrPeakDate} onChange={e => setScrPeakDate(e.target.value)} />
              </div>

              <div className="md:col-span-2">
                <label className="label"><span className="label-text">Notes</span></label>
                <input className="input input-bordered w-full" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional" />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
              <button className="btn btn-ghost" onClick={() => { setEncounterId(''); }}>Clear</button>
              <button className={`btn btn-primary ${busy ? 'loading' : ''}`} onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
