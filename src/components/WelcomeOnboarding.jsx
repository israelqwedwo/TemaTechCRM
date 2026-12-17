import { useState, useEffect, Fragment } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles, ArrowRight, ArrowLeft, X, Check, Compass, GraduationCap,
  Briefcase, Users, BookOpen, FileText, Camera, User, Home, ShieldCheck,
  LayoutGrid, Rocket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../services/api';
import useSiteSettings from '../hooks/useSiteSettings';

// Map every role to a guidance "family" so the onboarding speaks the user's language.
const FAMILY = {
  super_admin: 'ops', Principal: 'ops', Registrar: 'ops', Staff: 'ops',
  editor: 'content', author: 'content', moderator: 'content',
  Instructor: 'teach', Teacher: 'teach',
  Student: 'learn',
  Graduate: 'career', PastStudent: 'career',
  Parent: 'guardian',
  Employer: 'hire',
  Customer: 'account', subscriber: 'account',
};

const COPY = {
  ops: {
    tagline: 'Run the whole institution from one place.',
    highlights: [
      { icon: GraduationCap, title: 'Academic operations', desc: 'Admissions, registrations, payments and results in one console.' },
      { icon: Users, title: 'People & roles', desc: 'Approve accounts and assign roles in the People workspace.' },
      { icon: LayoutGrid, title: 'Live insights', desc: 'Track students, revenue and activity at a glance.' },
    ],
    actions: [
      { label: 'Open Academic Center', to: '/dashboard?tab=classes', icon: GraduationCap },
      { label: 'Review portfolios', to: '/portfolios', icon: Camera },
      { label: 'Edit your profile', to: '/profile', icon: User },
      { label: 'Visit public site', to: '/', icon: Home },
    ],
  },
  learn: {
    tagline: 'Everything about your learning, in one dashboard.',
    highlights: [
      { icon: Compass, title: 'Your learning', desc: 'Follow enrolments, classes, lessons and assignments.' },
      { icon: ShieldCheck, title: 'Track progress', desc: 'View results, attendance and your learner journey.' },
      { icon: Camera, title: 'Show your work', desc: 'Build a portfolio and book campus services.' },
    ],
    actions: [
      { label: 'Go to my studies', to: '/dashboard?tab=classes', icon: GraduationCap },
      { label: 'My journey', to: '/journey', icon: Compass },
      { label: 'My portfolio', to: '/portfolios', icon: Camera },
      { label: 'My profile', to: '/profile', icon: User },
    ],
  },
  teach: {
    tagline: 'Run your classes and record outcomes with ease.',
    highlights: [
      { icon: LayoutGrid, title: 'Run your classes', desc: 'Roll call, lessons and assignments for your courses.' },
      { icon: Check, title: 'Record outcomes', desc: 'Log results and evidence for your students.' },
      { icon: BookOpen, title: 'Stay organised', desc: 'Your teaching load and calendar in one place.' },
    ],
    actions: [
      { label: 'Academic Center', to: '/dashboard?tab=classes', icon: GraduationCap },
      { label: 'My profile', to: '/profile', icon: User },
      { label: 'Visit public site', to: '/', icon: Home },
    ],
  },
  career: {
    tagline: 'Turn your craft into a career.',
    highlights: [
      { icon: ShieldCheck, title: 'Get verified', desc: 'Verify your certificate and showcase real projects.' },
      { icon: Briefcase, title: 'Get hired', desc: 'Apply to jobs and keep your portfolio current.' },
      { icon: Users, title: 'Stay connected', desc: 'Track referrals and new opportunities.' },
    ],
    actions: [
      { label: 'Career tools', to: '/journey', icon: Briefcase },
      { label: 'My portfolio', to: '/portfolios', icon: Camera },
      { label: 'My profile', to: '/profile', icon: User },
    ],
  },
  hire: {
    tagline: 'Find and hire skilled TTI tradespeople.',
    highlights: [
      { icon: FileText, title: 'Post & manage jobs', desc: 'Reach a vetted pool of technical talent.' },
      { icon: Users, title: 'Review applicants', desc: 'Shortlist verified graduates and portfolios.' },
      { icon: Compass, title: 'Build a talent pool', desc: 'Save candidates and track your hires.' },
    ],
    actions: [
      { label: 'Recruiter tools', to: '/employer', icon: Briefcase },
      { label: 'Browse graduates', to: '/portfolios', icon: Users },
      { label: 'My profile', to: '/profile', icon: User },
    ],
  },
  guardian: {
    tagline: 'Stay close to your ward’s progress.',
    highlights: [
      { icon: ShieldCheck, title: 'Follow your ward', desc: 'Attendance, results and progress over time.' },
      { icon: Check, title: 'Payments & requests', desc: 'Handle fees and message the school.' },
      { icon: Compass, title: 'Stay in the loop', desc: 'Useful links, calendar and portfolio access.' },
    ],
    actions: [
      { label: 'Guardian tools', to: '/dashboard?tab=classes', icon: ShieldCheck },
      { label: 'My profile', to: '/profile', icon: User },
      { label: 'Visit public site', to: '/', icon: Home },
    ],
  },
  content: {
    tagline: 'Tell the TTI story — create, publish, moderate.',
    highlights: [
      { icon: FileText, title: 'Create & publish', desc: 'Write posts and build pages with a rich editor.' },
      { icon: ShieldCheck, title: 'Moderate', desc: 'Review comments and pending content.' },
      { icon: Sparkles, title: 'Grow the news', desc: 'Keep the campus feed fresh and accurate.' },
    ],
    actions: [
      { label: 'View the blog', to: '/blog', icon: FileText },
      { label: 'My profile', to: '/profile', icon: User },
      { label: 'Visit public site', to: '/', icon: Home },
    ],
  },
  account: {
    tagline: 'Book services and track everything in one place.',
    highlights: [
      { icon: Check, title: 'Book services', desc: 'Request trades and follow your bookings.' },
      { icon: FileText, title: 'Follow admissions', desc: 'Check your application status and next steps.' },
      { icon: User, title: 'Your account', desc: 'Manage your profile and saved items.' },
    ],
    actions: [
      { label: 'Browse courses', to: '/courses', icon: BookOpen },
      { label: 'Admissions', to: '/admissions', icon: FileText },
      { label: 'My profile', to: '/profile', icon: User },
    ],
  },
};

