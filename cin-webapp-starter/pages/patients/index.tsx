import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

export default function PatientsList() {
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPatients = async () => {
      const { data, error } = await supabase.from('patients').select('*').order('created_at', { ascending: false });
      if (error) {
        alert(error.message);
      } else {
        setPatients(data || []);
      }
      setLoading(false);
    };
    loadPatients();
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <main style={{ padding: 20 }}>
      <h1>All Patients</h1>
      <table border={1} cellPadding={5}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Age</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {patients.map(p => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{p.name}</td>
              <td>{p.age_years ?? ''}</td>
              <td>
                <Link href={`/patients/${p.id}`}>View</Link>{" | "}
                <Link href={`/patients/${p.id}/edit`}>Edit</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
