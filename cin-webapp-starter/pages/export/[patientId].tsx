// pages/export/[patientId].tsx
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';
import Papa from 'papaparse';

type AnyObj = Record<string, any>;

export default function PatientExportView() {
  const router = useRouter();
  const rawId = router.query.patientId;
  const patientId = Array.isArray(rawId) ? rawId[0] : rawId;

  const [patient, setPatient] = useState<AnyObj | null>(null);
  const [encounters, setEncounters] = useState<AnyObj[]>([]);
  const [byTableByEncounter, setByTableByEncounter] = useState<Record<string, Record<string, AnyObj[]>>>({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // tables we'll try to load (safe list)
  const RELATED_TABLES = [
    'baseline_clinical',
    'history_risk',
    'procedures',
    'labs',
    'outcomes',
    'prevention', // use 'prevention' because your DB screenshot shows this table
    'scores'
  ];

  useEffect(() => {
    if (!patientId) return;
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  async function loadAll() {
    setLoading(true);
    setMsg(null);
    try {
      // 1) patient
      const { data: p, error: perr } = await supabase
        .from('patients')
        .select('*')
        .eq('id', patientId)
        .maybeSingle();
      if (perr) throw perr;
      setPatient(p ?? null);

      // 2) encounters for patient
      const { data: encs, error: eerr } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', patientId)
        .order('admission_date', { ascending: false });
      if (eerr) throw eerr;
      const encList = encs ?? [];
      setEncounters(encList);

      const encounterIds = encList.map((e: any) => e.id).filter(Boolean);

      // 3) fetch related tables (in parallel). If no encounters, skip queries.
      const tableResults: Record<string, AnyObj[]> = {};
      for (const table of RELATED_TABLES) {
        if (encounterIds.length === 0) {
          tableResults[table] = [];
          continue;
        }
        // try/catch per-table so a missing table won't break everything
        try {
          const { data, error } = await supabase
            .from(table)
            .select('*')
            .in('encounter_id', encounterIds);
          if (error) {
            // if relation doesn't exist, surface message but continue
            setMsg((prev) => (prev ? prev + '\n' + `${table}: ${error.message}` : `${table}: ${error.message}`));
            tableResults[table] = [];
            continue;
          }
          tableResults[table] = data ?? [];
        } catch (ex: any) {
          setMsg((prev) => (prev ? prev + '\n' + `${table}: ${ex.message}` : `${table}: ${ex.message}`));
          tableResults[table] = [];
        }
      }

      // 4) organize results by table -> encounter_id -> rows[]
      const byTableByEnc: Record<string, Record<string, AnyObj[]>> = {};
      for (const table of RELATED_TABLES) {
        byTableByEnc[table] = {};
        for (const row of tableResults[table] || []) {
          const eid = String(row.encounter_id ?? 'no_encounter');
          byTableByEnc[table][eid] = byTableByEnc[table][eid] || [];
          byTableByEnc[table][eid].push(row);
        }
      }
      setByTableByEncounter(byTableByEnc);
    } catch (err: any) {
      console.error('Load error', err);
      setMsg(err?.message ?? String(err));
    } finally {
      setLoading(false);
    }
  }

  // helper to present a value nicely (dates etc.)
  function niceDate(d: any) {
    if (!d) return '';
    try {
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return String(d);
      return dt.toLocaleString();
    } catch {
      return String(d);
    }
  }

  // Build CSV rows: one row per encounter (if none -> single patient row)
  function buildCsvRows() {
    if (!patient) return [];
    if ((encounters ?? []).length === 0) {
      // single patient row
      return [{
        patient_id: patient.id ?? '',
        initials: patient.initials ?? '',
        sex: patient.sex ?? '',
        age_years: patient.age_years ?? '',
        height_cm: patient.height_cm ?? '',
        weight_kg: patient.weight_kg ?? '',
        created_at: niceDate(patient.created_at)
      }];
    }

    const rows: AnyObj[] = [];
    for (const enc of encounters) {
      const eid = String(enc.id);
      const row: AnyObj = {
        patient_id: patient.id ?? '',
        initials: patient.initials ?? '',
        sex: patient.sex ?? '',
        age_years: patient.age_years ?? '',
        height_cm: patient.height_cm ?? '',
        weight_kg: patient.weight_kg ?? '',
        encounter_id: enc.id ?? '',
        encounter_admission_date: enc.admission_date ?? '',
        encounter_discharge_date: enc.discharge_date ?? '',
        encounter_created_at: niceDate(enc.created_at),
      };

      // For each related table put the JSON as a string (safe flatten)
      for (const table of RELATED_TABLES) {
        const rowsForEnc = byTableByEncounter[table]?.[eid] ?? [];
        // if single-record tables, store first object fields flattened; else store JSON
        if (rowsForEnc.length === 1 && (table === 'baseline_clinical' || table === 'history_risk' || table === 'outcomes')) {
          // flatten top-level fields (prefix with table_)
          const obj = rowsForEnc[0];
          for (const k of Object.keys(obj)) {
            if (k === 'id' || k === 'encounter_id') continue;
            row[`${table}_${k}`] = typeof obj[k] === 'object' ? JSON.stringify(obj[k]) : obj[k];
          }
        } else {
          // store JSON array as string
          row[table] = JSON.stringify(rowsForEnc);
        }
      }

      rows.push(row);
    }

    return rows;
  }

  function downloadCsvForPatient() {
    const rows = buildCsvRows();
    if (!rows || rows.length === 0) {
      setMsg('No data to export');
      return;
    }
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patient-${patient?.id ?? 'unknown'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // small typed style objects (React.CSSProperties)
  const container: React.CSSProperties = { padding: 20, maxWidth: 1000, margin: '0 auto' };
  const card: React.CSSProperties = {
    background: '#0f1720',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    color: '#e6eef6',
    boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
  };
  const preStyle: React.CSSProperties = {
    background: '#0b1220',
    color: '#d8eefe',
    padding: 10,
    borderRadius: 6,
    overflowX: 'auto'
  };

  return (
    <main style={container}>
      <h1>Export — Full Patient Profiles</h1>

      <div style={{ marginBottom: 8 }}>
        <button onClick={() => router.back()} style={{ marginRight: 8 }}>← Back</button>
        <button onClick={() => loadAll()} disabled={loading} style={{ marginRight: 8 }}>
          {loading ? 'Reloading…' : 'Reload'}
        </button>
        <button onClick={downloadCsvForPatient} style={{ background: '#6b46c1', color: '#fff', padding: '8px 14px', borderRadius: 6 }}>
          Download CSV (this patient)
        </button>
      </div>

      {msg && (
        <div style={{ ...card, background: '#03a9f4', color: '#04121a' }}>
          <strong>Notice:</strong>
          <div style={{ whiteSpace: 'pre-wrap' }}>{msg}</div>
        </div>
      )}

      {!patient && !loading && <p>No patient found (or still loading).</p>}

      {patient && (
        <section style={card}>
          <h2>Patient</h2>
          <div><strong>Initials:</strong> {patient.initials ?? '—'}</div>
          <div><strong>Sex:</strong> {patient.sex ?? '—'}</div>
          <div><strong>Age (years):</strong> {patient.age_years ?? '—'}</div>
          <div><strong>Height (cm):</strong> {patient.height_cm ?? '—'}</div>
          <div><strong>Weight (kg):</strong> {patient.weight_kg ?? '—'}</div>
          <div><strong>Created:</strong> {niceDate(patient.created_at)}</div>
        </section>
      )}

      <section>
        <h2>Encounters ({(encounters || []).length})</h2>

        {(encounters ?? []).map((enc) => {
          const eid = String(enc.id);
          const baseline = (byTableByEncounter['baseline_clinical']?.[eid] ?? [])[0] ?? null;
          const history = (byTableByEncounter['history_risk']?.[eid] ?? [])[0] ?? null;
          const proc = byTableByEncounter['procedures']?.[eid] ?? [];
          const labs = byTableByEncounter['labs']?.[eid] ?? [];
          const outcomes = byTableByEncounter['outcomes']?.[eid] ?? [];
          const prevention = byTableByEncounter['prevention']?.[eid] ?? [];
          const scores = byTableByEncounter['scores']?.[eid] ?? [];

          return (
            <article key={eid} style={{ ...card, marginBottom: 18 }}>
              <h3>Encounter — {eid}</h3>
              <div><strong>Admission:</strong> {enc.admission_date ?? '—'}</div>
              <div><strong>Discharge:</strong> {enc.discharge_date ?? '—'}</div>
              <div><strong>Created:</strong> {niceDate(enc.created_at)}</div>

              <hr style={{ margin: '12px 0', borderColor: '#102027' }} />

              <h4>Baseline Clinical</h4>
              {baseline ? (
                <pre style={preStyle}>{JSON.stringify(baseline, null, 2)}</pre>
              ) : <p>—</p>}

              <h4>History & Risk</h4>
              {history ? (
                <pre style={preStyle}>{JSON.stringify(history, null, 2)}</pre>
              ) : <p>—</p>}

              <h4>Procedures ({proc.length})</h4>
              {proc.length ? <pre style={preStyle}>{JSON.stringify(proc, null, 2)}</pre> : <p>—</p>}

              <h4>Labs ({labs.length})</h4>
              {labs.length ? <pre style={preStyle}>{JSON.stringify(labs, null, 2)}</pre> : <p>—</p>}

              <h4>Outcomes ({outcomes.length})</h4>
              {outcomes.length ? <pre style={preStyle}>{JSON.stringify(outcomes, null, 2)}</pre> : <p>—</p>}

              <h4>Prevention ({prevention.length})</h4>
              {prevention.length ? <pre style={preStyle}>{JSON.stringify(prevention, null, 2)}</pre> : <p>—</p>}

              <h4>Scores ({scores.length})</h4>
              {scores.length ? <pre style={preStyle}>{JSON.stringify(scores, null, 2)}</pre> : <p>—</p>}
            </article>
          );
        })}
      </section>
    </main>
  );
}
