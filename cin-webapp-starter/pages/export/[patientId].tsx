// pages/export/[patientId].tsx
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase'; // your client
// if you use a default export from lib/supabase, this should work

type Patient = {
  id: string;
  initials?: string | null;
  sex?: string | null;
  age_years?: number | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  created_at?: string | null;
};

type EncounterProfile = {
  encounter: any;
  baseline: any | null;
  history: any | null;
  procedures: any[];
  labs: any | null;
  prevention: any | null;
  outcomes: any | null;
  scores: any | null;
};

export default function PatientExportView() {
  const router = useRouter();
  const { patientId } = router.query;

  const [patient, setPatient] = useState<Patient | null>(null);
  const [encounters, setEncounters] = useState<EncounterProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // editable patient fields
  const [initials, setInitials] = useState('');
  const [sex, setSex] = useState<string>('M');
  const [ageYears, setAgeYears] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');

  useEffect(() => {
    if (!patientId) return;
    load();
  }, [patientId]);

  async function load() {
    setLoading(true);
    setMsg(null);

    try {
      // load patient
      const { data: p, error: e1 } = await supabase
        .from('patients')
        .select('*')
        .eq('id', patientId)
        .maybeSingle();
      if (e1) throw e1;
      setPatient(p ?? null);

      // fill edit form defaults
      setInitials(p?.initials ?? '');
      setSex(p?.sex ?? 'M');
      setAgeYears(p?.age_years != null ? String(p.age_years) : '');
      setHeightCm(p?.height_cm != null ? String(p.height_cm) : '');
      setWeightKg(p?.weight_kg != null ? String(p.weight_kg) : '');

      // load encounters for patient
      const { data: encs, error: e2 } = await supabase
        .from('encounters')
        .select('*')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false });

      if (e2) throw e2;

      const profiles: EncounterProfile[] = [];

      for (const e of encs ?? []) {
        // fetch related tables explicitly (defensive: use actual table names in your DB)
        // change 'prevention' to 'prevention_measures' etc if your table is named differently.
        const [
          { data: baseline, error: eb },
          { data: history, error: eh },
          { data: procedures, error: ep },
          { data: labs, error: el },
          { data: prevention, error: ev },
          { data: outcomes, error: eo },
          { data: scores, error: es },
        ] = await Promise.all([
          supabase.from('baseline_clinical').select('*').eq('encounter_id', e.id).limit(1),
          supabase.from('history_risk').select('*').eq('encounter_id', e.id).limit(1),
          supabase.from('procedures').select('*').eq('encounter_id', e.id),
          supabase.from('labs').select('*').eq('encounter_id', e.id).limit(1),
          supabase.from('prevention').select('*').eq('encounter_id', e.id).limit(1),
          supabase.from('outcomes').select('*').eq('encounter_id', e.id).limit(1),
          supabase.from('scores').select('*').eq('encounter_id', e.id).limit(1),
        ]);

        // ignore per-table errors (still collect what we can)
        profiles.push({
          encounter: e,
          baseline: (baseline && baseline[0]) || null,
          history: (history && history[0]) || null,
          procedures: procedures || [],
          labs: (labs && labs[0]) || null,
          prevention: (prevention && prevention[0]) || null,
          outcomes: (outcomes && outcomes[0]) || null,
          scores: (scores && scores[0]) || null,
        });
      }

      setEncounters(profiles);
    } catch (err: any) {
      console.error(err);
      setMsg(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  async function savePatient() {
    if (!patientId) return;
    setLoading(true);
    setMsg(null);
    try {
      const { error } = await supabase.from('patients').update({
        initials: initials || null,
        sex: sex || null,
        age_years: ageYears ? Number(ageYears) : null,
        height_cm: heightCm ? Number(heightCm) : null,
        weight_kg: weightKg ? Number(weightKg) : null,
      }).eq('id', patientId);
      if (error) throw error;
      setMsg('Saved patient');
      await load(); // refresh
    } catch (err: any) {
      setMsg(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  // call server API to download CSV for this patient
  async function exportCsv() {
    if (!patientId) { setMsg('Missing patient id'); return; }
    setLoading(true); setMsg(null);
    try {
      const r = await fetch('/api/export-multi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientIds: [String(patientId)] })
      });
      if (!r.ok) {
        const j = await r.json();
        throw new Error(j?.error || 'Export failed');
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `patient_${patientId}_export_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMsg('Export downloaded');
    } catch (err: any) {
      setMsg(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  // small typed style objects to avoid TS errors
  const container: React.CSSProperties = { padding: 16, maxWidth: 980 };
  const box: React.CSSProperties = { background: '#0f1724', padding: 12, borderRadius: 8, marginBottom: 12 };
  const pre: React.CSSProperties = { background: '#071029', padding: 10, borderRadius: 6, overflowX: 'auto' };

  return (
    <main style={container}>
      <h1>Patient — Full profile</h1>
      {loading && <p>Loading…</p>}
      {msg && <div style={{ background: '#0cf', padding: 8, borderRadius: 6, marginBottom: 12 }}>{msg}</div>}

      {!patient && !loading && <p>No patient found</p>}

      {patient && (
        <>
          <section style={box}>
            <h2>Patient</h2>
            <div style={{ display: 'grid', gap: 8, maxWidth: 520 }}>
              <label>
                Initials<br />
                <input value={initials} onChange={e => setInitials(e.target.value)} />
              </label>

              <label>
                Sex<br />
                <select value={sex} onChange={e => setSex(e.target.value)}>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label>
                Age (years)<br />
                <input type="number" min={0} value={ageYears} onChange={e => setAgeYears(e.target.value)} />
              </label>

              <label>
                Height (cm)<br />
                <input type="number" value={heightCm} onChange={e => setHeightCm(e.target.value)} />
              </label>

              <label>
                Weight (kg)<br />
                <input type="number" value={weightKg} onChange={e => setWeightKg(e.target.value)} />
              </label>

              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={savePatient} disabled={loading}>Save</button>
                <button onClick={() => router.push('/patients')}>Back to patients</button>
                <button onClick={exportCsv} disabled={loading}>Export CSV for this patient</button>
              </div>
            </div>
          </section>

          <section style={box}>
            <h2>Encounters ({encounters.length})</h2>
            {encounters.length === 0 && <p>No encounters for this patient</p>}
            {encounters.map(ep => (
              <article key={ep.encounter.id} style={{ marginBottom: 16 }}>
                <h3>Encounter — {ep.encounter.id} <small style={{ color: '#888' }}>{ep.encounter.admission_date ?? ''}</small></h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <h4>Encounter data</h4>
                    <pre style={pre}>{JSON.stringify(ep.encounter, null, 2)}</pre>
                    <div style={{ marginTop: 6 }}>
                      {/* Link to your encounter edit page (change path if different) */}
                      <button onClick={() => router.push(`/encounters/${ep.encounter.id}/edit`)}>Edit encounter</button>
                    </div>
                  </div>

                  <div>
                    <h4>Baseline Clinical</h4>
                    {ep.baseline ? <pre style={pre}>{JSON.stringify(ep.baseline, null, 2)}</pre> : <p>—</p>}

                    <h4>History &amp; Risk</h4>
                    {ep.history ? <pre style={pre}>{JSON.stringify(ep.history, null, 2)}</pre> : <p>—</p>}

                    <h4>Procedures</h4>
                    {ep.procedures && ep.procedures.length > 0 ? (
                      <div>
                        {ep.procedures.map((p: any, i: number) => (
                          <div key={i} style={{ marginBottom: 8 }}>
                            <strong>{p.procedure_type}</strong> — {p.indication} — {p.contrast_volume_ml || '-'} mL
                          </div>
                        ))}
                      </div>
                    ) : <p>—</p>}

                    <h4>Labs</h4>
                    {ep.labs ? <pre style={pre}>{JSON.stringify(ep.labs, null, 2)}</pre> : <p>—</p>}

                    <h4>Prevention</h4>
                    {ep.prevention ? <pre style={pre}>{JSON.stringify(ep.prevention, null, 2)}</pre> : <p>—</p>}

                    <h4>Outcomes</h4>
                    {ep.outcomes ? <pre style={pre}>{JSON.stringify(ep.outcomes, null, 2)}</pre> : <p>—</p>}

                    <h4>Scores</h4>
                    {ep.scores ? <pre style={pre}>{JSON.stringify(ep.scores, null, 2)}</pre> : <p>—</p>}

                    <div style={{ marginTop: 8 }}>
                      <button onClick={() => router.push(`/procedures/${ep.encounter.id}/edit`).catch(()=>{})}>Edit procedure</button>
                      <button onClick={() => router.push(`/labs/${ep.encounter.id}/edit`).catch(()=>{})}>Edit labs</button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
