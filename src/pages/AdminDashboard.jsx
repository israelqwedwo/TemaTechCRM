import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, ROLES, ROLE_LABELS } from '../services/api';
import { mockPortfolios } from '../services/mockData';
import {
  TrendingUp, Users, FileText, CheckCircle, Plus, Clipboard, BookOpen, Mail, Phone, Upload, Edit, Trash2, Eye
} from 'lucide-react';

function PostForm({ post, categories, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: post?.title || '',
    content: post?.content || '',
    excerpt: post?.excerpt || '',
    category_id: post?.category_id || '',
    status: post?.status || 'draft',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...form, category_id: form.category_id || null });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg">
      <h3 className="font-bold text-base text-slate-900 dark:text-white">{post ? 'Edit Workshop News Update' : 'Publish New Workshop Update'}</h3>
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-400">Post Title</label>
        <input
          type="text"
          placeholder="e.g. Solar PV Systems Workshop Practicum"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        />
      </div>
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-400">Short Excerpt</label>
        <textarea
          placeholder="Brief summary of the article..."
          value={form.excerpt}
          onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          rows={2}
          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        />
      </div>
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-400">Body Content (HTML tags supported)</label>
        <textarea
          placeholder="Detailed paragraph content..."
          required
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          rows={6}
          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-400">Category</label>
          <select
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none"
          >
            <option value="">No Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-400">Publishing Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none"
          >
            <option value="draft">Draft</option>
            <option value="pending">Pending Review</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="px-5 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase hover:bg-primary-650 transition-colors">
          {post ? 'Save Changes' : 'Publish Article'}
        </button>
        <button type="button" onClick={onCancel} className="px-5 py-2.5 bg-slate-200 dark:bg-slate-800 rounded-xl text-xs font-bold uppercase text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function AdminDashboard() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if not logged in
  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  const role = user?.role;
  const isRegistrar = role === 'Registrar' || role === ROLES.REGISTRAR;
  const isStaff = role === 'Staff' || role === ROLES.STAFF;
  const isInstructor = role === 'Instructor' || role === ROLES.INSTRUCTOR;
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

  // Database lists
  const [usersList, setUsersList] = useState([]);
  const [postsList, setPostsList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [editingPost, setEditingPost] = useState(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [loadingDb, setLoadingDb] = useState(false);
  const [reportCards, setReportCards] = useState([]);
  const [hasRequestedBlog, setHasRequestedBlog] = useState(false);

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
        setLoadingDb(true);
        if (isRegistrar) {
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
          const jobRes = await api.jobs.getAll();
          setJobs(jobRes.jobs || []);
        }
        if (isEmployer) {
          const gradRes = await api.portfolios.getPublic();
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
        if (isStudent || isParent) {
          const rcRes = await api.users.getReportCards();
          setReportCards(rcRes.reports || []);
        }
      } catch (err) {
        console.error("Error loading DB data for TTI Admin:", err);
      } finally {
        setLoadingDb(false);
      }
    };
    if (isAuthenticated) {
      fetchDbData();
    }
  }, [isAuthenticated, role, isRegistrar, isInstructor, isStaff, isGraduate, isEmployer, isStudent, isParent, user]);

  if (!user) return null;

  const candidatesToRender = (graduatesList && graduatesList.length > 0) ? graduatesList.map(cand => ({
    id: cand.id || cand._id,
    name: cand.name || cand.user_name || 'TTI Graduate',
    trade: cand.trade || 'Vocational Trade',
    avatar: cand.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${cand.name || 'Graduate'}`,
    bio: cand.bio || 'No bio provided yet.',
    skills: cand.skills || [],
    email: cand.email || 'info@tti.edu.gh',
    phone: cand.phone || '+233 30 320 4567'
  })) : mockPortfolios;

  // Handlers for Registrar Actions
  const handleApproveApp = async (id, newStatus) => {
    try {
      await api.admissions.updateStatus(id, newStatus);
      const appRes = await api.admissions.getAll();
      setApplications(appRes.applications || []);
      alert(`Application status updated to: ${newStatus}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.users.updateRole(userId, newRole);
      const res = await api.users.getAll();
      setUsersList(res.users || []);
      alert('User role updated successfully!');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStatusChange = async (userId, isActive) => {
    try {
      await api.users.updateStatus(userId, isActive);
      const res = await api.users.getAll();
      setUsersList(res.users || []);
      alert('User status updated successfully!');
    } catch (err) {
      alert(err.message);
    }
  };

  // Handlers for Instructor Blog Actions
  const handleSavePost = async (postData) => {
    try {
      if (editingPost) {
        await api.posts.update(editingPost.id, postData);
        alert('Workshop news update updated successfully!');
      } else {
        await api.posts.create(postData);
        alert('Workshop news update created successfully!');
      }
      setShowPostForm(false);
      setEditingPost(null);
      const postsRes = await api.posts.getAll();
      setPostsList(postsRes.posts || []);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!confirm('Delete this workshop news update?')) return;
    try {
      await api.posts.delete(postId);
      const postsRes = await api.posts.getAll();
      setPostsList(postsRes.posts || []);
      alert('Post deleted successfully!');
    } catch (err) {
      alert(err.message);
    }
  };

  // Handlers for Employer Actions
  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      if (newJob.id) {
        await api.jobs.update(newJob.id, newJob);
        alert('Job opening updated successfully!');
      } else {
        await api.jobs.create(newJob);
        alert('Job opening posted successfully!');
      }
      const jobRes = await api.jobs.getAll();
      setJobs(jobRes.jobs || []);
      setNewJob({ title: '', company: '', location: '', salary: '', type: 'Full-Time', description: '' });
      setActiveTab('manage-jobs');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRequestBlogWriter = async () => {
    try {
      await api.tickets.create({
        name: user.name,
        issue: `Request to enable Blog Writer access for student: ${user.name} (${user.email}). Please change role to 'author'.`,
        category: 'IT Support',
        priority: 'Low'
      });
      setHasRequestedBlog(true);
      alert('Your signup request has been submitted to the TTI registrar! We will notify you once approved.');
    } catch (err) {
      alert('Request failed: ' + err.message);
    }
  };

  // Handlers for Student/Graduate Actions
  const handleApplyJob = async (jobId) => {
    try {
      await api.jobs.apply(jobId, { resume_url: cvFile ? cvFile.name : '' });
      setAppliedJobs(prev => [...prev, jobId]);
      alert('Application submitted successfully!');
    } catch (err) {
      alert(err.message);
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
      alert('CV file uploaded and saved to student portfolio.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdatePortfolio = async (trade, bio, skillsStr) => {
    try {
      const skills = skillsStr.split(',').map(s => s.trim());
      await api.portfolios.updateMy({ trade, bio, skills });
      const portRes = await api.portfolios.getMy();
      setMyPortfolio(portRes.portfolio);
      alert('Portfolio details updated!');
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-955 text-slate-800 dark:text-slate-100 transition-colors duration-300 flex flex-col lg:flex-row">
      
      {/* 1. Sidebar Nav */}
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-300 p-6 flex flex-col justify-between border-r border-slate-800 shrink-0">
        <div className="space-y-8">
          <div className="flex items-center space-x-3 text-white">
            <div className="bg-primary-600 p-1.5 rounded-xl">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight">TTI Ecosystem</span>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-2xl border border-slate-850">
            <img src={user.avatar} alt={user.name} className="h-10 w-10 rounded-full border border-primary-500/20" />
            <div className="min-w-0">
              <p className="font-bold text-white text-xs truncate uppercase tracking-wider">{user.name}</p>
              <p className="text-[10px] text-primary-400 font-semibold truncate">{ROLE_LABELS[role] || role}</p>
            </div>
          </div>

          <nav className="flex flex-col space-y-1 text-xs font-bold uppercase tracking-wider">
            {/* Registrar Sidebar Links */}
            {isRegistrar && (
              <>
                <button onClick={() => { setActiveTab('overview'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Overview</button>
                <button onClick={() => { setActiveTab('admissions'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'admissions' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Admissions ({applications.length})</button>
                <button onClick={() => { setActiveTab('users'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'users' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Student Accounts</button>
              </>
            )}

            {/* Staff Sidebar Links */}
            {isStaff && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Overview</button>
                <button onClick={() => setActiveTab('crm')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'crm' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>CRM Leads ({crmLeads.length})</button>
                <button onClick={() => setActiveTab('helpdesk')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'helpdesk' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Tickets ({tickets.filter(t => t.status === 'Open').length})</button>
              </>
            )}

            {/* Instructor Sidebar Links */}
            {isInstructor && (
              <>
                <button onClick={() => { setActiveTab('overview'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Workshop Teams</button>
                <button onClick={() => { setActiveTab('workshop-posts'); setShowPostForm(false); }} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'workshop-posts' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>News Manager</button>
              </>
            )}

            {/* Student Sidebar Links */}
            {isStudent && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>My Application & Grades</button>
                <button onClick={() => setActiveTab('curriculum')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'curriculum' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Syllabus & Curriculum</button>
                <button onClick={() => setActiveTab('report-cards')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'report-cards' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>My Report Cards</button>
              </>
            )}

            {/* Graduate Sidebar Links */}
            {isGraduate && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Overview</button>
                <button onClick={() => setActiveTab('jobboard')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'jobboard' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Graduate Job Board</button>
                <button onClick={() => setActiveTab('portfolio-setup')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'portfolio-setup' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Portfolio & CV Setup</button>
              </>
            )}

            {/* Parent Sidebar Links */}
            {isParent && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Student Progress</button>
                <button onClick={() => setActiveTab('report-cards')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'report-cards' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Report Cards</button>
                <button onClick={() => setActiveTab('billing')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'billing' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Tuition Ledger</button>
              </>
            )}

            {/* Employer Sidebar Links */}
            {isEmployer && (
              <>
                <button onClick={() => setActiveTab('overview')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'overview' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Search Graduates</button>
                <button onClick={() => setActiveTab('postjob')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'postjob' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>{newJob.id ? 'Edit Job Opening' : 'Post Job Opening'}</button>
                <button onClick={() => setActiveTab('manage-jobs')} className={`text-left px-3 py-3 rounded-xl ${activeTab === 'manage-jobs' ? 'bg-primary-700 text-white' : 'hover:bg-slate-855'}`}>Manage Job Postings</button>
              </>
            )}
          </nav>
        </div>

        <button
          onClick={() => { logout(); navigate('/'); }}
          className="text-left px-3 py-3 text-red-400 hover:text-red-350 font-bold text-xs uppercase tracking-wider mt-10 hover:bg-red-950/20 rounded-xl"
        >
          Exit Dashboard
        </button>
      </aside>

      {/* 2. Main Content Frame */}
      <main className="flex-grow p-6 sm:p-10 space-y-10 max-h-screen overflow-y-auto">
        
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white uppercase tracking-tight">
              {ROLE_LABELS[role] || role} Portal
            </h1>
            <p className="text-xs text-slate-400 font-medium">Logged in as {user.name} · Tema Technical Institute</p>
          </div>
          <div className="text-[10px] bg-slate-200 dark:bg-slate-805 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold shadow-sm text-slate-650 dark:text-slate-350">
            Ref ID: {user.id}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* REGISTRAR DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isRegistrar && activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-450 font-semibold uppercase tracking-wider">Tuition Revenue</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">GHS 84,250</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 p-2.5 rounded-xl"><TrendingUp className="h-5 w-5" /></div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">Admissions Applications</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{applications.length}</p>
                </div>
                <div className="bg-primary-50 dark:bg-primary-950/30 text-primary-600 dark:text-primary-400 p-2.5 rounded-xl"><FileText className="h-5 w-5" /></div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">Student Accounts</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {usersList.filter(u => ['Student', 'Graduate', 'PastStudent'].includes(u.role)).length || 8}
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
                      <tr key={app.id} className="border-b border-slate-100 dark:border-slate-850">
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
                    <tr key={app.id} className="border-b border-slate-100 dark:border-slate-850">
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

        {isRegistrar && activeTab === 'users' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Student & User Accounts Manager</h2>
              {loadingDb && <span className="text-xs text-slate-450 animate-pulse">Syncing...</span>}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-455 font-bold uppercase tracking-wider">
                    <th className="py-3">Profile Info</th>
                    <th className="py-3">Email Address</th>
                    <th className="py-3">Assigned Role</th>
                    <th className="py-3">Access Status</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u.id} className="border-b border-slate-100 dark:border-slate-850">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <img src={u.avatar} alt={u.name} className="h-8 w-8 rounded-full bg-slate-50 border border-slate-150" />
                          <span className="font-bold text-slate-900 dark:text-white">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-4 text-slate-500 font-semibold">{u.email}</td>
                      <td className="py-4">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="text-[11px] font-semibold px-2 py-1 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-855 rounded-lg text-slate-700 dark:text-slate-300"
                        >
                          {Object.entries(ROLE_LABELS).map(([val, label]) => (
                            <option key={val} value={val}>{label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4">
                        <button
                          onClick={() => handleStatusChange(u.id, u.is_active ? 0 : 1)}
                          className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase transition-colors ${u.is_active ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}
                        >
                          {u.is_active ? 'Active' : 'Suspended'}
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
        {/* STAFF DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isStaff && activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">CRM Trade Leads</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{crmLeads.length}</p>
                </div>
                <div className="bg-primary-50 dark:bg-primary-955 text-primary-650 p-2.5 rounded-xl"><Users className="h-5 w-5" /></div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-455 font-semibold uppercase tracking-wider">Support Tickets</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{tickets.length}</p>
                </div>
                <div className="bg-amber-50 dark:bg-amber-955 text-amber-655 p-2.5 rounded-xl"><Clipboard className="h-5 w-5" /></div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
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
                    <tr key={lead.id} className="border-b border-slate-100 dark:border-slate-850">
                      <td className="py-4">
                        <p className="font-bold text-slate-900 dark:text-white">{lead.name}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">{lead.company}</p>
                      </td>
                      <td className="py-4 text-slate-500 font-semibold">{lead.email}</td>
                      <td className="py-4 text-slate-500 font-semibold">{lead.phone}</td>
                      <td className="py-4 text-slate-400 font-semibold">{lead.source}</td>
                      <td className="py-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${lead.status === 'Hot Lead' ? 'bg-red-50 text-red-600 dark:bg-red-950/20' : lead.status === 'Contacted' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20' : 'bg-slate-100 text-slate-650 dark:bg-slate-800'}`}>{lead.status}</span>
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
                    <tr key={tkt.id} className="border-b border-slate-100 dark:border-slate-850">
                      <td className="py-4 font-bold text-primary-750 dark:text-primary-400">{tkt.id}</td>
                      <td className="py-4 font-bold text-slate-900 dark:text-white">{tkt.name}</td>
                      <td className="py-4 text-slate-500 max-w-[200px] truncate leading-normal">{tkt.issue}</td>
                      <td className="py-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${tkt.priority === 'High' ? 'bg-red-100 text-red-705' : 'bg-slate-100 text-slate-600'}`}>{tkt.priority}</span>
                      </td>
                      <td className="py-4 text-slate-400 font-semibold">{tkt.date}</td>
                      <td className="py-4">
                        <button
                          onClick={() => {
                            setTickets(prev => prev.map(t => t.id === tkt.id ? { ...t, status: t.status === 'Open' ? 'Resolved' : 'Open' } : t));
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
        {isInstructor && activeTab === 'overview' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Supervised Workshop student Teams</h2>
            <div className="p-4 bg-primary-50 dark:bg-primary-955 border border-primary-250/30 rounded-2xl flex items-start space-x-3 text-xs leading-relaxed text-slate-500">
              <Clipboard className="h-5 w-5 text-primary-600 shrink-0" />
              <div>
                <span className="font-bold text-slate-800 dark:text-white">Active Electrical Installation Teams</span>
                <p className="text-[10px] text-slate-400 mt-1">
                  Instructors manage student trade tracks, supervise practical projects (e.g. library solar project), and verify grades/attendance records.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-150 dark:border-slate-800 p-4 rounded-2xl space-y-2">
                <h4 className="font-bold text-sm text-slate-800 dark:text-white">Team A (Solar Wiremen)</h4>
                <p className="text-xs text-slate-500">8 Senior Students · 10KW solar grid project installation</p>
                <span className="inline-block bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded">Completed</span>
              </div>
              <div className="border border-slate-150 dark:border-slate-800 p-4 rounded-2xl space-y-2">
                <h4 className="font-bold text-sm text-slate-800 dark:text-white">Team B (Residential Apprentice)</h4>
                <p className="text-xs text-slate-500">6 Undergrad Students · Library lighting cabling rewiring</p>
                <span className="inline-block bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded">In Progress</span>
              </div>
            </div>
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
              <PostForm
                post={editingPost}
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
        {isStudent && activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              {/* Admissions Tracker */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">My Admissions Tracker</h3>
                {myApplication && (
                  <div className="p-3 bg-primary-50 dark:bg-primary-950/20 text-primary-750 dark:text-primary-400 rounded-xl text-xs font-semibold">
                    Current Portal Status: <span className="uppercase font-bold text-primary-700 dark:text-primary-300">{myApplication.status}</span>
                  </div>
                )}
                <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                  <div className="relative flex items-start space-x-4">
                    <div className="absolute left-[-22px] top-1 h-3.5 w-3.5 rounded-full bg-emerald-500 border-4 border-white dark:border-slate-900"></div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white text-xs">Application Submitted</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Documents successfully uploaded and verified in the registrar portal.</p>
                    </div>
                  </div>
                  <div className="relative flex items-start space-x-4">
                    <div className="absolute left-[-22px] top-1 h-3.5 w-3.5 rounded-full bg-emerald-500 border-4 border-white dark:border-slate-900"></div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white text-xs">Interview Completed</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Academic placement interview with trade instructors completed.</p>
                    </div>
                  </div>
                  <div className="relative flex items-start space-x-4">
                    <div className="absolute left-[-22px] top-1 h-3.5 w-3.5 rounded-full bg-primary-600 border-4 border-white dark:border-slate-900"></div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white text-xs">Admission Granted (Enrolled)</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Welcome letter and fee invoices generated.</p>
                      <button className="bg-primary-50 text-primary-700 font-bold px-3 py-1.5 rounded-lg text-[10px] mt-2 border border-primary-200 hover:bg-primary-100 transition-colors dark:bg-primary-950/20 dark:text-primary-400 dark:border-primary-900">
                        Download TTI Acceptance Letter (PDF)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Academic Grades</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-505">Workshop Attendance</span>
                    <span className="font-bold text-emerald-650">96.5%</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-505">Practical Projects</span>
                    <span className="font-bold text-primary-650">Grade A</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-505">Theory Exams</span>
                    <span className="font-bold text-slate-705">Grade B+</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">TTI Blog Publishing</h3>
                <p className="text-xs text-slate-500 leading-normal">
                  Want to showcase your workshop projects, practical welding designs, or fashion runway models on the official TTI blog?
                </p>
                {hasRequestedBlog ? (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs font-bold text-center">
                    Request Pending Approval
                  </div>
                ) : (
                  <button
                    onClick={handleRequestBlogWriter}
                    className="w-full bg-primary-700 text-white font-bold py-2 rounded-xl text-xs uppercase tracking-wider hover:bg-primary-600 transition-colors shadow-sm"
                  >
                    Request Author Access
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {isStudent && activeTab === 'curriculum' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Electrical Installation & Systems Syllabus</h2>
            <div className="space-y-4 text-xs">
              <div className="border-b border-slate-100 dark:border-slate-850 pb-3">
                <p className="font-bold text-primary-750 dark:text-primary-400">Year 1 Curriculum</p>
                <p className="text-slate-500 mt-1">Basic Electronics, Electrical Safety & Regulations, principles of DC and AC circuits.</p>
              </div>
              <div className="border-b border-slate-100 dark:border-slate-850 pb-3">
                <p className="font-bold text-primary-750 dark:text-primary-400">Year 2 Curriculum</p>
                <p className="text-slate-500 mt-1">Domestic & Commercial wiring systems, Testing & Commissioning installations, Solar PV energy setups.</p>
              </div>
              <div className="pt-1">
                <p className="font-bold text-primary-750 dark:text-primary-400">Year 3 Curriculum</p>
                <p className="text-slate-500 mt-1">Industrial controls, electrical machines maintenance, and CTVET trade final project supervision.</p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* GRADUATE / PAST STUDENT DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isGraduate && activeTab === 'overview' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Graduation Status & Verification</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-150 dark:border-slate-800 p-4 rounded-xl space-y-1.5">
                <p className="text-xs text-slate-400 font-semibold uppercase">Graduation Status</p>
                <p className="font-bold text-slate-900 dark:text-white text-base">Graduated (Class of 2025)</p>
                <span className="inline-block bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded">Verified Alumni</span>
              </div>
              <div className="border border-slate-150 dark:border-slate-800 p-4 rounded-xl space-y-1.5">
                <p className="text-xs text-slate-400 font-semibold uppercase">Active Industry Placement</p>
                <p className="font-bold text-slate-900 dark:text-white text-base">Woodin Ghana Couture Intern</p>
                <span className="inline-block bg-indigo-50 text-indigo-705 dark:bg-indigo-950/20 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded">Active Contract</span>
              </div>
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
        {isParent && activeTab === 'overview' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Ward Academic Progress</h2>
            <div className="p-4 bg-primary-50 dark:bg-primary-955 border border-primary-250/30 rounded-2xl flex items-start space-x-3 text-xs leading-relaxed text-slate-500">
              <Clipboard className="h-5 w-5 text-primary-600 shrink-0" />
              <div>
                <span className="font-bold text-slate-805 dark:text-white">Francis Kwame Boadu (Electrical Installation track)</span>
                <p className="text-[10px] text-slate-400 mt-1">
                  Attendance is logged at 96% with Grade A average in practical workshop tasks. Ward has successfully cleared all technical safety drills.
                </p>
              </div>
            </div>

            <div className="border border-slate-100 dark:border-slate-850 p-4 rounded-xl flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-805 dark:text-white">Tuition Financial Ledger Status</p>
                <p className="text-[10px] text-slate-450 mt-0.5">No outstanding balances for the current academic term.</p>
              </div>
              <span className="bg-emerald-50 text-emerald-705 px-2 py-0.5 rounded font-bold uppercase text-[9px]">Fully Cleared</span>
            </div>
          </div>
        )}

        {isParent && activeTab === 'billing' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Tuition & Invoicing Statement</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3">Invoice Ref</th>
                    <th className="py-3">Details</th>
                    <th className="py-3">Amount</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100 dark:border-slate-850">
                    <td className="py-4 font-bold text-primary-750 dark:text-primary-400">TTI-INV-2026-001</td>
                    <td className="py-4 text-slate-500 font-semibold">Year 2 Term 2 Tuition Fees</td>
                    <td className="py-4 font-extrabold">GHS 1,950</td>
                    <td className="py-4"><span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-extrabold uppercase text-[9px]">Paid</span></td>
                  </tr>
                  <tr className="border-b border-slate-100 dark:border-slate-850">
                    <td className="py-4 font-bold text-primary-750 dark:text-primary-400">TTI-INV-2026-002</td>
                    <td className="py-4 text-slate-500 font-semibold">Practical Workshop Materials Levy</td>
                    <td className="py-4 font-extrabold">GHS 300</td>
                    <td className="py-4"><span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-extrabold uppercase text-[9px]">Paid</span></td>
                  </tr>
                  <tr className="border-b border-slate-100 dark:border-slate-850">
                    <td className="py-4 font-bold text-primary-750 dark:text-primary-400">TTI-INV-2026-003</td>
                    <td className="py-4 text-slate-500 font-semibold">CTVET Exam Registration Levy</td>
                    <td className="py-4 font-extrabold">GHS 450</td>
                    <td className="py-4"><span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded font-extrabold uppercase text-[9px] dark:bg-amber-950/20">Pending</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* EMPLOYER DASHBOARD PANELS */}
        {/* ========================================================================= */}
        {isEmployer && activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Search Graduated Candidates</h2>
              <p className="text-xs text-slate-400">Find and review validated student portfolios ready for hiring.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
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
                    <a href={`mailto:${cand.email}`} className="flex items-center space-x-1 text-primary-750 dark:text-primary-400 font-bold hover:underline">
                      <Mail className="h-3.5 w-3.5" />
                      <span>Email Candidate</span>
                    </a>
                    <a href={`tel:${cand.phone}`} className="flex items-center space-x-1 text-slate-500 font-semibold hover:underline">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{cand.phone}</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isEmployer && activeTab === 'postjob' && (
          <div className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 sm:p-8 shadow-md">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Post a New Technical Job Opening</h2>
            
            <form onSubmit={handleCreateJob} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Job Title</label>
                  <input
                    type="text"
                    required
                    value={newJob.title}
                    onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                    placeholder="e.g. Apprentice Auto Mechanic"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={newJob.company}
                    onChange={(e) => setNewJob({ ...newJob, company: e.target.value })}
                    placeholder="e.g. Toyota Ghana"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Location</label>
                  <input
                    type="text"
                    required
                    value={newJob.location}
                    onChange={(e) => setNewJob({ ...newJob, location: e.target.value })}
                    placeholder="e.g. Tema Community 9"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Salary Range</label>
                  <input
                    type="text"
                    required
                    value={newJob.salary}
                    onChange={(e) => setNewJob({ ...newJob, salary: e.target.value })}
                    placeholder="GHS 3,000 - 4,000"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Job Type</label>
                  <select
                    value={newJob.type}
                    onChange={(e) => setNewJob({ ...newJob, type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none text-xs"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Job Details & Requirements</label>
                <textarea
                  required
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  rows={4}
                  placeholder="Detail job tasks, required certificates, and tools to be used..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                ></textarea>
              </div>

              <button
                type="submit"
                className="bg-primary-700 text-white hover:bg-primary-600 px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs shadow-md transition-all flex items-center space-x-1.5"
              >
                <Plus className="h-4 w-4" />
                <span>Publish Job Opening</span>
              </button>
            </form>
          </div>
        )}

        {(isStudent || isParent) && activeTab === 'report-cards' && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Semester Report Cards</h2>
            <p className="text-xs text-slate-400">Official academic and vocational grades issued by the Registrar office.</p>
            
            {reportCards.length === 0 ? (
              <p className="text-slate-500 text-xs">No report cards available yet.</p>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {reportCards.map((rc) => (
                  <div key={rc.id} className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-3">
                      <div>
                        <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{rc.semester}</h3>
                        <p className="text-xs text-slate-400">Issued on {new Date(rc.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Semester GPA</span>
                        <span className="text-xl font-extrabold text-primary-600 dark:text-primary-400">{rc.gpa}</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-xs text-center">
                      <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl">
                        <span className="text-slate-400 font-semibold block mb-1">Attendance</span>
                        <span className="font-bold text-slate-900 dark:text-white">{rc.attendance}</span>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl">
                        <span className="text-slate-400 font-semibold block mb-1">Practical Trade</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{rc.practical_grade}</span>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl">
                        <span className="text-slate-400 font-semibold block mb-1">Theory Exams</span>
                        <span className="font-bold text-primary-600 dark:text-primary-400">{rc.theory_grade}</span>
                      </div>
                    </div>
                    
                    {rc.comments && (
                      <div className="p-3.5 bg-slate-50 dark:bg-slate-955 rounded-xl border border-slate-100 dark:border-slate-850 text-xs">
                        <span className="font-bold block text-slate-800 dark:text-slate-300">Instructor Comments:</span>
                        <p className="text-slate-500 mt-1 italic">"{rc.comments}"</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isEmployer && activeTab === 'manage-jobs' && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Your Posted Job Openings</h2>
            <div className="space-y-4">
              {jobs.map((j) => (
                <div key={j.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-extrabold uppercase bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400 px-2.5 py-0.5 rounded-full">{j.type}</span>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{j.title}</h3>
                    <p className="text-xs text-slate-500">{j.company} · {j.location}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setNewJob({
                          title: j.title,
                          company: j.company,
                          location: j.location,
                          salary: j.salary,
                          type: j.type,
                          description: j.description,
                          requirements: Array.isArray(j.requirements) ? j.requirements.join(', ') : (j.requirements || ''),
                          id: j.id
                        });
                        setActiveTab('postjob');
                      }}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500"
                      title="Edit Job"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm('Delete this job post?')) return;
                        await api.jobs.delete(j.id);
                        const jobRes = await api.jobs.getAll();
                        setJobs(jobRes.jobs || []);
                        alert('Job post deleted successfully!');
                      }}
                      className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 rounded-lg"
                      title="Delete Job"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

    </div>
  );
}
