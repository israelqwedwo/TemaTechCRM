import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Home, Users, ClipboardList, CheckCircle, FileText, Wrench, Mail, ShieldCheck, Phone, Edit, BriefcaseBusiness, Award, ShoppingBag, Hammer, GraduationCap, BookOpen, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, ROLES } from '../services/api';
import AdminConsole, { consoleTabsFor } from '../components/console/AdminConsole';
import PortalShell from '../components/portal/PortalShell';
import NextSteps from '../components/portal/NextSteps';
import HelpGuide from '../components/HelpGuide';
import StudentBlog from '../components/StudentBlog';
import RecruiterJobs from '../components/RecruiterJobs';
import MyPortfolio from '../components/portal/MyPortfolio';
import MyShop from '../components/portal/MyShop';
import ShopReview from '../components/portal/ShopReview';
import JobBoard from '../components/portal/JobBoard';
import Candidates from '../components/portal/Candidates';
import Programmes from '../components/portal/Programmes';
import Admissions from '../components/portal/Admissions';
import ArtisanRequests from '../components/portal/ArtisanRequests';
import { Enquiries, HelpRequests } from '../components/portal/Enquiries';
import { Section } from '../components/ui';

// What each person sees. One list per role: the sidebar and the page content are both built from it.
const CONSOLE = {
  users: ['People and access', 'Create accounts, approve sign-ups and choose what each person can do.', Users, 'People'],
  content: ['Website pages', 'Edit the pages visitors see on the public website.', FileText, 'Website'],
  moderation: ['Review posts', 'Approve articles and comments before they appear, and give writers permission to post.', CheckCircle, 'Website'],
  settings: ['Site studio', 'Change the school name, logo, pictures and contact details shown on the website.', Wrench, 'Website'],
  messages: ['Messages and backups', 'Send a notice to everyone, help someone who forgot their password, and download a backup.', Mail, 'Admin'],
  audit: ['Activity log', 'See who did what and when. Nothing here can be changed.', ShieldCheck, 'Admin'],
};

