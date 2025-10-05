import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { saveAs } from 'file-saver';

export default function PatientDetail() {
  const router = useRouter();
  const { id } = router.query; // patient ID
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Fetch full data for patient
  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch patient core
        const { data: patient } = await supabase
          .from('patients')
          .select('*')
          .eq('id', id)
          .single();

        // Fetch linked encounter(s)
        const { data: encounters } = await supabase
          .from('encounters')
          .select('*')
          .eq('patient_id', id);

        if (!encounters?.length) {
          setData({ patient, encounters: [] });
          setLoading(false);
          return;
        }

        const encounterIds = encounters.map((e) => e.id);

        // Parallel fetch from related tables
        const [baseline, procedures, labs, prevention, outcomes, scores] =
          await Promise.all([
            supabase.from('baseline_clinical').select('*').in('encounter_id', encounterIds),
            supabase.from('procedures').select('*').in('encounter_id', encounterIds),
            supabase.from('labs').select('*').in('encounter_id', encounterIds),
            supabase.from('prevention').select('*').in('encounter_id', encounterIds),
            supabase.from('outcomes').select('*').in('encounter_id', encounterIds),
            supabase.from('scores').select('*').in('encounter_id', encounterIds)
          ]);

        setData({
          patient,
          encounters,
          baseline: baseline.data || [],
          procedures: procedures.data || [],
          labs: labs.data || [],
          prevention: prevention.data || [],
          outcomes: outcomes.data || [],
          scores: scores.data || []
        });
      } catch (err) {
        setMsg('Error loading data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const exportPatient = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    saveAs(blob, `patient_${id}.json`);
  };

  if (loading) return <p style={{ padding: 20 }}>Loading patient data…</p>;
  if (!data) return <p style={{ padding: 20 }}>No data found.</p>;

  const { patient, encounters, baseline, procedures, labs, prevention, outcomes, scores } = data;

  return (
    <main style={{ padding: 20, maxWidth: 1100, margin: '0 auto' }}>
      <h1>Patient Detail — {patient?.initials || 'No initials'}</h1>
      <p>ID: {patient?.id}</p>
      <p>Age: {patient?.age_years}</p>
      <p>Sex: {patient?.sex}</p>

      <button onClick={exportPatient} style={{ marginTop: 10, background: '#0369a1', color: 'white', padding: '6px 14px', borderRadius: 6 }}>
        Export this Patient to JSON
      </button>

      <section style={{ marginTop: 20 }}>
        <h2>Encounters</h2>
        {encounters.length === 0 ? (
          <p>No encounters.</p>
        ) : (
          encounters.map((e: any) => (
            <div key={e.id} style={{ border: '1px solid #ddd', padding: 10, marginTop: 6 }}>
              <b>Encounter ID:</b> {e.id} <br />
              <b>Admission date:</b> {e.admission_date} <br />
              <b>Discharge date:</b> {e.discharge_date || '-'}
            </div>
          ))
        )}
      </section>

      <Section title="Baseline Clinical Data" data={baseline} />
      <Section title="Procedures" data={procedures} />
      <Section title="Labs" data={labs} />
      <Section title="Prevention Measures" data={prevention} />
      <Section title="Outcomes" data={outcomes} />
      <Section title="Scores" data={scores} />

      {msg && <p style={{ color: 'red' }}>{msg}</p>}

      <button
        onClick={() => router.push('/export')}
        style={{ marginTop: 24, background: '#444', color: 'white', padding: '6px 14px', borderRadius: 6 }}
      >
        Back to Export Page
      </button>
    </main>
  );
}

// Reusable section renderer
function Section({ title, data }: { title: string; data: any[] }) {
  return (
    <section style={{ marginTop: 28 }}>
      <h3>{title}</h3>
      {(!data || data.length === 0) ? (
        <p style={{ color: '#666' }}>No records.</p>
      ) : (
        data.map((row, i) => (
          <details key={i} style={{ border: '1px solid #ccc', marginTop: 8, borderRadius: 6 }}>
            <summary style={{ cursor: 'pointer', padding: '4px 8px', background: '#f3f4f6' }}>
              Record {i + 1}
            </summary>
            <pre style={{ fontSize: 13, padding: 10, overflowX: 'auto' }}>
              {JSON.stringify(row, null, 2)}
            </pre>
          </details>
        ))
      )}
    </section>
  );
}