const STEPS = ['Welcome', 'What you can do', 'Jump right in'];

export default function WelcomeOnboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const settings = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  const family = FAMILY[user?.role] || 'account';
  const copy = COPY[family] || COPY.account;
  const seenKey = `tti.onboard.v2.${user?.id || user?.email || 'anon'}`;

  useEffect(() => {
    if (!user) return;
    if (location.pathname !== '/dashboard') { setOpen(false); return; }
    let seen = false;
    try { seen = localStorage.getItem(seenKey) === '1'; } catch { /* ignore */ }
    if (seen) return;
    const t = setTimeout(() => setOpen(true), 400);
    return () => clearTimeout(t);
  }, [user, location.pathname, seenKey]);

  const finish = () => {
    try { localStorage.setItem(seenKey, '1'); } catch { /* ignore */ }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') finish(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open || !user) return null;

  const first = ((user.name || '').trim().split(' ')[0]) || 'there';
  const go = (to) => { finish(); navigate(to); };
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true" aria-label="Welcome onboarding">
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/5"
      >
        {/* Brand header band */}
        <div className="relative overflow-hidden bg-[linear-gradient(120deg,#0052a3,#0066c0_55%,#c98500)] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/20 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <img src={settings.logo_url || '/brand/logo.png'} alt="Tema Technical Institute crest" className="h-11 w-11 rounded-xl bg-white/95 p-1 shadow-lg" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">Tema · Greater Accra</p>
                <p className="font-display text-lg font-extrabold text-white">Tema Technical Institute</p>
              </div>
            </div>
            <button onClick={finish} aria-label="Skip onboarding" className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/30 focus-visible:outline-none">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-3 sm:px-8">
          {STEPS.map((s, i) => (
            <Fragment key={s}>
              {i > 0 && <span className="h-px w-4 bg-slate-200" />}
              <button
                onClick={() => setStep(i)}
                className={`flex items-center gap-2 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  i === step ? 'text-primary-700' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                  i < step ? 'bg-green-500 text-white' : i === step ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  {i < step ? <Check className="h-3 w-3" /> : i + 1}
                </span>
                <span className="hidden sm:inline">{s}</span>
              </button>
            </Fragment>
          ))}
        </div>

        {/* Content */}
        <div className="px-6 py-7 sm:px-8 min-h-[16rem]">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              {step === 0 && (
                <div>
                  <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-primary-700 ring-1 ring-inset ring-primary-100">
                    <Sparkles className="h-3.5 w-3.5" /> {ROLE_LABELS[user.role] || 'Member'}
                  </div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    Welcome, {first}.
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">{copy.tagline}</p>
                  <p className="mt-4 text-sm text-slate-500">
                    Let’s take 30 seconds to get you oriented — then you’re free to explore.
                  </p>
                </div>
              )}

              {step === 1 && (
                <div>
                  <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900">Here’s what you can do</h2>
                  <div className="mt-4 space-y-3">
                    {copy.highlights.map((h) => (
                      <div key={h.title} className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 transition hover:border-primary-200 hover:bg-white hover:shadow-sm">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-600/10 text-primary-700">
                          <h.icon className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{h.title}</p>
                          <p className="text-xs leading-relaxed text-slate-500">{h.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900">Jump right in</h2>
                  <p className="mt-1 text-sm text-slate-500">Pick a starting point — you can always come back here from your dashboard.</p>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {copy.actions.map((a) => (
                      <button
                        key={a.label}
                        onClick={() => go(a.to)}
                        className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-md"
                      >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-600/10 text-primary-700 transition group-hover:bg-primary-600 group-hover:text-white">
                          <a.icon className="h-5 w-5" />
                        </span>
                        <span className="flex-1 text-sm font-bold text-slate-800">{a.label}</span>
                        <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-primary-600" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:px-8">
          <button
            onClick={() => (step === 0 ? finish() : setStep(step - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-800"
          >
            {step === 0 ? <><X className="h-4 w-4" /> Skip</> : <><ArrowLeft className="h-4 w-4" /> Back</>}
          </button>

          {isLast ? (
            <button
              onClick={finish}
              className="btn-gradient inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold uppercase tracking-wide transition hover:brightness-105 active:scale-[.98]"
            >
              <Rocket className="h-4 w-4" /> Enter dashboard
            </button>
          ) : (
            <button
              onClick={() => setStep(step + 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-md transition hover:bg-slate-800 active:scale-[.98]"
            >
              Next <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
