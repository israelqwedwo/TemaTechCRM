import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, BriefcaseBusiness, CheckCircle2, GraduationCap, Loader2, Wrench, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function Card({ title, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800"><Icon className="h-5 w-5" /></div>
        <h2 className="font-bold text-lg">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function Journey() {
  const { user } = useAuth();
  const [journey, setJourney] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    api.journey.getMy()
      .then(({ journey: data, message }) => {
        if (!mounted) return;
        if (!data) setError(message || 'Your account is not linked to a student profile yet.');
        else setJourney(data);
      })
      .catch((err) => mounted && setError(err.message || 'Unable to load your TTI journey.'))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="min-h-[70vh] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  if (error) return (
    <div className="max-w-3xl mx-auto px-6 py-16">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900 p-6">
        <div className="flex gap-3"><AlertCircle className="h-6 w-6 shrink-0" /><div><h1 className="font-bold text-xl">My TTI Journey</h1><p className="mt-2 text-sm opacity-80">{error}</p></div></div>
      </div>
    </div>
  );

  const { student, application, academic, career, trade } = journey;
  const fullName = student.display_name || [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide opacity-60">TTI Student Journey</p>
          <h1 className="text-3xl md:text-4xl font-black mt-1">Welcome, {fullName || user?.name || 'Student'}</h1>
          <p className="mt-2 opacity-70">Your academic progress, practical work and verified career evidence in one place.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5"><p className="text-sm opacity-60">Student number</p><p className="text-xl font-bold mt-1">{student.current_student_number || student.student_number || '—'}</p></div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5"><p className="text-sm opacity-60">Programme</p><p className="text-xl font-bold mt-1">{student.program_name || 'Not enrolled yet'}</p></div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5"><p className="text-sm opacity-60">Status</p><p className="text-xl font-bold mt-1 capitalize">{student.enrollment_status || student.status || '—'}</p></div>
        </div>

        <div className="space-y-6">
          <Card title="Admissions" icon={GraduationCap}>
            {application ? <div><p className="font-semibold">{application.course}</p><p className="text-sm opacity-70 mt-1">Application status: <span className="font-semibold capitalize">{application.status}</span></p>{application.decision_note && <p className="text-sm mt-3">{application.decision_note}</p>}</div> : <p className="opacity-60">No admission application linked.</p>}
          </Card>

          <Card title="Academic Progress" icon={BookOpen}>
            {academic.courses?.length ? <div className="space-y-3">{academic.courses.map(c => <div key={c.course_enrollment_id} className="flex justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-3"><div><p className="font-semibold">{c.code} — {c.name}</p><p className="text-xs opacity-60">{c.credits ?? 0} credits</p></div><span className="text-sm capitalize opacity-70">{c.status}</span></div>)}</div> : <p className="opacity-60">No course enrollments recorded yet.</p>}
            {academic.results?.length ? <div className="mt-6"><h3 className="font-semibold mb-3">Assessment results</h3><div className="grid md:grid-cols-2 gap-3">{academic.results.map(r => <div key={r.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><p className="font-medium">{r.course_code} — {r.assessment_name}</p><p className="text-sm mt-1">Score: <strong>{r.score}</strong> / {r.max_score} · Grade: <strong>{r.grade || '—'}</strong></p></div>)}</div></div> : null}
          </Card>

          <Card title="Practical TTI Work" icon={Wrench}>
            {trade.projects?.length ? <div className="space-y-3">{trade.projects.map(p => <div key={p.assignment_id} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4"><div className="flex justify-between gap-4"><div><p className="font-semibold">{p.service_name}</p><p className="text-sm opacity-70 mt-1">{p.description}</p></div><span className="text-xs font-semibold capitalize">{p.contract_status}</span></div>{p.instructor_name && <p className="text-xs opacity-60 mt-2">Supervisor: {p.instructor_name}</p>}</div>)}</div> : <p className="opacity-60">No supervised TTI projects recorded yet.</p>}
          </Card>

          <Card title="Verified Career Evidence" icon={CheckCircle2}>
            <div className="grid md:grid-cols-2 gap-4">
              <div><h3 className="font-semibold mb-2">Skills</h3>{career.skills?.length ? career.skills.map(s => <div key={s.id} className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800"><span>{s.name}</span><span className="text-xs capitalize">{s.verification_status}</span></div>) : <p className="text-sm opacity-60">No skills recorded yet.</p>}</div>
              <div><h3 className="font-semibold mb-2">Projects</h3>{career.projects?.length ? career.projects.map(p => <div key={p.id} className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800"><span>{p.title}</span><span className="text-xs capitalize">{p.verification_status}</span></div>) : <p className="text-sm opacity-60">No portfolio projects recorded yet.</p>}</div>
            </div>
          </Card>

          <Card title="Employment Outcomes" icon={BriefcaseBusiness}>
            {career.employment?.length ? <div className="space-y-3">{career.employment.map(e => <div key={e.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4"><p className="font-semibold">{e.job_title}</p><p className="text-sm opacity-70">{e.organization_name || 'Employer not specified'}</p><p className="text-xs opacity-60 mt-1">Status: {e.status || '—'}</p></div>)}</div> : <p className="opacity-60">No employment outcome recorded yet.</p>}
          </Card>
        </div>

        <div className="mt-8"><Link to="/dashboard" className="text-sm font-semibold underline">Back to dashboard</Link></div>
      </div>
    </div>
  );
}
