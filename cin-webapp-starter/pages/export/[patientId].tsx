// pages/dashboard/[patientId].tsx
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "../../lib/supabase";

type AnyObj = Record<string, any>;

// small UI helpers
const Card: React.FC<{ title: string; children?: any }> = ({ title, children }) => (
  <section style={{ border: "1px solid #e6e6e6", borderRadius: 8, padding: 12, marginBottom: 12 }}>
    <h3 style={{ margin: "0 0 8px 0" }}>{title}</h3>
    <div>{children}</div>
  </section>
);

const pretty = (v: any) => (v === null || v === undefined || v === "" ? "—" : String(v));
const prettyDate = (d?: string | null) => (d ? new Date(d).toLocaleString() : "—");

// CSV helpers (single-patient)
function flattenForCsv(patient: AnyObj, encounters: AnyObj[], related: Record<string, AnyObj[]>) {
  const out: AnyObj = {};
  // patient fields with prefix
  for (const k of Object.keys(patient || {})) out[`patient_${k}`] = patient[k];
  // include top most recent encounter if present
  const latest = encounters?.[0] ?? null;
  if (latest) for (const k of Object.keys(latest)) out[`encounter_${k}`] = latest[k];
  // include related arrays JSON-encoded
  const keys = ["baseline_clinical", "history_risk", "procedures", "labs", "prevention_measures", "outcomes", "scores"];
  for (const k of keys) out[`related_${k}`] = JSON.stringify(related[k] ?? []);
  return out;
}
function buildCsv(rows: AnyObj[]) {
  if (!rows.length) return "";
  const keysSet = new Set<string>();
  rows.forEach(r => Object.keys(r).forEach(k => keysSet.add(k)));
  const keys = Array.from(keysSet).sort();
  const esc = (v: any) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    if (s.includes('"') || s.includes(",") || s.includes("\n") || s.includes("\r")) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return [keys.join(","), ...rows.map(r => keys.map(k => esc(r[k])).join(","))].join("\n");
}

