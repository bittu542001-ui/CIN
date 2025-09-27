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
  const router = useRouter();

  useEffect(() => {
    // Load encounters with patient initials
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

    if (error) setMsg(error.message);
    else { setMsg('Saved'); router.push('/'); }
  };

  return (
    <main>
      <h1>Add Procedure</h1>
      <div style={{ display: 'grid', gap: 8, maxWidth: 640 }}>
        <label>Encounter
          <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
            <option value="">-- Select --</option>
            {encounters.map((e: any) => (
              <option key={e.id} value={e.id}>
                {e.patients?.initials || 'NoInit'} — {e.admission_date || 'no date'}
              </option>
            ))}
          </select>
        </label>

        <label>Procedure Type
          <select value={ptype} onChange={e => setPtype(e.target.value)}>
            {procTypes.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Indication
          <select value={ind} onChange={e => setInd(e.target.value)}>
            {indications.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Access Site
          <select value={access} onChange={e => setAccess(e.target.value)}>
            {accessSites.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Number of Stents <input type="number" value={numStents} onChange={e => setNumStents(e.target.value)} /></label>
        <label>Stent Type <input placeholder="DES/BMS/etc." value={stentType} onChange={e => setStentType(e.target.value)} /></label>
        <label>Vessels Treated <input type="number" value={vessels} onChange={e => setVessels(e.target.value)} /></label>

        <label>Lesion Complexity
          <select value={lesion} onChange={e => setLesion(e.target.value)}>
            {lesionClass.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Contrast Type
          <select value={cType} onChange={e => setCType(e.target.value)}>
            {contrastType.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Contrast Volume (mL) <input type="number" value={cVol} onChange={e => setCVol(e.target.value)} /></label>

        <label>Intra-procedural Instability
          <input placeholder="e.g., hypotension/no-reflow" value={instability} onChange={e => setInstability(e.target.value)} />
        </label>

        <label>IABP Used
          <select value={iabp} onChange={e => setIabp(e.target.value)}>
            {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Nephrotoxic Drugs During PCI
          <select value={nephroDuring} onChange={e => setNephroDuring(e.target.value)}>
            {yesno.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>

        <label>Nephrotoxic Drugs Note
          <input placeholder="name/dose if any" value={nephroNote} onChange={e => setNephroNote(e.target.value)} />
        </label>

        <label>Complications
          <input placeholder="bleeding, perforation, no-reflow..." value={complications} onChange={e => setComplications(e.target.value)} />
        </label>

        <button onClick={save}>Save</button>
        {msg && <p style={{ color: msg === 'Saved' ? 'green' : 'red' }}>{msg}</p>}
      </div>
    </main>
  );
}
