import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import Link from 'next/link';

export default function PatientDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [patient, setPatient] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    const loadPatient = async () => {
      const { data, error } = await supabase.from('patients').select('*').eq('id', id).single();
      if (error) {
        alert(error.message);
      } else {
        setPatient(data);
      }
    };
    loadPatient();
  }, [id]);

  if (!patient) return <p>Loading…</p>;

  return (
    <main style={{ padding: 20 }}>
      <h1>Patient Detail</h1>
      <p><b>ID:</b> {patient.id}</p>
      <p><b>Name:</b> {patient.name}</p>
      <p><b>Age:</b> {patient.age_years}</p>
          <div style={{ marginTop: 20 }}>
      <h3>Sections</h3>
      <ul>
        <li><Link href={`/patients/${patient.id}/baseline`}>Baseline Clinical</Link></li>
        <li><Link href={`/patients/${patient.id}/history`}>History & Risk</Link></li>
        <li><Link href={`/patients/${patient.id}/procedure`}>Procedure</Link></li>
        <li><Link href={`/patients/${patient.id}/labs`}>Labs</Link></li>
        <li><Link href={`/patients/${patient.id}/outcomes`}>Outcomes</Link></li>
        <li><Link href={`/patients/${patient.id}/prevention`}>Prevention</Link></li>
        <li><Link href={`/patients/${patient.id}/scores`}>Scores</Link></li>
        <li><Link href={`/patients/${patient.id}/formulas`}>Auto Formulas</Link></li>
      </ul>
    </div>
      {/* Add other fields from your patients table */}
    </main>
  );
}
