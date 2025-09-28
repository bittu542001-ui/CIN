import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';

export default function EditPatient() {
  const router = useRouter();
  const { id } = router.query;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Adjust to your table columns
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState<'M'|'F'|'Other'>('M');

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .eq('id', id)
        .single();
      if (error) { alert(error.message); return; }
      setName(data.name ?? '');
      setDob((data.dob ?? '').slice(0,10));
      setSex(data.sex ?? 'M');
      setLoading(false);
    })();
  }, [id]);

  async function save() {
    setSaving(true);
    const { error } = await supabase
      .from('patients')
      .update({ name, dob, sex })
      .eq('id', id)
      .single();
    setSaving(false);
    if (error) { alert(error.message); return; }
    alert('Saved!');
    router.push(`/patients/${id}`);
  }

  if (loading) return <p>Loading…</p>;

  return (
    <main style={{ padding: 20, maxWidth: 520 }}>
      <h1>Edit Patient</h1>

      <label> Name<br/>
        <input value={name} onChange={e=>setName(e.target.value)} />
      </label><br/><br/>

      <label> DOB<br/>
        <input type="date" value={dob} onChange={e=>setDob(e.target.value)} />
      </label><br/><br/>

      <label> Sex<br/>
        <select value={sex} onChange={e=>setSex(e.target.value as any)}>
          <option value="M">M</option>
          <option value="F">F</option>
          <option value="Other">Other</option>
        </select>
      </label><br/><br/>

      <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      <button onClick={()=>router.push(`/patients/${id}`)} style={{marginLeft:12}}>Cancel</button>
    </main>
  );
}
