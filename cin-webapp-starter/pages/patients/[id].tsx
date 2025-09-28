import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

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
      <p><b>DOB:</b> {patient.dob}</p>
      {/* Add other fields from your patients table */}
    </main>
  );
}
