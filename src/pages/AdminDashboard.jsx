import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, ROLES, ROLE_LABELS } from '../services/api';
import {
  TrendingUp, Users, FileText, CheckCircle, Plus, Clipboard, BookOpen, Mail, Phone, Upload, Edit, Trash2, Eye, GraduationCap, BriefcaseBusiness, Wrench, Award, ShieldCheck
} from 'lucide-react';
import Avatar from '../components/common/Avatar';
import AdminConsole, { consoleTabsFor } from '../components/console/AdminConsole';
import PostEditor from '../components/PostEditor';
import ReportCards from '../components/ReportCards';
import NotificationBell from '../components/NotificationBell';
import HelpGuide from '../components/HelpGuide';
import CampusFeed, { ParentHome } from '../components/CampusFeed';
import StudentBlog from '../components/StudentBlog';
import RecruiterJobs from '../components/RecruiterJobs';
import SafeHtml from '../components/SafeHtml';
import { useToast } from '../components/ui';

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">{label}</p>
          <p className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white break-words">{value}</p>
        </div>
        {Icon && <Icon className="h-5 w-5 text-primary-600 shrink-0" />}
      </div>
    </div>
  );
}

function JourneyPanel({ journey, loading }) {
  if (loading) return <div className="glass-card p-8 text-sm text-slate-500 animate-pulse">Loading your TTI journey...</div>;
  if (!journey) return <div className="glass-card p-8 text-sm text-slate-500">Your student profile has not been linked yet. Once admissions is completed, your academic and career journey will appear here.</div>;

  const { student, application, academic, trade, career } = journey;
  const verifiedSkills = (career.skills || []).filter(s => s.verification_status === 'verified').length;
  const verifiedProjects = (career.projects || []).filter(p => p.verification_status === 'verified').length;
  const completedTrade = (trade.projects || []).filter(p => p.contract_status === 'completed').length;
  const employment = career.employment || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Programme" value={student.program_name || 'Not enrolled'} icon={GraduationCap} />
        <StatCard label="Verified Skills" value={verifiedSkills} icon={Award} />
        <StatCard label="TTI Projects" value={completedTrade} icon={Wrench} />
        <StatCard label="Employment Outcomes" value={employment.length} icon={BriefcaseBusiness} />
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-extrabold">My Progress</h2>
            <p className="text-xs text-slate-400 mt-1">One view of your admission, academic progress, practical experience and career evidence.</p>
          </div>
          <span className="text-[10px] uppercase font-bold px-3 py-1 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">Integrated record</span>
        </div>
        <div className="grid md:grid-cols-5 gap-3">
          {[
            ['Admission', application?.status || 'Not started'],
            ['Programme', student.program_name || 'Pending'],
            ['Assessments', `${academic.results?.length || 0} recorded`],
            ['Practical work', `${completedTrade} completed`],
            ['Career', `${verifiedSkills} verified skills`],
          ].map(([label, value], index) => (
            <div key={label} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-white/50 dark:bg-slate-900/50">
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">{index + 1}. {label}</div>
              <div className="mt-2 text-sm font-bold text-slate-800 dark:text-white">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="glass-card p-6">
          <h3 className="font-extrabold flex items-center gap-2"><GraduationCap className="h-5 w-5 text-primary-600" /> Academic record</h3>
          <p className="text-xs text-slate-400 mt-1">{student.program_name || 'Programme not assigned'} · {student.academic_period_name || 'Academic period pending'}</p>
          <div className="mt-5 space-y-3">
            {(academic.results || []).slice(0, 8).map(result => (
              <div key={result.id} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div><p className="text-sm font-semibold">{result.course_name}</p><p className="text-[11px] text-slate-400">{result.assessment_name} · {result.assessment_type}</p></div>
                <div className="text-right"><p className="font-bold">{result.score}</p><p className="text-[10px] uppercase text-slate-400">{result.grade || 'Pending grade'}</p></div>
              </div>
            ))}
            {!academic.results?.length && <p className="text-sm text-slate-500">No assessment results have been recorded yet.</p>}
          </div>
        </section>

        <section className="glass-card p-6">
          <h3 className="font-extrabold flex items-center gap-2"><Wrench className="h-5 w-5 text-primary-600" /> Practical experience</h3>
          <p className="text-xs text-slate-400 mt-1">Work completed through supervised TTI service teams.</p>
          <div className="mt-5 space-y-3">
            {(trade.projects || []).map(project => (
              <div key={`${project.contract_id}-${project.assignment_id}`} className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold">{project.service_name}</p><p className="text-xs text-slate-400 mt-1">{project.team_name} · {project.instructor_name || 'TTI instructor'}</p></div><span className="text-[10px] uppercase font-bold">{project.contract_status.replaceAll('_', ' ')}</span></div>
                <p className="text-xs text-slate-500 mt-3 line-clamp-2">{project.description}</p>
              </div>
            ))}
            {!trade.projects?.length && <p className="text-sm text-slate-500">No supervised trade projects have been linked to your record yet.</p>}
          </div>
        </section>

        <section className="glass-card p-6">
          <h3 className="font-extrabold flex items-center gap-2"><Award className="h-5 w-5 text-primary-600" /> Verified competencies</h3>
          <div className="mt-5 flex flex-wrap gap-2">
            {(career.skills || []).map(skill => <span key={skill.id} className={`px-3 py-1.5 rounded-full text-xs font-bold ${skill.verification_status === 'verified' ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{skill.name}{skill.verification_status === 'verified' ? ' ✓' : ''}</span>)}
            {!career.skills?.length && <p className="text-sm text-slate-500">No structured skills added yet.</p>}
          </div>
          <p className="text-xs text-slate-400 mt-4">Verified projects: {verifiedProjects}</p>
        </section>

        <section className="glass-card p-6">
          <h3 className="font-extrabold flex items-center gap-2"><BriefcaseBusiness className="h-5 w-5 text-primary-600" /> Career outcomes</h3>
          <div className="mt-5 space-y-3">
            {employment.map(outcome => <div key={outcome.id} className="border-b border-slate-100 dark:border-slate-800 pb-3"><p className="text-sm font-bold">{outcome.job_title}</p><p className="text-xs text-slate-400">{outcome.organization_name || 'Employer not specified'} · {outcome.start_date}</p></div>)}
            {!employment.length && <p className="text-sm text-slate-500">No employment outcome recorded yet. This section will become valuable after graduation.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  // Redirect if not logged in
  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  const role = user?.role;
  const isRegistrar = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR, 'Registrar', 'Principal'].includes(role);
  const isUserManager = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR].includes(role);
  const isAcademicAdmin = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR].includes(role);
  const isStaff = role === 'Staff' || role === ROLES.STAFF;
  const isInstructor = ['Instructor', 'Teacher'].includes(role) || [ROLES.INSTRUCTOR, ROLES.TEACHER].includes(role);
  const isStudent = role === 'Student' || role === ROLES.STUDENT;
  const isGraduate = role === 'Graduate' || role === ROLES.GRADUATE || role === 'PastStudent' || role === ROLES.PAST_STUDENT;
  const isParent = role === 'Parent' || role === ROLES.PARENT;
  const isEmployer = role === 'Employer' || role === ROLES.EMPLOYER;

  // Handle active sub-tab for dashboard panels
  const [activeTab, setActiveTab] = useState('overview');

  // Shared state references
  const [applications, setApplications] = useState([]);
  const [crmLeads, setCrmLeads] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [cvFile, setCvFile] = useState(null);
  const [myPortfolio, setMyPortfolio] = useState(null);
  const [graduatesList, setGraduatesList] = useState([]);
  const [myApplication, setMyApplication] = useState(null);
  const [myJourney, setMyJourney] = useState(null);
  const [journeyLoading, setJourneyLoading] = useState(false);

  // Database lists
  const [usersList, setUsersList] = useState([]);
  const [postsList, setPostsList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [editingPost, setEditingPost] = useState(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [myCurriculum, setMyCurriculum] = useState({ courses: [], items: [] });

  // Recruitment / Job posting forms
  const [newJob, setNewJob] = useState({ title: '', company: '', location: '', salary: '', type: 'Full-Time', description: '' });
  const [appliedJobs, setAppliedJobs] = useState([]);

  // Portfolio setup inputs
  const [portfolioBio, setPortfolioBio] = useState('');
  const [portfolioSkills, setPortfolioSkills] = useState('');

  // Sync portfolio setup inputs when myPortfolio is loaded
  useEffect(() => {
    if (myPortfolio) {
      const timer = setTimeout(() => {
        setPortfolioBio(myPortfolio.bio || '');
        setPortfolioSkills(myPortfolio.skills ? myPortfolio.skills.join(', ') : '');
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [myPortfolio]);

  // Fetch db lists for all roles
  useEffect(() => {
    if (!user) return;
    const fetchDbData = async () => {
      try {
        if (isUserManager) {
          const res = await api.users.getAll();
          setUsersList(res.users || []);
          const appRes = await api.admissions.getAll();
          setApplications(appRes.applications || []);
        }
        if (isStaff) {
          const crmRes = await api.crm.getLeads();
          setCrmLeads(crmRes.leads || []);
          const tktRes = await api.tickets.getAll();
          setTickets(tktRes.tickets || []);
        }
        if (isInstructor) {
          const postsRes = await api.posts.getAll();
          setPostsList(postsRes.posts || []);
          const catsRes = await api.categories.getAll();
          setCategoriesList(catsRes.categories || []);
        }
        if (isGraduate || isEmployer || isStudent) {
          const jobRes = isEmployer ? await api.jobs.getMine() : await api.jobs.getAll();
          setJobs(jobRes.jobs || []);
        }
        if (isEmployer) {
          const gradRes = await api.portfolios.getDirectory();
          setGraduatesList(gradRes.portfolios || []);
        }
        if (isGraduate || isStudent) {
          const portRes = await api.portfolios.getMy();
          setMyPortfolio(portRes.portfolio);
        }
        if (isStudent) {
          const appRes = await api.admissions.getMy();
          setMyApplication(appRes.application);
        }
        if (isStudent || isGraduate) {
          setJourneyLoading(true);
          const journeyRes = await api.journey.getMy();
          setMyJourney(journeyRes.journey || null);
          setJourneyLoading(false);
        }
        if (isStudent) {
          const curriculumRes = await api.academic.getMyCurriculum();
          setMyCurriculum(curriculumRes || { courses: [], items: [] });
        }
      } catch (err) {
        console.error("Error loading DB data for TTI Admin:", err);
      }
    };
    if (isAuthenticated) {
      fetchDbData();
    }
  }, [isAuthenticated, role, isRegistrar, isUserManager, isInstructor, isStaff, isGraduate, isEmployer, isStudent, isParent, user]);

  if (!user) return null;

  const candidatesToRender = (graduatesList && graduatesList.length > 0) ? graduatesList.map(cand => ({
    id: cand.id || cand._id,
    name: cand.name || cand.user_name || 'TTI Graduate',
    trade: cand.trade || 'Vocational Trade',
    avatar: cand.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${cand.name || 'Graduate'}`,
    bio: cand.bio || 'No bio provided yet.',
    skills: cand.skills || [],
    email: cand.email || '',
    phone: cand.phone || ''
  })) : [];

  // Handlers for Registrar Actions
  const handleApproveApp = async (id, newStatus) => {
    const message = newStatus === 'Approved'
      ? 'Approve this admission? This records the applicant as admitted and cannot be undone from here.'
      : `Move this application to “${newStatus}”?`;
    if (!window.confirm(message)) return;
    try {
      await api.admissions.updateStatus(id, newStatus);
      const appRes = await api.admissions.getAll();
      setApplications(appRes.applications || []);
      toast.success(`Application status updated to: ${newStatus}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Handlers for Instructor Blog Actions
  const handleSavePost = async (postData) => {
    try {
      if (editingPost) {
        await api.posts.update(editingPost.id, postData);
        toast.success('Workshop news update updated successfully!');
      } else {
        await api.posts.create(postData);
        toast.success('Workshop news update created successfully!');
      }
      setShowPostForm(false);
      setEditingPost(null);
      const postsRes = await api.posts.getAll();
      setPostsList(postsRes.posts || []);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!confirm('Delete this workshop news update?')) return;
    try {
      await api.posts.delete(postId);
      const postsRes = await api.posts.getAll();
      setPostsList(postsRes.posts || []);
      toast.success('Post deleted successfully!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Handlers for Employer Actions


  // Handlers for Student/Graduate Actions
  const handleApplyJob = async (jobId) => {
    try {
      await api.jobs.apply(jobId, { resume_url: cvFile ? cvFile.name : '' });
      setAppliedJobs(prev => [...prev, jobId]);
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCVUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setCvFile(file);
      if (myPortfolio) {
        await api.portfolios.updateMy({ ...myPortfolio, resume_url: file.name });
        const portRes = await api.portfolios.getMy();
        setMyPortfolio(portRes.portfolio);
      }
      toast.success('CV file uploaded and saved to student portfolio.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdatePortfolio = async (trade, bio, skillsStr) => {
    try {
      const skills = skillsStr.split(',').map(s => s.trim());
      await api.portfolios.updateMy({ trade, bio, skills });
      const portRes = await api.portfolios.getMy();
      setMyPortfolio(portRes.portfolio);
      toast.success('Portfolio details updated!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-955 text-slate-800 dark:text-slate-100 transition-colors duration-300 flex flex-col lg:flex-row">
      
      {/* 1. Sidebar Nav */}
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-300 p-4 lg:p-6 flex flex-col justify-between border-r border-slate-800 shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="space-y-4 lg:space-y-8">
          <div className="flex items-center space-x-3 text-white">
            <div className="bg-primary-600 p-1.5 rounded-xl">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight">TTI Ecosystem</span>
          </div>

          <div className="hidden lg:flex items-center space-x-3 p-3 bg-slate-800/50 rounded-2xl border border-slate-850">
            <Avatar src={user.avatar} name={user.name} className="h-10 w-10 rounded-full border border-primary-500/20" />
            <div className="min-w-0">
              <p className="font-bold text-white text-xs truncate uppercase tracking-wider">{user.name}</p>
              <p className="text-[10px] text-primary-400 font-semibold truncate">{ROLE_LABELS[role] || role}</p>
            </div>
          </div>

          <nav className="flex flex-row lg:flex-col gap-1 lg:gap-0 lg:space-y-1 overflow-x-auto lg:overflow-visible pb-1 text-xs font-bold uppercase tracking-wider [&>button]:shrink-0 [&>button]:whitespace-nowrap">
            {/* Registrar Sidebar Links */}
            {isRegistrar && (
              <>
                <button onClick={() => { setActiveTab('overview'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Overview</button>
                <button onClick={() => { setActiveTab('admissions'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'admissions' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Admissions ({applications.length})</button>
                {consoleTabsFor(role).map(([key, text]) => (
                  <button key={key} onClick={() => setActiveTab(key)} className={`text-left px-3 py-3 rounded-xl ${activeTab === key ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>{text}</button>
                ))}
              </>
            )}

            {/* Academic Administration */}
            {isAcademicAdmin && (
              <button onClick={() => navigate('/academic')} className="text-left px-3 py-3 rounded-xl hover:bg-slate-855">Academic Office</button>
            )}

            {/* Staff Sidebar Links */}
            {isStaff && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Overview</button>
                <button onClick={() => setActiveTab('crm')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'crm' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Enquiries ({crmLeads.length})</button>
                <button onClick={() => setActiveTab('helpdesk')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'helpdesk' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Help Requests ({tickets.filter(t => t.status === 'Open').length})</button>
              </>
            )}

            {/* Instructor Sidebar Links */}
            {isInstructor && (
              <>
                <button onClick={() => { setActiveTab('overview'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Home</button>
                <button onClick={() => { setActiveTab('workshop-posts'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'workshop-posts' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Write news</button>
                <button onClick={() => navigate('/academic')} className="text-left px-3 py-3 rounded-xl hover:bg-slate-855">My Classes — tests &amp; marks</button>
              </>
            )}

            {/* Student Sidebar Links */}
            {isStudent && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Home</button>
                <button onClick={() => setActiveTab('journey')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'journey' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>My Progress</button>
                <button onClick={() => setActiveTab('curriculum')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'curriculum' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>My Subjects</button>
                <button onClick={() => setActiveTab('report-cards')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'report-cards' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>My Results</button>
              </>
            )}

            {/* Graduate Sidebar Links */}
            {isGraduate && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Overview</button>
                <button onClick={() => setActiveTab('journey')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'journey' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>My Progress</button>
                <button onClick={() => setActiveTab('jobboard')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'jobboard' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Find Jobs</button>
                <button onClick={() => setActiveTab('portfolio-setup')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'portfolio-setup' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>My Portfolio</button>
              </>
            )}

            {/* Parent Sidebar Links */}
            {isParent && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Home</button>
                <button onClick={() => setActiveTab('report-cards')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'report-cards' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Report Cards</button>
              </>
            )}

            {/* Employer Sidebar Links */}
            {isEmployer && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Search Graduates</button>
                <button onClick={() => setActiveTab('manage-jobs')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'manage-jobs' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Manage Job Postings</button>
              </>
            )}
          </nav>

          <div className="hidden lg:block pt-3 border-t border-slate-800 space-y-2">
            <button onClick={() => navigate('/profile')} className="w-full text-left px-3 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold uppercase tracking-wider text-slate-200">My Profile</button>
                      </div>
        </div>

        <button
          onClick={() => { logout(); navigate('/'); }}
          className="hidden lg:block text-left px-3 py-3 text-red-400 hover:text-red-350 font-bold text-xs uppercase tracking-wider mt-10 hover:bg-red-950/20 rounded-xl"
        >
          Exit Dashboard
        </button>
      </aside>

      {/* 2. Main Content Frame */}
      <main className="flex-grow min-w-0 p-4 sm:p-10 space-y-8 lg:space-y-10 lg:max-h-screen lg:overflow-y-auto">
        
        <HelpGuide role={role} userId={user.id} name={user.name} />
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white uppercase tracking-tight">
              {ROLE_LABELS[role] || role} Portal
            </h1>
            <p className="text-xs text-slate-400 font-medium">Logged in as {user.name} · Tema Technical Institute</p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <button onClick={() => navigate('/profile')} className="lg:hidden text-[11px] font-bold uppercase border border-slate-300 rounded-xl px-3 py-2.5 bg-white">Profile</button>
            <button onClick={() => { logout(); navigate('/'); }} className="lg:hidden text-[11px] font-bold uppercase border border-red-200 text-red-600 rounded-xl px-3 py-2.5 bg-white">Exit</button>
            <div className="hidden sm:block text-[10px] bg-slate-200 px-3 py-1.5 rounded-xl border border-slate-300 font-semibold shadow-sm text-slate-600">
              Ref ID: {user.id}
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* REGISTRAR DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isRegistrar && activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200">
                <div>
                  <p className="text-xs text-slate-450 font-semibold uppercase tracking-wider">Registered Accounts</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{usersList.length}</p>
                  <p className="text-[10px] text-slate-500 mt-1">Live account directory</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 p-2.5 rounded-xl"><Users className="h-5 w-5" /></div>
              </div>
              <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">Admissions Applications</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{applications.length}</p>
                </div>
                <div className="bg-primary-50 dark:bg-primary-950/30 text-primary-600 dark:text-primary-400 p-2.5 rounded-xl"><FileText className="h-5 w-5" /></div>
              </div>
              <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">Pending Approvals</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {usersList.filter(u => String(u.approval_status || '').toLowerCase() === 'pending').length}
                  </p>
                </div>
                <div className="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 p-2.5 rounded-xl"><Users className="h-5 w-5" /></div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Active Registrations Summary</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                      <th className="py-2.5">Student</th>
                      <th className="py-2.5">Track Course</th>
                      <th className="py-2.5">Admission Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map(app => (
                      <tr key={app.id} className="border-b border-slate-100 dark:border-slate-850 transition-colors hover:bg-slate-50/70">
                        <td className="py-3 font-semibold text-slate-900 dark:text-white">{app.name}</td>
                        <td className="py-3 text-slate-500">{app.course}</td>
                        <td className="py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${app.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30' : 'bg-amber-50 text-amber-605 dark:bg-amber-950/30'}`}>{app.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {isRegistrar && activeTab === 'admissions' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Admissions & Applications Manager</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3">Applicant</th>
                    <th className="py-3">Trade Track</th>
                    <th className="py-3">Submitted Date</th>
                    <th className="py-3">Document</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map(app => (
                    <tr key={app.id} className="border-b border-slate-100 dark:border-slate-850 transition-colors hover:bg-slate-50/70">
                      <td className="py-4 font-bold text-slate-900 dark:text-white">{app.name}</td>
                      <td className="py-4 text-slate-500">{app.course}</td>
                      <td className="py-4 text-slate-400 font-semibold">{app.date}</td>
                      <td className="py-4 text-primary-750 dark:text-primary-400 underline font-semibold cursor-pointer">{app.document}</td>
                      <td className="py-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${app.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : app.status === 'Interview Scheduled' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20' : 'bg-amber-50 text-amber-600 dark:bg-amber-950/20'}`}>{app.status}</span>
                      </td>
                      <td className="py-4 text-right space-x-2">
                        {app.status === 'Pending Review' && (
                          <button onClick={() => handleApproveApp(app.id, 'Interview Scheduled')} className="bg-primary-50 text-primary-700 hover:bg-primary-100 px-2 py-1 rounded font-bold uppercase text-[9px] dark:bg-primary-950/20 dark:text-primary-400">Schedule Interview</button>
                        )}
                        {app.status === 'Interview Scheduled' && (
                          <button onClick={() => handleApproveApp(app.id, 'Approved')} className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2 py-1 rounded font-bold uppercase text-[9px] dark:bg-emerald-950/20 dark:text-emerald-400">Approve Admission</button>
                        )}
                        {app.status === 'Approved' && (
                          <span className="text-[10px] text-slate-400 font-semibold italic">Approved</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {consoleTabsFor(role).some(([k]) => k === activeTab) && <AdminConsole tab={activeTab} user={user} />}

        {/* ========================================================================= */}
        {/* STAFF DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isStaff && activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">CRM Trade Leads</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{crmLeads.length}</p>
                </div>
                <div className="bg-primary-50 dark:bg-primary-955 text-primary-650 p-2.5 rounded-xl"><Users className="h-5 w-5" /></div>
              </div>
              <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">Support Tickets</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{tickets.length}</p>
                </div>
                <div className="bg-amber-50 dark:bg-amber-955 text-amber-655 p-2.5 rounded-xl"><Clipboard className="h-5 w-5" /></div>
              </div>
              <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">Resolved Tickets</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {tickets.filter(t => t.status === 'Resolved').length}
                  </p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-955 text-emerald-650 p-2.5 rounded-xl"><CheckCircle className="h-5 w-5" /></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Urgent Lead Inquiries</h3>
                <div className="space-y-3">
                  {crmLeads.slice(0, 2).map(l => (
                    <div key={l.id} className="p-3 bg-slate-50 dark:bg-slate-955 border border-slate-150 dark:border-slate-850 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-white">{l.name} · <span className="text-slate-455 font-medium">{l.company}</span></p>
                        <p className="text-[10px] text-slate-400 mt-1">{l.source}</p>
                      </div>
                      <span className="bg-red-50 text-red-600 dark:bg-red-950/20 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase">{l.status}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Active Support Tickets</h3>
                <div className="space-y-3">
                  {tickets.slice(0, 2).map(t => (
                    <div key={t.id} className="p-3 bg-slate-50 dark:bg-slate-955 border border-slate-150 dark:border-slate-850 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-white">{t.name}</p>
                        <p className="text-[10px] text-slate-400 mt-1 truncate max-w-[150px]">{t.issue}</p>
                      </div>
                      <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase">{t.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {isStaff && activeTab === 'crm' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">CRM Leads & Request Tracker</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3">Lead / Company</th>
                    <th className="py-3">Email</th>
                    <th className="py-3">Phone</th>
                    <th className="py-3">Source Channel</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {crmLeads.map(lead => (
                    <tr key={lead.id} className="border-b border-slate-100 dark:border-slate-850 transition-colors hover:bg-slate-50/70">
                      <td className="py-4">
                        <p className="font-bold text-slate-900 dark:text-white">{lead.name}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">{lead.company}</p>
                      </td>
                      <td className="py-4 text-slate-500 font-semibold">{lead.email}</td>
                      <td className="py-4 text-slate-500 font-semibold">{lead.phone}</td>
                      <td className="py-4 text-slate-400 font-semibold">{lead.source}</td>
                      <td className="py-4">
                        <select value={lead.status} onChange={async (e) => { try { await api.crm.updateLeadStatus(lead.id, e.target.value); setCrmLeads(prev => prev.map(l => l.id === lead.id ? { ...l, status: e.target.value } : l)); } catch (err) { alert(err.message); } }} className="text-[11px] font-bold border border-slate-200 rounded-lg px-2 py-1 bg-white">
                          {['New', 'Contacted', 'Qualified', 'Converted', 'Lost'].map(o => <option key={o}>{o}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isStaff && activeTab === 'helpdesk' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Helpdesk Support Queue</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3">Reference</th>
                    <th className="py-3">User</th>
                    <th className="py-3">Issue Detail</th>
                    <th className="py-3">Priority</th>
                    <th className="py-3">Date</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map(tkt => (
                    <tr key={tkt.id} className="border-b border-slate-100 dark:border-slate-850 transition-colors hover:bg-slate-50/70">
                      <td className="py-4 font-bold text-primary-750 dark:text-primary-400">{tkt.id}</td>
                      <td className="py-4 font-bold text-slate-900 dark:text-white">{tkt.name}</td>
                      <td className="py-4 text-slate-500 max-w-[200px] truncate leading-normal">{tkt.issue}</td>
                      <td className="py-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${tkt.priority === 'High' ? 'bg-red-100 text-red-705' : 'bg-slate-100 text-slate-600'}`}>{tkt.priority}</span>
                      </td>
                      <td className="py-4 text-slate-400 font-semibold">{tkt.date}</td>
                      <td className="py-4">
                        <button
                          title="Click to mark as done / reopen"
                          onClick={async () => {
                            const next = tkt.status === 'Open' ? 'Resolved' : 'Open';
                            try { await api.tickets.updateStatus(tkt.id, next); setTickets(prev => prev.map(t => t.id === tkt.id ? { ...t, status: next } : t)); } catch (e) { alert(e.message); }
                          }}
                          className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase transition-colors ${tkt.status === 'Resolved' ? 'bg-emerald-50 text-emerald-705 hover:bg-emerald-100' : 'bg-red-50 text-red-705 hover:bg-red-100'}`}
                        >
                          {tkt.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* INSTRUCTOR DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isInstructor && activeTab === 'overview' && <CampusFeed role="teacher" showAttendance={false} />}
        {isInstructor && activeTab === 'overview' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Your teaching workspace</h2>
              <p className="text-sm text-slate-500 mt-2">Manage your assigned courses, class rosters, assessments, scores and result submissions in My Classes — create tests and enter marks in one place.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-slate-200 dark:border-slate-800 p-4 rounded-xl"><BookOpen className="h-5 w-5 text-primary-600"/><h3 className="font-bold text-sm mt-3">My classes</h3><p className="text-xs text-slate-500 mt-1">The courses the school office gave you.</p></div>
              <div className="border border-slate-200 dark:border-slate-800 p-4 rounded-xl"><Users className="h-5 w-5 text-primary-600"/><h3 className="font-bold text-sm mt-3">Your students</h3><p className="text-xs text-slate-500 mt-1">See who is in each class.</p></div>
              <div className="border border-slate-200 dark:border-slate-800 p-4 rounded-xl"><Clipboard className="h-5 w-5 text-primary-600"/><h3 className="font-bold text-sm mt-3">Tests &amp; marks</h3><p className="text-xs text-slate-500 mt-1">Create a test, type in marks, send to the registry.</p></div>
            </div>
            <button onClick={() => navigate('/academic')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-700 text-white text-xs font-bold uppercase">Open My Classes <BookOpen className="h-4 w-4"/></button>
          </div>
        )}

        {isInstructor && activeTab === 'workshop-posts' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Workshop Updates & Blog Manager</h2>
              {!showPostForm && (
                <button
                  onClick={() => { setShowPostForm(true); setEditingPost(null); }}
                  className="flex items-center gap-1.5 px-4 py-2 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase hover:bg-primary-650 transition-colors shadow-sm"
                >
                  <Plus className="h-4 w-4" /> New Article
                </button>
              )}
            </div>

            {showPostForm && (
              <PostEditor
                post={editingPost}
                canPublish={false}
                categories={categoriesList}
                onSave={handleSavePost}
                onCancel={() => { setShowPostForm(false); setEditingPost(null); }}
              />
            )}

            <div className="space-y-3">
              {postsList.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{p.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{p.category_name || 'Workshop News'} · {new Date(p.updated_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <span className={`text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${p.status === 'published' ? 'bg-green-50 text-green-700 dark:bg-green-950/20' : p.status === 'pending' ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/20' : 'bg-slate-100 text-slate-600 dark:bg-slate-800'}`}>{p.status}</span>
                    {p.status === 'published' && (
                      <Link to={`/blog/${p.slug}`} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-855 rounded-lg text-slate-500"><Eye className="h-4 w-4" /></Link>
                    )}
                    <button onClick={() => { setEditingPost(p); setShowPostForm(true); }} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-855 rounded-lg text-slate-500"><Edit className="h-4 w-4" /></button>
                    <button onClick={() => handleDeletePost(p.id)} className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 rounded-lg"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STUDENT DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {(isStudent || isGraduate) && activeTab === 'journey' && (
          <JourneyPanel journey={myJourney} loading={journeyLoading} />
        )}

        {isStudent && activeTab === 'overview' && (<>
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            {[['My Results', 'See your marks and report cards', 'report-cards'], ['My Subjects', 'What you are studying this semester', 'curriculum'], ['My Progress', 'Your journey from admission to career', 'journey']].map(([t, d, tab]) => (
              <button key={tab} onClick={() => setActiveTab(tab)} className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all">
                <p className="font-extrabold text-slate-900">{t}</p><p className="text-xs text-slate-500 mt-1">{d}</p>
              </button>
            ))}
          </div>
          <div className="mb-8"><CampusFeed /></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-3">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">My admission</h3>
                {myApplication ? (
                  <p className="text-sm">{myApplication.course} — <span className="font-bold uppercase text-primary-700 dark:text-primary-300">{myApplication.status}</span>{myApplication.date ? <span className="text-slate-400"> · applied {myApplication.date}</span> : null}</p>
                ) : <p className="text-sm text-slate-500">You are an enrolled TTI student. Your subjects and results are in the menu on the left.</p>}
              </div>
              <StudentBlog />
            </div>
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Academic results</h3>
                <p className="text-xs text-slate-500">Results appear once they have been recorded, reviewed and published by TTI.</p>
                <button onClick={() => setActiveTab('report-cards')} className="w-full bg-primary-700 text-white font-bold py-2 rounded-xl text-xs uppercase tracking-wider hover:bg-primary-600 transition-colors">View report cards</button>
                <button onClick={() => navigate('/academic')} className="w-full border border-slate-200 dark:border-slate-700 font-bold py-2 rounded-xl text-xs uppercase tracking-wider">My courses</button>
              </div>
            </div>
          </div>
        </>)}

        {isStudent && activeTab === 'curriculum' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-bold">My Curriculum</h2><p className="text-xs text-slate-400 mt-1">Generated from your TTI programme and recorded curriculum.</p></div><button onClick={() => navigate('/academic')} className="px-4 py-2 rounded-xl bg-primary-700 text-white text-xs font-bold">Open Academic Center</button></div>
            {myCurriculum.courses?.length ? myCurriculum.courses.map(c => <div key={`${c.course_id}-${c.academic_period_id}`} className="border-b border-slate-100 dark:border-slate-850 transition-colors hover:bg-slate-50/70 pb-4"><p className="font-bold text-primary-750 dark:text-primary-400">{c.code} — {c.name}</p><p className="text-xs text-slate-500 mt-1">{c.program_name} · {c.period_name} · {c.credits ?? 0} credits</p><div className="mt-2 space-y-1">{myCurriculum.items?.filter(i => i.course_id === c.course_id).map(i => <p key={i.id} className="text-xs text-slate-500"><span className="font-semibold">{i.sequence_no}. {i.title}</span>{i.description ? ` — ${i.description}` : ''}</p>)}</div></div>) : <p className="text-sm text-slate-500">No curriculum has been recorded for your enrolment yet.</p>}
          </div>
        )}

        {/* ========================================================================= */}
        {/* GRADUATE / PAST STUDENT DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isGraduate && activeTab === 'overview' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Welcome back, graduate</h2>
            <p className="text-sm text-slate-500">Three things you can do here: look for jobs in Find Jobs, show your work to employers in My Portfolio, and keep your details up to date in your profile.</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button onClick={() => setActiveTab('jobboard')} className="rounded-xl bg-primary-700 text-white px-4 py-2 text-xs font-bold uppercase">Find Jobs</button>
              <button onClick={() => setActiveTab('portfolio-setup')} className="rounded-xl bg-primary-700 text-white px-4 py-2 text-xs font-bold uppercase">My Portfolio</button>
              <button onClick={() => navigate('/profile')} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold uppercase">My Profile</button>
            </div>
          </div>
        )}

        {isGraduate && activeTab === 'jobboard' && (
          <div className="space-y-8">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Graduate Employment Job Board</h2>
              <p className="text-xs text-slate-400">Apply for positions posted by verified industrial partners.</p>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {jobs.map((job) => (
                <div key={job.id} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:shadow-lg transition-shadow">
                  <div className="space-y-2.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-[9px] font-extrabold uppercase bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400 px-2.5 py-0.5 rounded-full">
                        {job.type}
                      </span>
                      <span className="text-xs text-slate-400 font-semibold">{job.postedDate}</span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{job.title}</h3>
                    <p className="text-xs text-slate-655 dark:text-slate-350 font-bold">{job.company} — <span className="text-slate-500 font-normal">{job.location}</span></p>
                    <p className="text-xs text-slate-505 dark:text-slate-400 leading-normal max-w-xl">{job.description}</p>
                    <div className="text-[10px] bg-slate-50 dark:bg-slate-955 p-2 rounded-xl border border-slate-100 dark:border-slate-850 font-semibold">
                      Salary: {job.salary}
                    </div>
                  </div>

                  <button
                    onClick={() => handleApplyJob(job.id)}
                    disabled={appliedJobs.includes(job.id)}
                    className={`px-4 py-2.5 rounded-xl font-bold uppercase tracking-wider text-xs shadow-md shrink-0 w-full sm:w-auto text-center ${appliedJobs.includes(job.id) ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 cursor-not-allowed' : 'bg-primary-700 text-white hover:bg-primary-600'}`}
                  >
                    {appliedJobs.includes(job.id) ? 'Applied' : 'Apply Instantly'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {isGraduate && activeTab === 'portfolio-setup' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Public Portfolio Setup</h3>
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-505 mb-1">Professional Bio</label>
                  <textarea
                    rows={3}
                    placeholder="Describe your trade expertise, training at TTI, and career goals..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                    value={portfolioBio}
                    onChange={(e) => setPortfolioBio(e.target.value)}
                  ></textarea>
                </div>
                <div>
                  <label className="block font-semibold text-slate-505 mb-1">Key Trade Skills (separated by commas)</label>
                  <input
                    type="text"
                    placeholder="e.g. Pattern Drafting, Machine Calibration, Sewing"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                    value={portfolioSkills}
                    onChange={(e) => setPortfolioSkills(e.target.value)}
                  />
                </div>
                <button onClick={() => handleUpdatePortfolio(myPortfolio?.trade || 'Graduate', portfolioBio, portfolioSkills)} className="bg-primary-700 hover:bg-primary-600 text-white px-4 py-2 rounded-xl font-bold uppercase text-[10px]">Save Details</button>
              </div>
            </div>

            <div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">CV & Credentials Upload</h3>
                <p className="text-[11px] text-slate-500 leading-normal">Upload your verified resume for prospective employers to search.</p>
                <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-slate-50 dark:bg-slate-955 text-center flex flex-col items-center justify-center space-y-2 cursor-pointer relative hover:bg-slate-100 transition-colors">
                  <Upload className="h-6 w-6 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-700">Upload CV File</span>
                  <span className="text-[9px] text-slate-400">PDF Format (Max 2MB)</span>
                  <input type="file" onChange={handleCVUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>
                {cvFile && (
                  <div className="flex items-center space-x-2 text-xs text-emerald-650 bg-emerald-50 dark:bg-emerald-950/20 p-2 rounded-xl border border-emerald-100 dark:border-emerald-900">
                    <CheckCircle className="h-4 w-4 shrink-0" />
                    <span className="truncate">{cvFile.name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* PARENT DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isParent && activeTab === 'overview' && <ParentHome />}
        {isParent && activeTab === 'report-cards' && <ReportCards mode="parent" />}

        {isEmployer && activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Search Graduated Candidates</h2>
              <p className="text-xs text-slate-400">Find and review validated student portfolios ready for hiring.</p>
            </div>

            {candidatesToRender.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
                <Users className="h-8 w-8 mx-auto text-slate-300" />
                <h3 className="font-bold mt-3">No verified graduate portfolios available</h3>
                <p className="text-sm text-slate-500 mt-2">Verified candidate profiles will appear here when graduates have published their portfolios and the school has recorded the relevant information.</p>
              </div>
            ) : <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {candidatesToRender.map((cand) => (
                <div key={cand.id} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <img src={cand.avatar} alt={cand.name} className="h-12 w-12 rounded-full border border-slate-100 bg-slate-50" />
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">{cand.name}</h4>
                        <span className="text-[9px] font-extrabold uppercase bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400 px-2 py-0.5 rounded">{cand.trade}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 leading-normal line-clamp-3">{cand.bio}</p>
                    <div className="flex flex-wrap gap-1">
                      {cand.skills.map(sk => <span key={sk} className="text-[9px] bg-slate-105 dark:bg-slate-850 text-slate-650 dark:text-slate-350 px-2 py-0.5 rounded">{sk}</span>)}
                    </div>
                  </div>

                  <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-4 mt-6 flex items-center justify-between text-xs">
                    {cand.email ? (
                      <a href={`mailto:${cand.email}`} className="flex items-center space-x-1 text-primary-750 dark:text-primary-400 font-bold hover:underline">
                        <Mail className="h-3.5 w-3.5" />
                        <span>Email Candidate</span>
                      </a>
                    ) : <span className="text-slate-400">No contact shared</span>}
                    {cand.phone && (
                      <a href={`tel:${cand.phone}`} className="flex items-center space-x-1 text-slate-500 font-semibold hover:underline">
                        <Phone className="h-3.5 w-3.5" />
                        <span>{cand.phone}</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>}
          </div>
        )}

        {isStudent && activeTab === 'report-cards' && <ReportCards mode="self" />}

        {isEmployer && activeTab === 'manage-jobs' && <RecruiterJobs />}

      </main>


    </div>
  );
}
