// pages/api/export-multi.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import Papa from 'papaparse';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  console.error('Missing SUPABASE URL or SERVICE_ROLE key');
}

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);

type Row = Record<string, any>;

async function fetchPatientProfile(patientId: string) {
  // 1) basic patient
  const { data: patient } = await sb.from('patients').select('*').eq('id', patientId).maybeSingle();

  // 2) encounters for patient (latest first)
  const { data: encounters } = await sb.from('encounters').select('*').eq('patient_id', patientId).order('created_at', { ascending: false });

  const encProfiles = [];
  if (encounters) {
    for (const e of encounters) {
      // For each encounter fetch each related table explicitly (no embedding)
      const [{ data: baseline }, { data: history }, { data: procedures }, { data: labs }, { data: prevention }, { data: outcomes }, { data: scores }] =
        await Promise.all([
          sb.from('baseline_clinical').select('*').eq('encounter_id', e.id).limit(1),
          sb.from('history_risk').select('*').eq('encounter_id', e.id).limit(1),
          sb.from('procedures').select('*').eq('encounter_id', e.id),
          sb.from('labs').select('*').eq('encounter_id', e.id).limit(1),
          sb.from('prevention').select('*').eq('encounter_id', e.id).limit(1),
          sb.from('outcomes').select('*').eq('encounter_id', e.id).limit(1),
          sb.from('scores').select('*').eq('encounter_id', e.id).limit(1),
        ]);

      encProfiles.push({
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
  }

  return { patient, encounters: encProfiles };
}

function flattenForCsv(patientProfile: any) {
  // Returns a single flat object per patient; you can change structure to produce multiple rows per encounter
  const p = patientProfile.patient || {};
  const rows: Row[] = [];

  // Option: produce one row per encounter
  for (const enc of patientProfile.encounters) {
    const row: Row = {
      patient_id: p.id ?? '',
      initials: p.initials ?? '',
      sex: p.sex ?? '',
      age_years: p.age_years ?? '',
      height_cm: p.height_cm ?? '',
      weight_kg: p.weight_kg ?? '',
      // encounter
      encounter_id: enc.encounter?.id ?? '',
      admission_date: enc.encounter?.admission_date ?? '',
      discharge_date: enc.encounter?.discharge_date ?? '',
      los_days: enc.encounter?.los_days ?? '',
      // baseline
      ...prefixObject(enc.baseline, 'baseline'),
      // history
      ...prefixObject(enc.history, 'history'),
      // labs
      ...prefixObject(enc.labs, 'labs'),
      // prevention
      ...prefixObject(enc.prevention, 'prevention'),
      // outcomes
      ...prefixObject(enc.outcomes, 'outcomes'),
      // scores
      ...prefixObject(enc.scores, 'scores'),
      // procedures: multiple possible -> join into single text
      procedures: (enc.procedures || []).map((p: any) => `${p.procedure_type || ''} (${p.contrast_volume_ml || ''}ml)`).join(' | ')
    };
    rows.push(row);
  }

  // If patient has zero encounters, still export one patient-level row
  if (rows.length === 0) {
    rows.push({
      patient_id: p.id ?? '',
      initials: p.initials ?? '',
      sex: p.sex ?? '',
      age_years: p.age_years ?? '',
      height_cm: p.height_cm ?? '',
      weight_kg: p.weight_kg ?? ''
    });
  }

  return rows;
}

function prefixObject(obj: any, prefix: string) {
  if (!obj) return {};
  const out: Row = {};
  for (const k of Object.keys(obj)) out[`${prefix}_${k}`] = safeStringify(obj[k]);
  return out;
}
function safeStringify(v: any) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { patientIds } = req.body as { patientIds: string[] };
  if (!Array.isArray(patientIds) || patientIds.length === 0) return res.status(400).json({ error: 'patientIds required' });

  try {
    const allRows: Row[] = [];
    for (const pid of patientIds) {
      const profile = await fetchPatientProfile(pid);
      const rows = flattenForCsv(profile);
      allRows.push(...rows);
    }

    const csv = Papa.unparse(allRows, { quotes: true });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="patients_export_${Date.now()}.csv"`);
    return res.status(200).send(csv);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
