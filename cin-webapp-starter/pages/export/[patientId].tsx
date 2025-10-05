import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';
import Papa from 'papaparse';

export default function PatientExportView() {
  const router = useRouter();
  const { patientId } = router.query;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!patientId) return;
    load();
  }, [patientId]);

  const load = async () => {
    setLoading(true);
    setMsg(null);

    // Fetch all related data using left joins to avoid errors if missing
    const { data, error } = await supabase
      .from('patients')
      .select(`
        id, initials, sex, age_years, height_cm, weight_kg, created_at,
        encounters (
          id, admission_date,
          baseline_clinical(*),
          history_risk(*),
          labs(*),
          procedures(*),
          prevention(*),
          outcomes(*),
          scores(*)
        )
      `)
      .eq('id', patientId)
      .single();

    if (error) setMsg(error.message);
    else setData(data);
    setLoading(false);
  };

  const exportCsv = () => {
    if (!data) return;
    const flat = flattenPatientData(data);
    const csv = Papa.unparse(flat);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patient_${data.initials || data.id}.csv`;
    a.click();
  };

  const flattenPatientData = (p: any) => {
    const base = {
      id: p.id,
      initials: p.initials,
      sex: p.sex,
      age_years: p.age_years,
      height_cm: p.height_cm,
      weight_kg: p.weight_kg,
      created_at: p.created_at,
    };
    const enc = p.encounters?.[0];
    if (!enc) return [base];
    return [{
      ...base,
      admission_date: enc.admission_date,
      // merge each table section if exists
      ...enc.baseline_clinical?.[0],
      ...enc.history_risk?.[0],
      ...enc.labs?.[0],
      ...enc.procedures?.[0],
      ...enc.prevention?.[0],
      ...enc.outcomes?.[0],
      ...enc.scores?.[0],
    }];
  };

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>;
  if (msg) return <p style={{ color: 'red', padding: 20 }}>{msg}</p>;
  if (!data) return <p style={{ padding: 20 }}>No data found.</p>;

  const encounter = data.encounters?.[0];

  return (
    <main style={{ padding: 20, maxWidth: 900, margin: 'auto' }}>
      <h1 style={{ marginBottom: 10 }}>
        Full Patient Profile — {data.initials || 'Unnamed'}
      </h1>

      <button onClick={exportCsv} style={{
        background: '#3b82f6',
        color: 'white',
        padding: '8px 16px',
        borderRadius: 6,
        marginBottom: 20
      }}>
        Export CSV
      </button>

      {/* ==== PATIENT DETAILS ==== */}
      <section style={boxStyle}>
        <h2>Patient Info</h2>
        <p><b>Initials:</b> {data.initials}</p>
        <p><b>Sex:</b> {data.sex}</p>
        <p><b>Age:</b> {data.age_years}</p>
        <p><b>Height:</b> {data.height_cm} cm</p>
        <p><b>Weight:</b> {data.weight_kg} kg</p>
      </section>

      {/* ==== ENCOUNTER ==== */}
      <section style={boxStyle}>
        <h2>Encounter</h2>
        <p><b>Admission Date:</b> {encounter?.admission_date || '—'}</p>
      </section>

      {/* ==== BASELINE ==== */}
      <section style={boxStyle}>
        <h2>Baseline Clinical</h2>
        {encounter?.baseline_clinical?.[0]
          ? <pre style={{ background: '#f8f8f8', padding: '8px', overflowX: 'auto' }}>
  {JSON.stringify(encounter?.baseline_clinical, null, 2)}
</pre>
          : <p>—</p>}
      </section>

      {/* ==== HISTORY ==== */}
      <section style={boxStyle}>
        <h2>History & Risk</h2>
        {encounter?.history_risk?.[0]
          ? <pre style={pre}>{JSON.stringify(encounter.history_risk[0], null, 2)}</pre>
          : <p>—</p>}
      </section>

      {/* ==== LABS ==== */}
      <section style={boxStyle}>
        <h2>Laboratory Data</h2>
        {encounter?.labs?.[0]
          ? <pre style={pre}>{JSON.stringify(encounter.labs[0], null, 2)}</pre>
          : <p>—</p>}
      </section>

      {/* ==== PROCEDURES ==== */}
      <section style={boxStyle}>
        <h2>Procedures</h2>
        {encounter?.procedures?.[0]
          ? <pre style={pre}>{JSON.stringify(encounter.procedures[0], null, 2)}</pre>
          : <p>—</p>}
      </section>

      {/* ==== PREVENTION ==== */}
      <section style={boxStyle}>
        <h2>Prevention</h2>
        {encounter?.prevention?.[0]
          ? <pre style={pre}>{JSON.stringify(encounter.prevention[0], null, 2)}</pre>
          : <p>—</p>}
      </section>

      {/* ==== OUTCOMES ==== */}
      <section style={boxStyle}>
        <h2>Outcomes</h2>
        {encounter?.outcomes?.[0]
          ? <pre style={pre}>{JSON.stringify(encounter.outcomes[0], null, 2)}</pre>
          : <p>—</p>}
      </section>

      {/* ==== SCORES ==== */}
      <section style={boxStyle}>
        <h2>Scores</h2>
        {encounter?.scores?.[0]
          ? <pre style={pre}>{JSON.stringify(encounter.scores[0], null, 2)}</pre>
          : <p>—</p>}
      </section>
    </main>
  );
}

const boxStyle = {
  background: '#1e293b',
  color: 'white',
  padding: '16px',
  borderRadius: '8px',
  marginBottom: '12px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.2)'
};

const pre = {
  background: '#0f172a',
  padding: '10px',
  borderRadius: '6px',
  overflowX: 'auto',
};
