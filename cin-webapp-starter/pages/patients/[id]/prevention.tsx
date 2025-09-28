// pages/patients/[id]/prevention.tsx
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';

export default function PatientPrevention() {
  const router = useRouter();
  const { id } = router.query; // patient_id
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState('');
  const [loading, setLoading] = useState(false);

  // prevention fields
  const [protocol, setProtocol] = useState('');
  const [timing, setTiming] = useState('');
  const [rate, setRate] = useState('');
  const [duration, setDuration] = useState('');
  const [total, setTotal] = useState('');
  const [diureticUsed, setDiureticUsed] = useState('No');
  const [diureticNote, setDiureticNote] = useState('');
  const [nacUsed, setNacUsed] = useState('No');
  const [nacDose, setNacDose] = useState('');
  const [nacRoute, setNacRoute] = useState('');
  const [statinHighDose, setStatinHighDose] = useState('No');
  const [statinName, setStatinName] = useState('');
  const [statinDose, setStatinDose] = useState('');
  const [vitCUsed, setVitCUsed] = useState('No');
  const [vitCDose, setVitCDose] = useState('');
  const [theophylline, setTheophylline] = useState('');
  const [strategies, setStrategies] = useState('');
  const [withheldMeds, setWithheldMeds] = useState('');

  // load encounters
  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', id);
      if (error) alert(error.message);
      else {
        setEncounters(data || []);
        if (data && data.length > 0) setEncounterId(data[0].id);
      }
    })();
  }, [id]);

  // load prevention row whenever encounter changes
  useEffect(() => {
    if (!encounterId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('prevention')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();
      if (error && error.code !== 'PGRST116') alert(error.message);
      if (data) {
        setProtocol(data.protocol || '');
        setTiming(data.timing || '');
        setRate(data.rate || '');
        setDuration(data.duration || '');
        setTotal(data.total || '');
        setDiureticUsed(data.diuretic_used || 'No');
        setDiureticNote(data.diuretic_note || '');
        setNacUsed(data.nac_used || 'No');
        setNacDose(data.nac_dose || '');
        setNacRoute(data.nac_route || '');
        setStatinHighDose(data.statin_high_dose || 'No');
        setStatinName(data.statin_name || '');
        setStatinDose(data.statin_dose || '');
        setVitCUsed(data.vitc_used || 'No');
        setVitCDose(data.vitc_dose || '');
        setTheophylline(data.theophylline || '');
        setStrategies(data.strategies || '');
        setWithheldMeds(data.withheld_meds || '');
      }
      setLoading(false);
    })();
  }, [encounterId]);

  const save = async () => {
    if (!encounterId) return alert('Select encounter first');
    const { error } = await supabase.from('prevention').upsert({
      encounter_id: encounterId,
      protocol,
      timing,
      rate: rate ? Number(rate) : null,
      duration: duration ? Number(duration) : null,
      total: total ? Number(total) : null,
      diuretic_used: diureticUsed,
      diuretic_note: diureticNote,
      nac_used: nacUsed,
      nac_dose: nacDose,
      nac_route: nacRoute,
      statin_high_dose: statinHighDose,
      statin_name: statinName,
      statin_dose: statinDose,
      vitc_used: vitCUsed,
      vitc_dose: vitCDose,
      theophylline,
      strategies,
      withheld_meds: withheldMeds
    }, { onConflict: 'encounter_id' });
    if (error) alert(error.message);
    else alert('Saved');
  };

  return (
    <main style={{ padding: 20 }}>
      <p><a href={`/patients/${id}`}>← Back to Patient</a></p>
      <h1>Prevention</h1>
      <label>Encounter{' '}
        <select value={encounterId} onChange={e => setEncounterId(e.target.value)}>
          {encounters.map(e => <option key={e.id} value={e.id}>{e.id}</option>)}
        </select>
      </label>

      <h3>Hydration</h3>
      <input placeholder="Protocol" value={protocol} onChange={e=>setProtocol(e.target.value)} />
      <input placeholder="Timing" value={timing} onChange={e=>setTiming(e.target.value)} />
      <input placeholder="Rate (mL/h)" value={rate} onChange={e=>setRate(e.target.value)} />
      <input placeholder="Duration (h)" value={duration} onChange={e=>setDuration(e.target.value)} />
      <input placeholder="Total (mL)" value={total} onChange={e=>setTotal(e.target.value)} />

      <h3>Diuretics</h3>
      <select value={diureticUsed} onChange={e=>setDiureticUsed(e.target.value)}>
        <option>No</option><option>Yes</option>
      </select>
      <input placeholder="Note" value={diureticNote} onChange={e=>setDiureticNote(e.target.value)} />

      <h3>N-acetylcysteine (NAC)</h3>
      <select value={nacUsed} onChange={e=>setNacUsed(e.target.value)}>
        <option>No</option><option>Yes</option>
      </select>
      <input placeholder="Dose (mg)" value={nacDose} onChange={e=>setNacDose(e.target.value)} />
      <input placeholder="Route" value={nacRoute} onChange={e=>setNacRoute(e.target.value)} />

      <h3>Statins</h3>
      <select value={statinHighDose} onChange={e=>setStatinHighDose(e.target.value)}>
        <option>No</option><option>Yes</option>
      </select>
      <input placeholder="Name" value={statinName} onChange={e=>setStatinName(e.target.value)} />
      <input placeholder="Dose (mg)" value={statinDose} onChange={e=>setStatinDose(e.target.value)} />

      <h3>Vitamins / Others</h3>
      <select value={vitCUsed} onChange={e=>setVitCUsed(e.target.value)}>
        <option>No</option><option>Yes</option>
      </select>
      <input placeholder="Vitamin C Dose" value={vitCDose} onChange={e=>setVitCDose(e.target.value)} />
      <input placeholder="Theophylline/Other" value={theophylline} onChange={e=>setTheophylline(e.target.value)} />

      <h3>Strategies</h3>
      <input placeholder="Contrast minimization strategies" value={strategies} onChange={e=>setStrategies(e.target.value)} />
      <input placeholder="Withheld nephrotoxic meds" value={withheldMeds} onChange={e=>setWithheldMeds(e.target.value)} />

      <button onClick={save} disabled={loading}>Save</button>
    </main>
  );
}