// MAIN
export default function DashboardPatient() {
  const router = useRouter();
  const pid = Array.isArray(router.query.patientId) ? router.query.patientId[0] : router.query.patientId as string | undefined;

  const [patient, setPatient] = useState<AnyObj | null>(null);
  const [encounters, setEncounters] = useState<AnyObj[]>([]);
  const [related, setRelated] = useState<Record<string, AnyObj[]>>({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!pid) return;
    loadPatientFull(pid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pid]);

  async function loadPatientFull(patientId: string) {
    setLoading(true);
    setMsg(null);
    try {
      // 1) patient
      const { data: pat, error: perr } = await supabase.from("patients").select("*").eq("id", patientId).maybeSingle();
      if (perr) throw perr;
      setPatient(pat ?? null);

      // 2) encounters (latest first)
      const { data: encs, error: eerr } = await supabase
        .from("encounters")
        .select("*")
        .eq("patient_id", patientId)
        .order("admission_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (eerr) throw eerr;
      const E = encs ?? [];
      setEncounters(E);

      const encIds = E.map(e => e.id).filter(Boolean);
      // 3) fetch related tables for those encounters (single multi-table batch)
      const fetchIf = async (table: string) => {
        if (!encIds.length) return [];
        const { data, error } = await supabase.from(table).select("*").in("encounter_id", encIds);
        if (error) { console.error(`fetch ${table} err`, error); return []; }
        return data ?? [];
      };

      const [
        baselineRows,
        historyRows,
        procedureRows,
        labsRows,
        preventionRows,
        outcomesRows,
        scoresRows
      ] = await Promise.all([
        fetchIf("baseline_clinical"),
        fetchIf("history_risk"),
        fetchIf("procedures"),
        fetchIf("labs"),
        fetchIf("prevention_measures"),
        fetchIf("outcomes"),
        fetchIf("scores")
      ]);

      setRelated({
        baseline_clinical: baselineRows,
        history_risk: historyRows,
        procedures: procedureRows,
        labs: labsRows,
        prevention_measures: preventionRows,
        outcomes: outcomesRows,
        scores: scoresRows
      });
    } catch (err: any) {
      console.error("loadPatientFull error", err);
      setMsg(String(err?.message || err));
      setPatient(null);
      setEncounters([]);
      setRelated({});
    } finally {
      setLoading(false);
    }
  }

  // convenience: grouped by encounter id
  const grouped = useMemo(() => {
    const g: Record<string, { baseline: AnyObj[]; history: AnyObj[]; procedures: AnyObj[]; labs: AnyObj[]; prevention: AnyObj[]; outcomes: AnyObj[]; scores: AnyObj[] }> = {};
    const ensure = (eid: string) => {
      if (!g[eid]) g[eid] = { baseline: [], history: [], procedures: [], labs: [], prevention: [], outcomes: [], scores: [] };
      return g[eid];
    };
    (related.baseline_clinical || []).forEach(r => ensure(String(r.encounter_id)).baseline.push(r));
    (related.history_risk || []).forEach(r => ensure(String(r.encounter_id)).history.push(r));
    (related.procedures || []).forEach(r => ensure(String(r.encounter_id)).procedures.push(r));
    (related.labs || []).forEach(r => ensure(String(r.encounter_id)).labs.push(r));
    (related.prevention_measures || []).forEach(r => ensure(String(r.encounter_id)).prevention.push(r));
    (related.outcomes || []).forEach(r => ensure(String(r.encounter_id)).outcomes.push(r));
    (related.scores || []).forEach(r => ensure(String(r.encounter_id)).scores.push(r));
    return g;
  }, [related]);

  async function exportPatientCsv() {
    if (!patient) { alert("No patient loaded"); return; }
    setMsg("Preparing CSV...");
    try {
      const flat = flattenForCsv(patient, encounters, related);
      const csv = buildCsv([flat]);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const now = new Date().toISOString().replace(/[:.]/g, "-");
      a.download = `patient_${patient.id}_${now}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg("CSV downloaded");
    } catch (err: any) {
      console.error(err);
      setMsg("Export failed: " + String(err?.message || err));
    } finally {
      setTimeout(() => setMsg(null), 2500);
    }
  }

  return (
    <div style={{ padding: 16, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>Patient Dashboard</h1>
          <div style={{ fontSize: 13, color: "#666" }}>{patient ? `${patient.initials ?? "Unknown"} · ${patient.patient_identifier ?? ""}` : "Open a patient by visiting /dashboard/[patientId]"}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => router.push("/dashboard")} style={{ padding: "8px 12px" }}>Back to dashboard</button>
          <button onClick={exportPatientCsv} style={{ padding: "8px 12px", background: "#0a84ff", color: "white", border: "none", borderRadius: 6 }}>
            Export CSV (this patient)
          </button>
        </div>
      </div>

      {loading && <div>Loading patient data…</div>}
      {msg && <div style={{ color: "#b33", marginBottom: 8 }}>{msg}</div>}

      {!loading && patient && (
        <>
          <Card title="Patient — Demographics & Identifiers">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div><b>Initials</b><div>{pretty(patient.initials)}</div></div>
              <div><b>Identifier</b><div>{pretty(patient.patient_identifier)}</div></div>
              <div><b>Age</b><div>{pretty(patient.age_years)}</div></div>
              <div><b>Sex</b><div>{pretty(patient.sex)}</div></div>
              <div><b>Height (cm)</b><div>{pretty(patient.height_cm)}</div></div>
              <div><b>Weight (kg)</b><div>{pretty(patient.weight_kg)}</div></div>
              <div style={{ gridColumn: "1 / span 3" }}><b>Created at</b><div>{prettyDate(patient.created_at)}</div></div>
            </div>
          </Card>

          <Card title={`Encounters (${encounters.length})`}>
            {encounters.length === 0 && <div style={{ color: "#666" }}>No encounters recorded</div>}
            {encounters.map((enc: AnyObj) => {
              const eid = String(enc.id);
              const group = grouped[eid] || { baseline: [], history: [], procedures: [], labs: [], prevention: [], outcomes: [], scores: [] };
              return (
                <div key={eid} style={{ marginBottom: 12, padding: 10, borderRadius: 6, background: "#fafafa" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div>
                      <b>Encounter</b> {enc.id} · {enc.admission_date ? new Date(enc.admission_date).toLocaleDateString() : "—"}
                      <div style={{ fontSize: 12, color: "#666" }}>LOS: {pretty(enc.length_of_stay_days)} · Created: {prettyDate(enc.created_at)}</div>
                    </div>
                    <div>
                      <button onClick={() => router.push(`/encounters/${enc.id}`)}>Open encounter</button>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                    <div>
                      <b>Baseline clinical</b>
                      {group.baseline.length === 0 && <div style={{ color: "#666" }}>—</div>}
                      {group.baseline.map((b: AnyObj, i: number) => (
                        <div key={i} style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "white" }}>
                          HR: {pretty(b.hr_bpm)} · SBP: {pretty(b.sbp_mmhg)} · DBP: {pretty(b.dbp_mmhg)} · MAP: {pretty(b.map_mmhg)}
                          <div style={{ fontSize: 12, color: "#666" }}>Support: {pretty(b.baseline_support)} · Vasopressors: {b.vasopressors ? "Yes" : "No"}</div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <b>History & Risk</b>
                      {group.history.length === 0 && <div style={{ color: "#666" }}>—</div>}
                      {group.history.map((h: AnyObj, i: number) => (
                        <div key={i} style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "white" }}>
                          Diabetes: {pretty(h.diabetes)} · CKD: {pretty(h.ckd)} · LVEF: {pretty(h.lvef_pct)}
                          <div style={{ fontSize: 12, color: "#666" }}>HbA1c: {pretty(h.hba1c_pct)} · Albumin: {pretty(h.albumin_g_dl)}</div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <b>Procedures</b>
                      {group.procedures.length === 0 && <div style={{ color: "#666" }}>—</div>}
                      {group.procedures.map((pr: AnyObj, i: number) => (
                        <div key={i} style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "white" }}>
                          {pretty(pr.procedure_type)} · Access: {pretty(pr.access_site)} · Contrast: {pretty(pr.contrast_volume_ml)} mL
                          <div style={{ fontSize: 12, color: "#666" }}>Stents: {pretty(pr.num_stents)} · Complications: {pretty(pr.complications)}</div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <b>Labs</b>
                      {group.labs.length === 0 && <div style={{ color: "#666" }}>—</div>}
                      {group.labs.map((l: AnyObj, i: number) => (
                        <div key={i} style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "white" }}>
                          SCr base: {pretty(l.scr_baseline_mg_dl)} · SCr24: {pretty(l.scr_24h_mg_dl)} · SCr48: {pretty(l.scr_48h_mg_dl)}
                          <div style={{ fontSize: 12, color: "#666" }}>Na: {pretty(l.na_mmol_l)} · K: {pretty(l.k_mmol_l)}</div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <b>Prevention</b>
                      {group.prevention.length === 0 && <div style={{ color: "#666" }}>—</div>}
                      {group.prevention.map((pm: AnyObj, i: number) => (
                        <div key={i} style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "white" }}>
                          Hydration: {pretty(pm.hydration_protocol)} · Timing: {pretty(pm.hydration_timing)} · Total mL: {pretty(pm.hydration_total_ml)}
                          <div style={{ fontSize: 12, color: "#666" }}>NAC: {pretty(pm.nac_used)} · Statin high-dose: {pretty(pm.statin_pre_high_dose)}</div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <b>Outcomes</b>
                      {group.outcomes.length === 0 && <div style={{ color: "#666" }}>—</div>}
                      {group.outcomes.map((o: AnyObj, i: number) => (
                        <div key={i} style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "white" }}>
                          CIN(ESUR): {o.cin_esur_flag ? "Yes" : "No"} · Dialysis: {o.dialysis ? "Yes" : "No"} · Death: {o.death ? "Yes" : "No"}
                          <div style={{ fontSize: 12, color: "#666" }}>Peak SCr: {pretty(o.scr_peak_mg_dl)} on {pretty(o.scr_peak_date)}</div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <b>Scores</b>
                      {group.scores.length === 0 && <div style={{ color: "#666" }}>—</div>}
                      {group.scores.map((s: AnyObj, i: number) => (
                        <div key={i} style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "white" }}>
                          Mehran: {pretty(s.mehran_total)} ({pretty(s.mehran_risk_band)}) · ACEF: {pretty(s.acef_score)}
                          <div style={{ fontSize: 12, color: "#666" }}>Mehran CIN%: {pretty(s.mehran_risk_cin_pct)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>

          <Card title="Formulas / Quick Calculations (on-demand)">
            <div style={{ color: "#666", fontSize: 13 }}>
              This dashboard displays stored scores. For live calculations (BMI, eGFR, ACEF, CIN rules) use the Formulas page or Scores tool.
            </div>
          </Card>

          <Card title="Raw JSON (all related rows)">
            <pre style={{ maxHeight: 300, overflow: "auto", background: "#fafafa", padding: 8, borderRadius: 6 }}>
              {JSON.stringify({ patient, encounters, related }, null, 2)}
            </pre>
          </Card>
        </>
      )}

      {!loading && !patient && <div style={{ color: "#666" }}>No patient loaded. Open `/dashboard/[patientId]` with a valid id.</div>}
    </div>
  );
}
