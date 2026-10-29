import { useEffect, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

const GUIDES = {
  Teacher: ['Open “My Classes” in the menu to see the classes the school gave you.', 'Inside a class: add your tests, then type each student’s marks. Totals and grades appear by themselves.', 'Use the Attendance tab at the start of each lesson. Parents are told when a child is absent.', 'When all marks are in, press “Send marks to the registry”. Students see them after the registry publishes.'],
  Instructor: ['Open “My Classes” in the menu to see the classes the school gave you.', 'Inside a class: add your tests, then type each student’s marks.', 'Use the Attendance tab at the start of each lesson.', 'When all marks are in, press “Send marks to the registry”.'],
  Student: ['“My Results” shows your marks once the school publishes them.', '“My Subjects” lists what you study this semester.', 'Your timetable and school notices are on Home. The bell shows new messages.', 'Change your sticker or password in My Profile.'],
  Parent: ['Your child’s report card is under “Report Cards”.', 'Attendance and the timetable are on the first tab. You get a notification if your child is marked absent.', 'Use the bell to see every new message from the school.'],
  Registrar: ['Open “Academic Office” → “Set up the school” and follow the steps from top to bottom.', '“Check & publish marks” shows classes waiting for you. Open one, check it, then approve and publish.', 'Add many students at once in Students → “Add many students from a spreadsheet”.', 'Use “Messages & Backups” to post a notice to the whole school.'],
  Principal: ['Overview shows applications and accounts at a glance.', 'Admissions: open an application, then approve, schedule an interview or reject with a reason.', 'Academic Office is where marks are checked and published.', 'Site Studio changes the website text, logo and pictures without any coding.'],
  super_admin: ['Site Studio changes the website text, logo, pictures and contact details.', 'Messages & Backups lets you download a backup and create password links.', 'Academic Office sets up programmes, semesters and classes.', '“Load / clear sample content” (Site Studio) removes the demonstration data before launch.'],
  Staff: ['Enquiries lists people who contacted the school. Change the status as you follow up.', 'Help Requests are problems reported by users. Click a status to mark it done.'],
  Employer: ['Search Graduates shows student portfolios you can contact.', 'Manage Job Postings lets you publish a job and see who applied.'],
  Graduate: ['Find Jobs lists jobs posted by employers. Apply with one click.', 'My Portfolio is what employers see. Add your skills and projects.'],
};
const FALLBACK = ['Use the menu on the left to move around.', 'The bell shows new messages. “My Profile” changes your photo and password.'];

/** Floating “?” help button, plus a one-time welcome the first time someone signs in. */
export default function HelpGuide({ role, userId, name }) {
  const [open, setOpen] = useState(false);
  const key = `tti_welcome_${userId}`;
  useEffect(() => { try { if (userId && !localStorage.getItem(key)) setOpen(true); } catch { /* storage unavailable */ } }, [key, userId]);
  const close = () => { setOpen(false); try { localStorage.setItem(key, '1'); } catch { /* ignore */ } };
  const steps = GUIDES[role] || FALLBACK;
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Help" className="fixed bottom-5 right-5 z-40 h-12 w-12 rounded-full bg-primary-700 text-white shadow-xl grid place-items-center hover:bg-primary-600"><HelpCircle className="h-6 w-6" /></button>
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 grid place-items-center p-4" onClick={close}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="How to use this page">
            <div className="flex justify-between items-start"><div><p className="text-xs font-bold uppercase tracking-widest text-primary-700">Quick guide</p><h2 className="text-xl font-extrabold text-slate-900">Welcome{name ? `, ${String(name).split(' ')[0]}` : ''}!</h2></div><button onClick={close} aria-label="Close"><X className="h-5 w-5 text-slate-400" /></button></div>
            <ol className="space-y-3">{steps.map((s, i) => <li key={i} className="flex gap-3 text-sm text-slate-700"><span className="h-6 w-6 shrink-0 rounded-full bg-primary-700 text-white text-xs font-bold grid place-items-center">{i + 1}</span>{s}</li>)}</ol>
            <button onClick={close} className="btn btn-primary w-full">Got it</button>
            <p className="text-[11px] text-slate-400 text-center">You can open this guide any time with the ? button.</p>
          </div>
        </div>
      )}
    </>
  );
}
