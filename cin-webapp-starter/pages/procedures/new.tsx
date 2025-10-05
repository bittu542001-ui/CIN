// pages/procedures/new.tsx
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';

type Opt = { value: string; label: string };

const yesno: Opt[] = [{ value: 'No', label: 'No' }, { value: 'Yes', label: 'Yes' }];

const procTypes: Opt[] = [
  { value: 'Diagnostic CAG', label: 'Diagnostic CAG' },
  { value: 'PCI', label: 'PCI' },
  { value: 'Primary PCI', label: 'Primary PCI' },
  { value: 'CT Angio', label: 'CT Angio' },
  { value: 'Peripheral Angio', label: 'Peripheral Angio' },
  { value: 'Other', label: 'Other' }
];

const indications: Opt[] = [
  { value: 'Elective', label: 'Elective' },
  { value: 'Urgent', label: 'Urgent' },
  { value: 'Emergency/STEMI', label: 'Emergency/STEMI' }
];

const accessSites: Opt[] = [
  { value: 'Femoral', label: 'Femoral' },
  { value: 'Radial', label: 'Radial' },
  { value: 'Brachial', label: 'Brachial' }
];

const lesionClass: Opt[] = ['A', 'B1', 'B2', 'C'].map(v => ({ value: v, label: v }));

const contrastType: Opt[] = [
  { value: 'Low-osmolar', label: 'Low-osmolar' },
  { value: 'Iso-osmolar', label: 'Iso-osmolar' },
  { value: 'Other', label: 'Other' }
];

export default function ProcedureNew() {
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');

  const [ptype, setPtype] = useState('Diagnostic CAG');
  const [ind, setInd] = useState('Elective');
  const [access, setAccess] = useState('Radial');

  const [numStents, setNumStents] = useState('');
  const [stentType, setStentType] = useState('');
  const [vessels, setVessels] = useState('');
  const [lesion, setLesion] = useState('A');

  const [cType, setCType] = useState('Low-osmolar');
  const [cVol, setCVol] = useState('');

  const [instability, setInstability] = useState(''); // free text
  const [iabp, setIabp] = useState('No');
  const [nephroDuring, setNephroDuring] = useState('No');
  const [nephroNote, setNephroNote] = useState('');
  const [complications, setComplications] = useState('');

  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Load encounters with patient initials and admission date
    supabase
      .from('encounters')
      .select('id, admission_date, patients(initials)')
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

    const { error } = await supabase.from('procedures').insert({
      encounter_id: encounterId,
      procedure_type: ptype,
      indication: ind,
      access_site: access,
      num_stents: numStents ? Number(numStents) : null,
      stent_type: stentType || null,
      vessels_treated: vessels ? Number(vessels) : null,
      lesion_complexity: lesion,
      contrast_type: cType,
      contrast_volume_ml: cVol ? Number(cVol) : null,
      intra_procedural_instability: instability || null,
      iabp_used: iabp,
      nephrotoxic_drugs_during_pci: nephroDuring,
      nephrotoxic_during_note: nephroNote || null,
      complications: complications || null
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
            <h1 className="text-2xl font-semibold mb-4">Add Procedure</h1>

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
                    {`${e.patients?.initials ?? 'NoInit'} — ${e.admission_date ? new Date(e.admission_date).toISOString().slice(0,10) : 'no date'}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="label"><span className="label-text">Procedure Type</span></label>
                <select className="select select-bordered" value={ptype} onChange={e => setPtype(e.target.value)}>
                  {procTypes.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Indication</span></label>
                <select className="select select-bordered" value={ind} onChange={e => setInd(e.target.value)}>
                  {indications.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Access Site</span></label>
                <select className="select select-bordered" value={access} onChange={e => setAccess(e.target.value)}>
                  {accessSites.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Number of Stents</span></label>
                <input className="input input-bordered" type="number" value={numStents} onChange={e => setNumStents(e.target.value)} placeholder="e.g. 1" />
              </div>

              <div>
                <label className="label"><span className="label-text">Stent Type</span></label>
                <input className="input input-bordered" placeholder="DES / BMS / ..." value={stentType} onChange={e => setStentType(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">Vessels Treated</span></label>
                <input className="input input-bordered" type="number" value={vessels} onChange={e => setVessels(e.target.value)} placeholder="number" />
              </div>

              <div>
                <label className="label"><span className="label-text">Lesion Complexity</span></label>
                <select className="select select-bordered" value={lesion} onChange={e => setLesion(e.target.value)}>
                  {lesionClass.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Contrast Type</span></label>
                <select className="select select-bordered" value={cType} onChange={e => setCType(e.target.value)}>
                  {contrastType.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Contrast Volume (mL)</span></label>
                <input className="input input-bordered" type="number" value={cVol} onChange={e => setCVol(e.target.value)} placeholder="e.g. 100" />
              </div>

              <div className="md:col-span-2">
                <label className="label"><span className="label-text">Intra-procedural Instability</span></label>
                <input className="input input-bordered w-full" placeholder="e.g., hypotension/no-reflow" value={instability} onChange={e => setInstability(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text">IABP Used</span></label>
                <select className="select select-bordered" value={iabp} onChange={e => setIabp(e.target.value)}>
                  {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Nephrotoxic Drugs During PCI</span></label>
                <select className="select select-bordered" value={nephroDuring} onChange={e => setNephroDuring(e.target.value)}>
                  {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text">Nephrotoxic Drugs Note</span></label>
                <input className="input input-bordered" placeholder="name/dose if any" value={nephroNote} onChange={e => setNephroNote(e.target.value)} />
              </div>

              <div className="md:col-span-2">
                <label className="label"><span className="label-text">Complications</span></label>
                <input className="input input-bordered w-full" placeholder="bleeding, perforation, no-reflow..." value={complications} onChange={e => setComplications(e.target.value)} />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
              <button className="btn btn-ghost" onClick={() => router.back()}>Cancel</button>
              <button className={`btn btn-primary ${busy ? 'loading' : ''}`} onClick={save} disabled={busy}>Save</button>
            </div>

            {msg && <div className={`mt-3 ${msg === 'Saved' ? 'text-green-600' : 'text-red-600'}`}>{msg}</div>}
          </div>
        </div>
      </div>
    </main>
  );
}