export default function AdminDashboard() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') || 'overview');
  const [n, setN] = useState({});
  useEffect(() => { if (!isAuthenticated) navigate('/login'); }, [isAuthenticated, navigate]);

  const role = user?.role;
  const isManager = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL].includes(role);
  const isRegistrar = role === ROLES.REGISTRAR;
  const isOffice = isManager || isRegistrar;
  const isStaff = role === ROLES.STAFF;
  const isTeacher = [ROLES.INSTRUCTOR, ROLES.TEACHER].includes(role);
  const isLearner = [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT].includes(role);
  const isEmployer = role === ROLES.EMPLOYER;
  const canHire = isManager || isStaff || isTeacher;

  // Small counts for the sidebar badges and the "what to do next" cards.
  const loadCounts = useCallback(async () => {
    const ask = (p, f) => p.then(f).catch(() => undefined);
    const out = {};
    await Promise.all([
      isOffice && ask(api.admissions.getAll(), (r) => { out.apps = (r.applications || []).filter((a) => a.status === 'Pending Review').length; }),
      isOffice && ask(api.users.getAll(), (r) => { out.signups = (r.users || []).filter((u) => u.approval_status === 'pending').length; }),
      isOffice && ask(api.products.pending(), (r) => { out.products = (r.products || []).length; }),
      canHire && ask(api.services.getRequests(), (r) => { out.hire = (r.requests || []).filter((x) => !x.quote_id && x.status === 'submitted').length; out.inspect = (r.requests || []).filter((x) => x.contract_status === 'inspection_pending' || x.contract_status === 'paid').length; }),
      isStaff && ask(api.crm.getLeads(), (r) => { out.leads = (r.leads || []).filter((l) => l.status === 'New').length; }),
      isStaff && ask(api.tickets.getAll(), (r) => { out.tickets = (r.tickets || []).filter((t) => t.status === 'Open').length; }),
    ]);
    setN(out);
  }, [isOffice, canHire, isStaff]);
  useEffect(() => { if (user) loadCounts(); }, [user, loadCounts]);

  const go = (id) => setTab(id);
  const consoleItems = useMemo(() => consoleTabsFor(role).map(([key]) => { const [label, hint, icon, group] = CONSOLE[key]; return { id: key, label: key === 'moderation' && isRegistrar ? 'Blog access' : label, hint, icon, group, badge: key === 'users' ? n.signups : 0 }; }), [role, isRegistrar, n.signups]);

  const home = { id: 'overview', label: 'Home', icon: Home, hint: 'Start here. This shows what needs you today.' };
  const hire = { id: 'hire', label: isTeacher ? 'Artisan jobs' : 'Artisan requests', icon: Hammer, badge: (n.hire || 0) + (n.inspect || 0), hint: 'People asking for artisans from the school. Open a job to see what to do next.' };
  const shopReview = { id: 'shop-review', label: 'Shop products', icon: ShoppingBag, badge: n.products, hint: 'Check products that students and graduates want to sell before they appear in the shop.' };
  const by = (g) => consoleItems.filter((c) => c.group === g);

  let groups = [];
  if (isOffice) groups = [
    { items: [{ ...home, hint: 'A short list of what needs doing today.' }] },
    { title: 'Requests', items: [
      ...(isManager ? [hire] : []),
      { id: 'admissions', label: 'Admissions', icon: ClipboardList, badge: n.apps, hint: 'People who applied to join. Open an application to schedule an interview or decide.' },
    ] },
    { title: 'People', items: by('People') },
    { title: 'Website', items: [...by('Website').filter((i) => i.id !== 'moderation'), { id: 'programmes', label: 'Programmes', icon: GraduationCap, hint: 'The courses listed on the public Programmes page.' }, ...by('Website').filter((i) => i.id === 'moderation'), shopReview] },
    { title: 'Admin', items: by('Admin') },
  ].filter((g) => g.items.length);
  else if (isStaff) groups = [{ items: [
    { ...home, hint: 'Requests and messages waiting for you.' }, hire,
    { id: 'crm', label: 'Messages', icon: Mail, badge: n.leads, hint: 'Messages from the contact form on the website.' },
    { id: 'helpdesk', label: 'Help requests', icon: Phone, badge: n.tickets, hint: 'Problems and questions from people using the website.' },
  ] }];
  else if (isTeacher) groups = [{ items: [
    { ...home, hint: 'Jobs you can supervise and your articles.' }, hire,
    { id: 'articles', label: 'Write articles', icon: Edit, hint: 'Share workshop news and student work. The school checks each article before it is published.' },
  ] }];
  else if (isLearner) groups = [{ items: [
    { ...home, hint: 'Show your work, sell what you make and find jobs.' },
    { id: 'portfolio', label: 'My portfolio', icon: Award, hint: 'Your public page: who you are, your trade and pictures of your work.' },
    { id: 'shop', label: 'My shop', icon: ShoppingBag, hint: 'Sell things you have made. Buyers contact you directly.' },
    { id: 'jobs', label: 'Find jobs', icon: BriefcaseBusiness, hint: 'Jobs posted by employers. Apply with your portfolio.' },
    { id: 'articles', label: 'Write articles', icon: BookOpen, hint: 'Ask for permission to write on the school blog, then share your story.' },
  ] }];
  else if (isEmployer) groups = [{ items: [
    { id: 'overview', label: 'Find graduates', icon: Search, hint: 'Search graduates by trade and skill, then contact them.' },
    { id: 'manage-jobs', label: 'My job posts', icon: BriefcaseBusiness, hint: 'Post jobs and see who applied.' },
  ] }];

  if (!user) return null;
  if (!groups.length) return (
    <PortalShell groups={[{ items: [home] }]} active="overview" onSelect={go}>
      <Section title="This account has no portal yet" hint="Please contact the school office if you think this is a mistake.">
        <Link to="/" className="font-semibold text-primary-700 underline">Back to the website</Link>
      </Section>
    </PortalShell>
  );

  const steps = isOffice ? [
    isManager && { title: 'Artisan requests', text: 'Clients asking for artisans. Call them and send a price.', count: n.hire || 0, tone: 'urgent', onClick: () => go('hire') },
    { title: 'Applications to review', text: 'People waiting for an admission decision.', count: n.apps || 0, tone: 'urgent', onClick: () => go('admissions') },
    { title: 'Sign-ups to approve', text: 'New accounts cannot sign in until you approve them.', count: n.signups || 0, tone: 'urgent', onClick: () => go('users') },
    { title: 'Products to check', text: 'Things students want to sell in the shop.', count: n.products || 0, tone: 'urgent', onClick: () => go('shop-review') },
    { title: 'Posts to review', text: 'Articles and comments waiting for approval.', onClick: () => go('moderation') },
    { title: 'Update the website', text: 'Change pictures, contact details and page text.', onClick: () => go(isManager ? 'settings' : 'users') },
  ] : isStaff ? [
    { title: 'New artisan requests', text: 'Call the client and send a price.', count: n.hire || 0, tone: 'urgent', onClick: () => go('hire') },
    { title: 'Jobs needing action', text: 'Payments to confirm, artisans to send or work to inspect.', count: n.inspect || 0, tone: 'urgent', onClick: () => go('hire') },
    { title: 'New messages', text: 'Contact form messages nobody has answered.', count: n.leads || 0, tone: 'urgent', onClick: () => go('crm') },
    { title: 'Open help requests', text: 'Reply and mark them as solved.', count: n.tickets || 0, tone: 'urgent', onClick: () => go('helpdesk') },
  ] : isTeacher ? [
    { title: 'Artisan jobs', text: 'Jobs your students may be sent to. Inspect finished work.', count: n.inspect || 0, tone: 'urgent', onClick: () => go('hire') },
    { title: 'Write an article', text: 'Share a project or news from your workshop.', onClick: () => go('articles') },
  ] : isLearner ? [
    { title: 'Complete my portfolio', text: 'Add pictures of your work so visitors and employers can see what you can do.', onClick: () => go('portfolio') },
    { title: 'Sell something you made', text: 'List a product in the school shop.', onClick: () => go('shop') },
    { title: 'Look for work', text: 'See jobs from employers.', onClick: () => go('jobs') },
  ] : [];

  return (
    <PortalShell groups={groups} active={tab} onSelect={go}>
      <HelpGuide role={role} userId={user.id} name={user.name} />
      {tab === 'overview' && !isEmployer && <NextSteps steps={steps} />}
      {tab === 'overview' && isEmployer && <Candidates />}
      {tab === 'overview' && isLearner && (
        <p className="max-w-2xl text-[15px] text-slate-600">Your portfolio and shop are what the public sees. Keep them up to date and employers and customers can find you.</p>
      )}

      {tab === 'hire' && canHire && <ArtisanRequests />}
      {tab === 'admissions' && isOffice && <Admissions onChange={() => loadCounts()} />}
      {tab === 'programmes' && isOffice && <Programmes />}
      {tab === 'shop-review' && isOffice && <ShopReview />}
      {consoleItems.some((c) => c.id === tab) && <AdminConsole tab={tab} user={user} />}

      {tab === 'crm' && isStaff && <Enquiries />}
      {tab === 'helpdesk' && isStaff && <HelpRequests />}

      {tab === 'articles' && (isTeacher ? <StudentBlog canWriteAlready /> : isLearner ? <StudentBlog /> : null)}
      {tab === 'portfolio' && isLearner && <MyPortfolio />}
      {tab === 'shop' && isLearner && <MyShop />}
      {tab === 'jobs' && isLearner && <JobBoard />}
      {tab === 'manage-jobs' && isEmployer && <RecruiterJobs />}
    </PortalShell>
  );
}
