import { useEffect, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

const WRITE = ['Open “Write articles” to ask for permission to post on the school blog. The school checks each article before it goes public.'];
const GUIDES = {
  Teacher: ['“Artisan jobs” shows jobs clients have asked the school for. Supervise your students and inspect finished work.', ...WRITE],
  Instructor: ['“Artisan jobs” shows jobs clients have asked the school for. Supervise your students and inspect finished work.', ...WRITE],
  Student: ['“My portfolio” is your public page. Add your trade and pictures of your work.', '“My shop” lets you sell things you have made. Staff check each product, then buyers contact you directly.', '“Find jobs” lists jobs from employers.', ...WRITE],
  Registrar: ['Home lists what needs you: applications, sign-ups and shop products.', 'Admissions: open an application, then schedule an interview, approve or decline with a reason.', 'People and access creates accounts and approves sign-ups.'],
  Principal: ['Home lists what needs you today.', 'Artisan requests: call the client, send a price, then follow the job to the finish.', 'Site studio and Website pages change what visitors see. Programmes edits the course list.', 'Shop products: approve what students want to sell.'],
  super_admin: ['Home lists what needs you today.', 'Artisan requests: call the client, send a price, then follow the job to the finish.', 'Site studio and Website pages change what visitors see. Programmes edits the course list.', 'Messages and backups downloads a backup and creates password links.'],
  Staff: ['Artisan requests: call the client, send a price, record payment, send artisans, then inspect the work.', 'Messages are people who used the contact form. Change the status as you follow up.', 'Help requests: mark each one solved when done.'],
  Employer: ['Find graduates shows portfolios you can contact.', 'My job posts lets you publish a job and see who applied.'],
  Graduate: ['“My portfolio” is what employers and visitors see. Add your skills and pictures of your work.', '“My shop” lets you sell what you make.', '“Find jobs” lists jobs posted by employers.', ...WRITE],
  PastStudent: ['“My portfolio” is what employers and visitors see. Add your skills and pictures of your work.', '“My shop” lets you sell what you make.', '“Find jobs” lists jobs posted by employers.', ...WRITE],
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
