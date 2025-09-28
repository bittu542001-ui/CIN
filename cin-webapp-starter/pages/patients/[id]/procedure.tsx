import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';

// ---------- dropdown option sets (exactly like your screenshots) ----------
const PROC_TYPES = ['Diagnostic CAG', 'PCI', 'Primary PCI', 'CT Angio', 'Peripheral Angio', 'Other'] as const;
const INDICATIONS = ['Elective', 'Urgent', 'Emergency/STEMI'] as const;
const ACCESS_SITES = ['Femoral', 'Radial', 'Brachial'] as const;
const LESION_COMPLEXITY = ['A', 'B1', 'B2', 'C'] as const;
const CONTRAST_TYPES = ['Low-osmolar', 'Iso-osmolar', 'Other'] as const;
const YESNO = ['No', 'Yes'] as const;

type Opt = string;

export default function PatientProcedure() {
  const router = useRouter();
  const { id } = router.query; // patient id
  const patientId = useMemo(() => (typeof id === 'string' ? id : ''), [id]);

  // encounters for this patient (to choose which encounter to attach)
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // existing procedure row for the chosen encounter (if any)
  const [procRow, setProcRow] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ---- form state
  const [procType, setProcType] = useState<Opt>('Diagnostic CAG');
  const [indication, setIndication] = useState<Opt>('Elective');
  const [accessSite, setAccessSite] = useState<Opt>('Radial');

  const [stentsNum, setStentsNum] = useState<string>(''); // number
  const [stentType, setStentType] = useState<string>('');  // e.g. DES/BMS/etc.
  const [vessels, setVessels] = useState<string>('');      // free text

  const [lesion, setLesion] = useState<Opt>('A');
  const [contrastType, setContrastType] = useState<Opt>('Low-osmolar');
  const [contrastVol, setContrastVol] = useState<string>(''); // number

  const [instability, setInstability] = useState<string>(''); // e.g., hypotension / no-reflow
  const [iabp, setIabp] = useState<Opt>('No');
  const [nephroDuringPci, setNephroDuringPci] = useState<Opt>('No');
  const [nephroNote, setNephroNote] = useState<string>('');
  const [complications, setComplications] = useState<string>(''); // bleeding, perforation, no-reflow, ...

  // helpers
  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // --------- load encounters for patient
  useEffect(() => {
    if (!patientId) return;

    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('encounters')
        .select('id, date')
        .eq('patient_id', patientId)
        .order('date', { ascending: false });

      if (error) {
        alert(error.message);
        setLoading(false);
        return;
      }

      setEncounters(data ?? []);
      // pre-select most recent encounter
      if ((data?.length ?? 0) > 0) setEncounterId(data![0].id);
      setLoading(false);
    })();
  }, [patientId]);

  // --------- load existing procedure row whenever encounter changes
  useEffect(() => {
    if (!encounterId) return;

    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('procedures')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        // ignore "no rows" (PGRST116)
        alert(error.message);
      }

      const row = data ?? null;
      setProcRow(row);

      // hydrate form with existing row or defaults
      setProcType(row?.proc_type ?? 'Diagnostic CAG');
      setIndication(row?.indication ?? 'Elective');
      setAccessSite(row?.access_site ?? 'Radial');

      setStentsNum(row?.stents_num != null ? String(row.stents_num) : '');
      setStentType(row?.stent_type ?? '');
      setVessels(row?.vessels ?? '');

      setLesion(row?.lesion_complexity ?? 'A');
      setContrastType(row?.contrast_type ?? 'Low-osmolar');
      setContrastVol(row?.contrast_volume != null ? String(row.contrast_volume) : '');

      setInstability(row?.intra_instability ?? '');
      setIabp(row?.iabp_used ? 'Yes' : 'No');
      setNephroDuringPci(row?.nephrotoxic_during_pci ? 'Yes' : 'No');
      setNephroNote(row?.nephrotoxic_note ?? '');
      setComplications(row?.complications ?? '');

      setLoading(false);
    })();
  }, [encounterId]);

  // ---------- save (insert or update via upsert)
  const onSave = async () => {
    if (!patientId || !encounterId) {
      alert('Please choose an Encounter first.');
      return;
    }
    setSaving(true);

    const payload = {
      patient_id: patientId,
      encounter_id: encounterId,
      proc_type: procType,
      indication,
      access_site: accessSite,
      stents_num: num(stentsNum),
      stent_type: stentType || null,
      vessels: vessels || null,
      lesion_complexity: lesion,
      contrast_type: contrastType,
      contrast_volume: num(contrastVol),
      intra_instability: instability || null,
      iabp_used: iabp === 'Yes',
      nephrotoxic_during_pci: nephroDuringPci === 'Yes',
      nephrotoxic_note: nephroNote || null,
      complications: complications || null,
    };

    // If there is an existing row, include its id to update; else let upsert match on (encounter_id)
    const { data, error } = await supabase
      .from('procedures')
      .upsert(payload, { onConflict: 'encounter_id' })
      .select()
      .maybeSingle();

    setSaving(false);

    if (error) {
      alert(error.message);
    } else {
      setProcRow(data);
      alert('Procedure saved.');
    }
  };

  if (!patientId) return <p style={{ padding: 20 }}>Loading…</p>;

  return (
    <main style={{ padding: 20, maxWidth: 820 }}>
      <h1>Procedure</h1>

      <p>
        <Link href={`/patients/${patientId}`}>← Back to Patient</Link>
      </p>

      {/* Encounter selector */}
      <label>
        Encounter{' '}
        <select
          value={encounterId}
          onChange={(e) => setEncounterId(e.target.value)}
        >
          <option value="">-- Select --</option>
          {encounters.map((e) => (
            <option key={e.id} value={e.id}>
              {e.date ? new Date(e.date).toLocaleString() : e.id}
            </option>
          ))}
        </select>
      </label>

      <hr />

      {/* the form */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>
          Procedure Type{' '}
          <select value={procType} onChange={(e) => setProcType(e.target.value)}>
            {PROC_TYPES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label>
          Indication{' '}
          <select value={indication} onChange={(e) => setIndication(e.target.value)}>
            {INDICATIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label>
          Access Site{' '}
          <select value={accessSite} onChange={(e) => setAccessSite(e.target.value)}>
            {ACCESS_SITES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label>
          Number of Stents
          <input type="number" value={stentsNum} onChange={(e) => setStentsNum(e.target.value)} />
        </label>

        <label>
          Stent Type (DES/BMS/etc.)
          <input value={stentType} onChange={(e) => setStentType(e.target.value)} />
        </label>

        <label>
          Vessels Treated
          <input value={vessels} onChange={(e) => setVessels(e.target.value)} />
        </label>

        <label>
          Lesion Complexity{' '}
          <select value={lesion} onChange={(e) => setLesion(e.target.value)}>
            {LESION_COMPLEXITY.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label>
          Contrast Type{' '}
          <select value={contrastType} onChange={(e) => setContrastType(e.target.value)}>
            {CONTRAST_TYPES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label>
          Contrast Volume (mL)
          <input type="number" value={contrastVol} onChange={(e) => setContrastVol(e.target.value)} />
        </label>

        <label>
          Intra-procedural Instability (e.g., hypotension / no-reflow)
          <input value={instability} onChange={(e) => setInstability(e.target.value)} />
        </label>

        <label>
          IABP Used{' '}
          <select value={iabp} onChange={(e) => setIabp(e.target.value)}>
            {YESNO.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label>
          Nephrotoxic Drugs During PCI{' '}
          <select value={nephroDuringPci} onChange={(e) => setNephroDuringPci(e.target.value)}>
            {YESNO.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label style={{ gridColumn: '1 / span 2' }}>
          Nephrotoxic Drugs Note (name/dose if any)
          <input value={nephroNote} onChange={(e) => setNephroNote(e.target.value)} />
        </label>

        <label style={{ gridColumn: '1 / span 2' }}>
          Complications (bleeding, perforation, no-reflow…)
          <input value={complications} onChange={(e) => setComplications(e.target.value)} />
        </label>
      </div>

      <div style={{ marginTop: 16 }}>
        <button disabled={saving} onClick={onSave}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        {' '}
        {procRow ? <span style={{ opacity: 0.7 }}>Last saved for this encounter.</span> : null}
      </div>
    </main>
  );
}
