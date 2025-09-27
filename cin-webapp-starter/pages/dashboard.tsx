import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import Papa from 'papaparse';

export default function Dashboard() {
  const [counts, setCounts] = useState({ patients: 0, encounters: 0 });
  const [msg, setMsg] = useState<string|null>(null);

  useEffect(() => {
    (async () => {
      const { count: pc } = await supabase.from('patients').select('*', { count: 'exact', head: true });
      const { count: ec } = await supabase.from('encounters').select('*', { count: 'exact', head: true });
      setCounts({ patients: pc||0, encounters: ec||0 });
    })();
  }, []);

  const downloadCSV = async () => {
    const { data, error } = await supabase.from('v_export_deidentified').select('*');
    if (error) { setMsg(error.message); return; }
    const csv = Papa.unparse(data||[]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'cin_export.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main>
      <h1>Dashboard</h1>
      <div style={{ display: 'flex', gap: 16 }}>
        <div>Patients: <b>{counts.patients}</b></div>
        <div>Encounters: <b>{counts.encounters}</b></div>
      </div>
      <div style={{ marginTop: 16 }}>
        <button onClick={downloadCSV}>Download CSV (Excel/SPSS/R)</button>
        {msg && <p style={{ color: 'red' }}>{msg}</p>}
      </div>
      <p style={{ marginTop: 24 }}>Analytics endpoints (ROC, logistic, etc.) will be wired after you deploy the Stats API.</p>
    </main>
  );
}
