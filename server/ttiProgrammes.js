import db from './db.js';

/**
 * Programmes Tema Technical Institute is publicly listed as offering.
 * Source: Ghana Skills archive, "Brief history" page (ghanaskills.org). It names 14 intermediate/advanced
 * courses; short courses for workers are also mentioned. This list is a starting point:
 * the registrar must confirm names, levels, durations and credentials before the public relies on them.
 * Duration is stored as 3 years only because the column is required; edit it per programme in the portal.
 */
const PROGRAMMES = [
  ['Advanced / Technician', [
    'Textile Technician II', 'General Photography', 'General Tailoring', 'Diploma in Business Studies',
  ]],
  ['Intermediate', [
    'Auto Mechanic Engineering', 'Building Construction Technology', 'Business Studies', 'Carpentry and Joinery',
    'Catering', 'Electrical Installation Work', 'Fashion and Design', 'General Textiles', 'Industrial Mechanics',
    'Mechanical Engineering Craft Practice', 'Photography', 'Plumbing Craft', 'Printing Craft', 'Welding and Fabrication',
  ]],
];

export function ensureTtiProgrammes() {
  const find = db.prepare('SELECT id FROM academic_programs WHERE lower(name) = lower(?) OR code = ?');
  const ins = db.prepare("INSERT INTO academic_programs (code, name, category, duration_years, credential, status) VALUES (?, ?, ?, 3, 'To be confirmed by TTI', 'active')");
  let n = 0;
  for (const [level, names] of PROGRAMMES) {
    for (const name of names) {
      const code = 'TTI-' + name.replace(/[^A-Za-z]+/g, ' ').trim().split(' ').map((w) => w[0]).join('').toUpperCase() + String(n + 1).padStart(2, '0');
      if (find.get(name, code)) continue;
      ins.run(code, name, level);
      n += 1;
    }
  }
  return n;
}
