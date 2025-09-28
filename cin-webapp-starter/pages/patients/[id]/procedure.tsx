import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';

type Opt = 'Yes' | 'No';

const yesno: Opt[] = ['No', 'Yes'];

const procedureTypes = [
  'Diagnostic CAG',
  'PCI',
  'Primary PCI',
  'CT Angio',
  'Peripheral Angio',
  'Other',
] as const;

const indications = ['Elective', 'Urgent', 'Emergency/STEMI'] as const;

const accessSites = ['Femoral', 'Radial', 'Brachial'] as const;

const lesionClasses = ['A', 'B1', 'B2', 'C'] as const;

const contrastTypes = ['Low-osmolar', 'Iso-osmolar', 'Other'] as const;

export default function PatientProcedure() {
  const router = useRouter();
  const { id } = router.query; // patient id
  const patientId = id as string | undefined;

  const [loading, setLoading] = useState(false);

  // encounter list + chosen encounter
  const [encounters, setEncounters] = useState<any[]>([]);
  const [encounterId, setEncounterId] = useState<string>('');

  // form fields
  const [procedureType, setProcedureType] =
    useState<(typeof procedureTypes)[number]>('Diagnostic CAG');
  const [indication, setIndication] =
    useState<(typeof indications)[number]>('Elective');
  const [accessSite, setAccessSite] =
    useState<(typeof accessSites)[number]>('Radial');

  const [numStents, setNumStents] = useState<string>(''); // number input as string
  const [stentType, setStentType] = useState<string>(''); // free text
  const [vesselsTreated, setVesselsTreated] = useState<string>(''); // free text

  const [lesionClass, setLesionClass] =
    useState<(typeof lesionClasses)[number]>('A');

  const [contrastType, setContrastType] =
    useState<(typeof contrastTypes)[number]>('Low-osmolar');
  const [contrastVolume, setContrastVolume] = useState<string>(''); // mL

  const [instability, setInstability] = useState<string>(''); // e.g., hypotension / no-reflow
  const [iabp, setIabp] = useState<Opt>('No');

  const [nephroDuringPci, setNephroDuringPci] = useState<Opt>('No');
  const [nephroNote, setNephroNote] = useState<string>(''); // names / doses

  const [complications, setComplications] = useState<string>(''); // free text list

  // helper: safe number (empty -> null)
  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  // ---------- load encounters for this patient (and sort robustly) ----------
  useEffect(() => {
    if (!patientId) return;

    (async () => {
      setLoading(true);
      // grab ALL columns so we don't crash if a date column is missing
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', patientId);

      if (error) {
        alert(error.message);
        setLoading(false);
        return;
      }

      // sort by any "date-like" column we can find
      const getTime = (e: any) =>
        new Date(
          e.date || e.encounter_date || e.performed_at || e.created_at || 0
        ).getTime();

      const list = (data ?? []).sort((a, b) => getTime(b) - getTime(a));
      setEncounters(list);

      // label to show in the dropdown
      const encLabel = (e: any) => {
        const ts = e.date || e.encounter_date || e.performed_at || e.created_at;
        return ts ? new Date(ts).toLocaleString() : `Encounter ${e.id}`;
      };
      // attach label (purely for UI; DB is unchanged)
      const withLabels = list.map((e) => ({ ...e, _label: encLabel(e) }));
      setEncounters(withLabels);

      // pre-select most recent
      if (withLabels.length > 0) setEncounterId(withLabels[0].id);
      setLoading(false);
    })();
  }, [patientId]);

  // ---------- load existing procedure row whenever encounter changes ----------
  useEffect(() => {
    if (!encounterId) return;

    (async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from('procedures')
        .select('*')
        .eq('encounter_id', encounterId)
        .maybeSingle();

      // if it's a "no rows" error, ignore; otherwise show it
      if (error && error.code !== 'PGRST116') {
        alert(error.message);
        setLoading(false);
        return;
      }

      if (data) {
        setProcedureType(
          (data.procedure_type as typeof procedureTypes[number]) ??
            'Diagnostic CAG'
        );
        setIndication(
          (data.indication as typeof indications[number]) ?? 'Elective'
        );
        setAccessSite(
          (data.access_site as typeof accessSites[number]) ?? 'Radial'
        );

        setNumStents(data.num_stents?.toString() ?? '');
        setStentType(data.stent_type ?? '');
        setVesselsTreated(data.vessels_treated ?? '');

        setLesionClass(
          (data.lesion_complexity as typeof lesionClasses[number]) ?? 'A'
        );

        setContrastType(
          (data.contrast_type as typeof contrastTypes[number]) ?? 'Low-osmolar'
        );
        setContrastVolume(data.contrast_volume_ml?.toString() ?? '');

        setInstability(data.intra_procedural_instability ?? '');
        setIabp((data.iabp_used as Opt) ?? 'No');

        setNephroDuringPci(
          (data.nephrotoxic_drugs_during_pci as Opt) ?? 'No'
        );
        setNephroNote(data.nephrotoxic_drugs_note ?? '');

        setComplications(data.complications ?? '');
      } else {
        // no row yet — reset to defaults
        setProcedureType('Diagnostic CAG');
        setIndication('Elective');
        setAccessSite('Radial');

        setNumStents('');
        setStentType('');
        setVesselsTreated('');

        setLesionClass('A');

        setContrastType('Low-osmolar');
        setContrastVolume('');

        setInstability('');
        setIabp('No');

        setNephroDuringPci('No');
        setNephroNote('');

        setComplications('');
      }

      setLoading(false);
    })();
  }, [encounterId]);

  // ---------- save (upsert on encounter_id) ----------
  const onSave = async () => {
    if (!encounterId) {
      alert('Please choose an encounter first.');
      return;
    }
    setLoading(true);

    const payload = {
      encounter_id: encounterId,
      procedure_type: procedureType,
      indication,
      access_site: accessSite,

      num_stents: num(numStents),
      stent_type: stentType || null,
      vessels_treated: vesselsTreated || null,

      lesion_complexity: lesionClass,
      contrast_type: contrastType,
      contrast_volume_ml: num(contrastVolume),

      intra_procedural_instability: instability || null,
      iabp_used: iabp,

      nephrotoxic_drugs_during_pci: nephroDuringPci,
      nephrotoxic_drugs_note: nephroNote || null,

      complications: complications || null,
    };

    const { error } = await supabase
      .from('procedures')
      .upsert(payload, { onConflict: 'encounter_id' });

    setLoading(false);

    if (error) {
      alert(error.message);
    } else {
      alert('Saved!');
    }
  };

  return (
    <main style={{ padding: 20, maxWidth: 740 }}>
      <h1>Procedure</h1>
      <p>
        <Link href={`/patients/${patientId}`}>{'← Back to Patient'}</Link>
      </p>

      {/* Encounter */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>
          Encounter{' '}
          <select
            value={encounterId}
            onChange={(e) => setEncounterId(e.target.value)}
          >
            {encounters.length === 0 && <option value="">-- Select --</option>}
            {encounters.map((e) => (
              <option key={e.id} value={e.id}>
                {e._label ?? `Encounter ${e.id}`}
              </option>
            ))}
          </select>
        </label>

        {/* Indication */}
        <label>
          Indication{' '}
          <select
            value={indication}
            onChange={(e) =>
              setIndication(e.target.value as (typeof indications)[number])
            }
          >
            {indications.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        {/* Procedure type */}
        <label>
          Procedure Type{' '}
          <select
            value={procedureType}
            onChange={(e) =>
              setProcedureType(e.target.value as (typeof procedureTypes)[number])
            }
          >
            {procedureTypes.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        {/* Access site */}
        <label>
          Access Site{' '}
          <select
            value={accessSite}
            onChange={(e) =>
              setAccessSite(e.target.value as (typeof accessSites)[number])
            }
          >
            {accessSites.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        {/* Number of stents */}
        <label>
          Number of Stents
          <input
            type="number"
            value={numStents}
            onChange={(e) => setNumStents(e.target.value)}
            placeholder=""
          />
        </label>

        {/* Vessels treated */}
        <label>
          Vessels Treated
          <input
            type="text"
            value={vesselsTreated}
            onChange={(e) => setVesselsTreated(e.target.value)}
            placeholder=""
          />
        </label>

        {/* Stent type */}
        <label>
          Stent Type (DES/BMS/etc.)
          <input
            type="text"
            value={stentType}
            onChange={(e) => setStentType(e.target.value)}
            placeholder="DES/BMS/etc."
          />
        </label>

        {/* Lesion complexity */}
        <label>
          Lesion Complexity{' '}
          <select
            value={lesionClass}
            onChange={(e) =>
              setLesionClass(e.target.value as (typeof lesionClasses)[number])
            }
          >
            {lesionClasses.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        {/* Contrast type */}
        <label>
          Contrast Type{' '}
          <select
            value={contrastType}
            onChange={(e) =>
              setContrastType(e.target.value as (typeof contrastTypes)[number])
            }
          >
            {contrastTypes.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        {/* Contrast volume */}
        <label>
          Contrast Volume (mL)
          <input
            type="number"
            value={contrastVolume}
            onChange={(e) => setContrastVolume(e.target.value)}
            placeholder=""
          />
        </label>

        {/* Instability */}
        <label>
          Intra-procedural Instability (e.g., hypotension / no-reflow)
          <input
            type="text"
            value={instability}
            onChange={(e) => setInstability(e.target.value)}
            placeholder="e.g., hypotension / no-reflow"
          />
        </label>

        {/* IABP */}
        <label>
          IABP Used{' '}
          <select
            value={iabp}
            onChange={(e) => setIabp(e.target.value as Opt)}
          >
            {yesno.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        {/* Nephrotoxic drugs during PCI */}
        <label>
          Nephrotoxic Drugs During PCI{' '}
          <select
            value={nephroDuringPci}
            onChange={(e) => setNephroDuringPci(e.target.value as Opt)}
          >
            {yesno.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        {/* Nephro note */}
        <label>
          Nephrotoxic Drugs Note (names/doses if any)
          <input
            type="text"
            value={nephroNote}
            onChange={(e) => setNephroNote(e.target.value)}
            placeholder="name/dose if any"
          />
        </label>

        {/* Complications */}
        <label style={{ gridColumn: '1 / span 2' }}>
          Complications (bleeding, perforation, no-reflow…)
          <input
            type="text"
            value={complications}
            onChange={(e) => setComplications(e.target.value)}
            placeholder="bleeding, perforation, no-reflow"
          />
        </label>
      </div>

      <div style={{ marginTop: 14 }}>
        <button disabled={loading} onClick={onSave}>
          {loading ? 'Saving…' : 'Save'}
        </button>
      </div>
    </main>
  );
}
