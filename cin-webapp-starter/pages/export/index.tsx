// pages/export/index.tsx
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase'; // your existing client
import Router from 'next/router';

export default function ExportPage() {
  const [patients, setPatients] = useState<any[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('patients').select('id, initials, age_years, sex, height_cm, weight_kg, created_at').order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setMsg(error.message);
        else setPatients(data || []);
      });
  }, []);

  const toggle = (id: string) => setSelected(s => ({ ...s, [id]: !s[id] }));
  const selectAll = () => setSelected(Object.fromEntries(patients.map(p => [p.id, true])));
  const clearAll = () => setSelected({});

  const exportCsv = async () => {
    const ids = Object.keys(selected).filter(k => selected[k]);
    if (ids.length === 0) { setMsg('Select at least one patient'); return; }
    setLoading(true); setMsg(null);

    try {
      const resp = await fetch('/api/export-multi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientIds: ids })
      });
      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err?.error || 'Export failed');
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `patients_export_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMsg('Downloaded');
    } catch (e: any) {
      setMsg(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ padding: 20, maxWidth: 900 }}>
      <h1>Export — Full Patient Profiles</h1>
      <div style={{ display:'flex', gap:8, marginBottom:12 }}>
        <button onClick={selectAll}>Select all</button>
        <button onClick={clearAll}>Clear</button>
        <button onClick={exportCsv} disabled={loading}>{loading ? 'Exporting…' : 'Export CSV for selected'}</button>
      </div>

      {msg && <div style={{ background:'#0cf', padding:12, borderRadius:12, marginBottom:12 }}>{msg}</div>}

      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead>
          <tr style={{ textAlign:'left', borderBottom:'1px solid #333' }}>
            <th></th>
            <th>Initials</th><th>Age</th><th>Sex</th><th>Height</th><th>Weight</th><th>Created</th>
          </tr>
        </thead>
        <tbody>
          {patients.map(p => (
            <tr key={p.id} style={{ borderBottom:'1px solid rgba(255,255,255,0.03)' }}>
              <td style={{ padding:'8px' }}>
                <input type="checkbox" checked={!!selected[p.id]} onChange={() => toggle(p.id)} />
              </td>
              <td>{p.initials || '-'}</td>
              <td>{p.age_years ?? '-'}</td>
              <td>{p.sex ?? '-'}</td>
              <td>{p.height_cm ?? '-'}</td>
              <td>{p.weight_kg ?? '-'}</td>
              <td>{p.created_at ? new Date(p.created_at).toLocaleString() : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
