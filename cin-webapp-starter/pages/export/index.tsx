// pages/export/index.tsx
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type Patient = {
  id: string;
  initials?: string | null;
  sex?: string | null;
  age_years?: number | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  created_at?: string | null;
};

export default function ExportPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selected, setSelected] = useState<Record<string,boolean>>({});
  const [loading, setLoading] = useState(false);
  const [fetchingProfiles, setFetchingProfiles] = useState(false);
  const [msg, setMsg] = useState<string|null>(null);

  // load patients (id + simple meta)
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('patients')
        .select('id, initials, sex, age_years, height_cm, weight_kg, created_at')
        .order('created_at', { ascending: false });

      if (error) { setMsg(error.message); return; }
      setPatients(data ?? []);
    })();
  }, []);

  function toggle(id: string) {
    setSelected(s => ({ ...s, [id]: !s[id] }));
  }
  function selectAll() {
    const all: Record<string,boolean> = {};
    patients.forEach(p => { all[p.id] = true; });
    setSelected(all);
  }
  function clearAll() { setSelected({}); }

  // build & download CSV for selected patients
  const exportSelected = async () => {
    setMsg(null);
    const selectedIds = Object.keys(selected).filter(k => selected[k]);
    if (!selectedIds.length) { setMsg('Pick at least one patient'); return; }

    setFetchingProfiles(true);
    try {
      /**
       * Fetch encounters (all encounters for selected patients) + nested related records.
       * We will then pick the latest encounter per patient on the client and flatten everything.
       *
       * NOTE: adjust nested select names if your DB table names differ.
       */
      const { data: encountersRaw, error } = await supabase
        .from('encounters')
        .select(`
          *,
          patients(id, initials, sex, age_years, height_cm, weight_kg, created_at),
          baseline_clinical(*),
          history_risk(*),
          labs(*),
          procedures(*),
          prevention_measures(*),
          outcomes(*),
          scores(*)
        `)
        .in('patient_id', selectedIds)
        .order('created_at', { ascending: false });

      if (error) { throw error; }

      // Build a map: patientId -> latest encounter (since we ordered descending by created_at)
      const latestByPatient: Record<string, any> = {};
      (encountersRaw || []).forEach((enc: any) => {
        const pid = String(enc.patient_id);
        if (!latestByPatient[pid]) latestByPatient[pid] = enc;
      });

      // For patients with no encounters fetched, still include patient row with nulls
      // Fetch patient rows for selected ids to ensure we have patient meta for those without encounters
      const { data: pats, error: perr } = await supabase
        .from('patients')
        .select('id, initials, sex, age_years, height_cm, weight_kg, created_at')
        .in('id', selectedIds);

      if (perr) throw perr;
      const patientMap: Record<string, Patient> = {};
      (pats || []).forEach((p:any) => { patientMap[p.id] = p; });

      // Build CSV rows (one row per patient). Flattening rules:
      // - patient fields straightforward
      // - encounter fields (admission_date, discharge_date, los_days, created_at)
      // - baseline/history/labs/etc: if present, take the first object (they are single per encounter in your app)
      // - procedures: join into a single string with summaries (type | contrast ml | complications)
      // - labs: include a couple key flags (e.g., baseline SCr and scr_48h if available) and join remainder
      const rows: Record<string, any>[] = selectedIds.map(pid => {
        const enc = latestByPatient[pid] ?? null;
        const pat = patientMap[pid] ?? null;

        // helper to safely pick a nested object or null
        const pick = (obj: any, key: string) => (obj && obj[key] !== undefined ? obj[key] : null);

        const baseline = enc?.baseline_clinical ?? null;
        const history = enc?.history_risk ?? null;
        const labs = enc?.labs ?? null;
        const outcomes = enc?.outcomes ?? null;
        const scores = enc?.scores ?? null;
        const prevention = enc?.prevention_measures ?? null;
        const procedures = enc?.procedures ?? null;

        // procedures summary join (if array)
        const procSummary = Array.isArray(procedures)
          ? procedures.map((p:any) => {
              const cvol = p.contrast_volume_ml != null ? `C:${p.contrast_volume_ml}mL` : '';
              const s = [p.procedure_type, cvol, p.complications].filter(Boolean).join(' | ');
              return s;
            }).join(' ;; ')
          : (procedures ? `${procedures.procedure_type || ''}` : '');

        // labs key picks
        const labsSummary = labs ? (
          Array.isArray(labs) ? labs.map((l:any)=>`SCr:${l.scr_baseline_mg_dl ?? ''}; eGFR:${l.egfr ?? ''}`).join(' ;; ') :
          `SCr:${labs.scr_baseline_mg_dl ?? ''}; eGFR:${labs.egfr ?? ''}`
        ) : '';

        // Flatten final row
        return {
          patient_id: pid,
          initials: pat?.initials ?? enc?.patients?.initials ?? '',
          sex: pat?.sex ?? enc?.patients?.sex ?? '',
          age_years: pat?.age_years ?? enc?.patients?.age_years ?? '',
          patient_created_at: pat?.created_at ?? enc?.patients?.created_at ?? '',

          encounter_id: enc?.id ?? '',
          admission_date: enc?.admission_date ?? '',
          discharge_date: enc?.discharge_date ?? '',
          los_days: enc?.los_days ?? '',
          encounter_created_at: enc?.created_at ?? '',

          // Baseline clinical fields (take commonly used ones)
          killip: baseline?.killip ?? '',
          hr_bpm: baseline?.hr_bpm ?? '',
          spo2_pct: baseline?.spo2_pct ?? '',
          sbp_mmhg: baseline?.sbp_mmhg ?? '',
          dbp_mmhg: baseline?.dbp_mmhg ?? '',
          map_mmhg: baseline?.map_mmhg ?? '',
          temp_f: baseline?.temp_f ?? '',
          baseline_support: baseline?.baseline_support ?? '',

          // History & risk
          diabetes: history?.diabetes ?? '',
          hba1c_pct: history?.hba1c_pct ?? '',
          hypertension: history?.hypertension ?? '',
          baseline_scr_mg_dl: history?.baseline_scr_mg_dl ?? '',

          // Labs (joined)
          labs_summary: labsSummary,

          // Procedures combined summary
          procedures_summary: procSummary,

          // Prevention
          hydration_protocol: prevention?.hydration_protocol ?? '',
          hydration_total_ml: prevention?.hydration_total_ml ?? '',

          // Outcomes
          cin_esur_flag: outcomes?.cin_esur_flag ? 'Yes' : (outcomes?.cin_esur_flag === false ? 'No' : ''),
          dialysis: outcomes?.dialysis ? 'Yes' : (outcomes?.dialysis === false ? 'No' : ''),
          death: outcomes?.death ? 'Yes' : (outcomes?.death === false ? 'No' : ''),

          // Scores
          mehran_total: scores?.mehran_total ?? '',
          acef_score: scores?.acef_score ?? '',

          // raw JSON snapshots (helpful for anything else)
          baseline_json: baseline ? JSON.stringify(baseline) : '',
          history_json: history ? JSON.stringify(history) : '',
          labs_json: labs ? JSON.stringify(labs) : '',
          procedures_json: procedures ? JSON.stringify(procedures) : '',
          prevention_json: prevention ? JSON.stringify(prevention) : '',
          outcomes_json: outcomes ? JSON.stringify(outcomes) : '',
          scores_json: scores ? JSON.stringify(scores) : ''
        };
      });

      // Build CSV
      const keys = Object.keys(rows[0] || {});
      const escape = (v: any) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        // escape quotes by doubling, wrap field in quotes if contains comma/newline/quote
        if (s.includes('"')) return `"${s.replace(/"/g, '""')}"`;
        if (s.includes(',') || s.includes('\n') || s.includes('\r')) return `"${s}"`;
        return s;
      };

      const csv = [keys.join(',')]
        .concat(rows.map(r => keys.map(k => escape(r[k])).join(',')))
        .join('\n');

      // Trigger download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cin_export_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'_')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setMsg(err?.message ?? String(err));
    } finally {
      setFetchingProfiles(false);
    }
  };

  return (
    <main className="px-6 py-6" style={{ maxWidth: 980 }}>
      <h1 className="text-2xl font-bold mb-4">Export — Full Patient Profiles</h1>

      <div className="mb-4">
        <button className="btn btn-sm mr-2" onClick={selectAll}>Select all</button>
        <button className="btn btn-sm mr-2" onClick={clearAll}>Clear</button>
        <button className="btn btn-primary btn-sm" onClick={exportSelected} disabled={fetchingProfiles}>
          {fetchingProfiles ? 'Preparing...' : 'Export CSV for selected'}
        </button>
      </div>

      {msg && <div className="alert alert-info mb-4">{msg}</div>}

      <div style={{ maxHeight: 420, overflow: 'auto', border: '1px solid #2a2a2a', borderRadius: 8, padding: 8, background: '#0f1720' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
          <thead>
            <tr>
              <th style={{ width: 40 }}></th>
              <th>Initials</th>
              <th>Age</th>
              <th>Sex</th>
              <th>Height</th>
              <th>Weight</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {patients.map(p => (
              <tr key={p.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                <td style={{ padding: 6, textAlign: 'center' }}>
                  <input type="checkbox" checked={!!selected[p.id]} onChange={() => toggle(p.id)} />
                </td>
                <td style={{ padding: 6 }}>{p.initials ?? '-'}</td>
                <td style={{ padding: 6 }}>{p.age_years ?? '-'}</td>
                <td style={{ padding: 6 }}>{p.sex ?? '-'}</td>
                <td style={{ padding: 6 }}>{p.height_cm ?? '-'}</td>
                <td style={{ padding: 6 }}>{p.weight_kg ?? '-'}</td>
                <td style={{ padding: 6 }}>{p.created_at ? new Date(p.created_at).toLocaleString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
