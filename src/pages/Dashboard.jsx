import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, ROLES, ROLE_LABELS } from '../services/api';
import AdminDashboard from './AdminDashboard';
import CustomerDashboard from './CustomerDashboard';
import Avatar from '../components/common/Avatar';
import {
  LayoutDashboard, FileText, Users, Settings, MessageSquare, FolderOpen,
  Plus, Edit, Trash2, Check, X, Eye, Clock, Send, Shield, PenTool, BookOpen,
  RefreshCw
} from 'lucide-react';

const STATUS_COLORS = {
  published: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
  approved: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
};

function StatCard({ label, value, icon: Icon, color = 'primary' }) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{value}</p>
        </div>
        <div className="p-3 rounded-xl bg-primary-50 ring-1 ring-inset ring-primary-100">
          <Icon className="h-5 w-5 text-primary-600" />
        </div>
      </div>
    </div>
  );
}

function PostForm({ post, categories, onSave, onCancel, role }) {
  const [form, setForm] = useState({
    title: post?.title || '',
    content: post?.content || '',
    excerpt: post?.excerpt || '',
    category_id: post?.category_id || '',
    status: post?.status || 'draft',
    featured_image: post?.featured_image || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...form, category_id: form.category_id || null });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
            },
            body: JSON.stringify({
              name: file.name,
              type: file.type,
              data: reader.result
            })
          });
          const data = await res.json();
          if (res.ok) {
            setForm(prev => ({ ...prev, featured_image: data.url }));
            alert('Image uploaded successfully!');
          } else {
            alert(data.error || 'Upload failed');
          }
        } catch (err) {
          alert('Upload failed: ' + err.message);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      alert('Failed to read file: ' + err.message);
    }
  };

  const statusOptions = role === ROLES.AUTHOR
    ? ['draft', 'pending']
    : ['draft', 'pending', 'published'];

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
      <h3 className="font-bold text-lg">{post ? 'Edit Post' : 'New Post'}</h3>
      <input
        type="text"
        placeholder="Title"
        required
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
      />
      
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-400">Featured Image</label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Featured Image URL (e.g. https://images.unsplash.com/...)"
            value={form.featured_image}
            onChange={(e) => setForm({ ...form, featured_image: e.target.value })}
            className="flex-grow px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
          />
          <div className="relative overflow-hidden bg-slate-850 hover:bg-slate-800 border border-slate-250 dark:border-slate-800 px-4 py-2 rounded-xl text-xs font-bold uppercase flex items-center cursor-pointer shrink-0">
            <span>Upload</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </div>
        </div>
      </div>

      <textarea
        placeholder="Excerpt"
        value={form.excerpt}
        onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
        rows={2}
        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
      />
      <textarea
        placeholder="Content (HTML supported)"
        required
        value={form.content}
        onChange={(e) => setForm({ ...form, content: e.target.value })}
        rows={8}
        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-mono"
      />
      <div className="grid grid-cols-2 gap-4">
        <select
          value={form.category_id}
          onChange={(e) => setForm({ ...form, category_id: e.target.value })}
          className="px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
        >
          <option value="">No category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
          className="px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
        >
          {statusOptions.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>
      <div className="flex gap-3">
        <button type="submit" className="px-5 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase">
          {post ? 'Update' : 'Create'}
        </button>
        <button type="button" onClick={onCancel} className="px-5 py-2.5 bg-slate-200 dark:bg-slate-800 rounded-xl text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
          Cancel
        </button>
      </div>
    </form>
  );
}

function PageForm({ page, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: page?.title || '',
    slug: page?.slug || '',
    content: page?.content || '',
    status: page?.status || 'draft',
    layout: page?.layout || 'standard',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
            },
            body: JSON.stringify({
              name: file.name,
              type: file.type,
              data: reader.result
            })
          });
          const data = await res.json();
          if (res.ok) {
            setForm(prev => ({
              ...prev,
              content: prev.content + `\n<img src="${data.url}" alt="${file.name}" class="w-full rounded-xl my-6" />\n`
            }));
            alert('Image uploaded and inserted into page content!');
          } else {
            alert(data.error || 'Upload failed');
          }
        } catch (err) {
          alert('Upload failed: ' + err.message);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      alert('Failed to read file: ' + err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
      <h3 className="font-bold text-lg">{page ? 'Edit Page' : 'New Page'}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="Title"
          required
          value={form.title}
          onChange={(e) => {
            const t = e.target.value;
            const s = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            setForm({ ...form, title: t, slug: page ? form.slug : s });
          }}
          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
        />
        <input
          type="text"
          placeholder="Slug"
          required
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
        />
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label className="text-xs font-semibold text-slate-400">Content (HTML supported)</label>
          <div className="relative overflow-hidden bg-slate-850 hover:bg-slate-800 border border-slate-250 dark:border-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold uppercase flex items-center cursor-pointer shrink-0">
            <span>Insert Image</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </div>
        </div>
        <textarea
          placeholder="Write your page content here..."
          required
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          rows={10}
          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-mono"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">Layout Template</label>
          <select
            value={form.layout}
            onChange={(e) => setForm({ ...form, layout: e.target.value })}
            className="px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm w-full"
          >
            <option value="standard">Standard Content Layout</option>
            <option value="landing">Full Width Landing Layout</option>
            <option value="contact">Contact Helpdesk Layout</option>
            <option value="custom">Minimalist Custom Layout</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="px-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-sm w-full"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" className="px-5 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase">
          {page ? 'Update Page' : 'Create Page'}
        </button>
        <button type="button" onClick={onCancel} className="px-5 py-2.5 bg-slate-200 dark:bg-slate-800 rounded-xl text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user?.role;

  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [posts, setPosts] = useState([]);
  const [pages, setPages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [trashedUsers, setTrashedUsers] = useState([]);
  const [viewTrash, setViewTrash] = useState(false);
  const [pendingComments, setPendingComments] = useState([]);
  const [myComments, setMyComments] = useState([]);
  const [editingPost, setEditingPost] = useState(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingPage, setEditingPage] = useState(null);
  const [showPageForm, setShowPageForm] = useState(false);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const isPrincipal = role === ROLES.PRINCIPAL || role === 'Principal';
  const isEditor = role === ROLES.EDITOR;
  const isAuthor = role === ROLES.AUTHOR;
  const isModerator = role === ROLES.MODERATOR;
  const isSubscriber = role === ROLES.SUBSCRIBER;
  const canManageContent = isSuperAdmin || isPrincipal || isEditor;
  const canWritePosts = canManageContent || isAuthor;

  const loadData = useCallback(async () => {
    try {
      const dash = await api.dashboard.get();
      setDashboardData(dash);
      setSettings(dash.settings || {});

      if (canWritePosts || isModerator || isSubscriber) {
        const { posts: p } = await api.posts.getAll();
        setPosts(p);
      }

      if (canWritePosts) {
        const { categories: c } = await api.categories.getAll();
        setCategories(c);
      }

      if (canManageContent) {
        const { pages: pg } = await api.pages.getAll();
        setPages(pg);
      }

      if (isSuperAdmin || isPrincipal) {
        const { users: u } = await api.users.getAll();
        setUsers(u);
        const { users: tu } = await api.users.getTrash();
        setTrashedUsers(tu || []);
      }

      if (isModerator || isEditor || isSuperAdmin || isPrincipal) {
        const { comments } = await api.comments.getPending();
        setPendingComments(comments);
      }

      if (isSubscriber) {
        const { comments } = await api.comments.getMine();
        setMyComments(comments);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [canManageContent, canWritePosts, isEditor, isModerator, isSubscriber, isSuperAdmin, isPrincipal]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleSavePost = async (data) => {
    if (editingPost) {
      await api.posts.update(editingPost.id, data);
    } else {
      await api.posts.create(data);
    }
    setShowPostForm(false);
    setEditingPost(null);
    loadData();
  };

  const handleDeletePost = async (id) => {
    if (!confirm('Delete this post?')) return;
    await api.posts.delete(id);
    loadData();
  };

  const handleSavePage = async (data) => {
    if (editingPage) {
      await api.pages.update(editingPage.id, data);
    } else {
      await api.pages.create(data);
    }
    setShowPageForm(false);
    setEditingPage(null);
    loadData();
  };

  const handleDeletePage = async (id) => {
    if (!confirm('Delete this page?')) return;
    await api.pages.delete(id);
    loadData();
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Move this user to Trash?')) return;
    try {
      await api.users.delete(id);
      loadData();
      alert('User moved to trash bin.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePermanentDeleteUser = async (id) => {
    if (!confirm('Permanently delete this account? This cannot be undone.')) return;
    try { await api.users.permanentDelete(id); loadData(); alert('Account permanently deleted.'); } catch (err) { alert(err.message); }
  };

  const handleRestoreUser = async (id) => {
    try {
      await api.users.restore(id);
      loadData();
      alert('User restored successfully.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCommentAction = async (id, status) => {
    await api.comments.updateStatus(id, status);
    loadData();
  };

  const handleRoleChange = async (userId, newRole) => {
    await api.users.updateRole(userId, newRole);
    loadData();
  };

  const handleSaveSettings = async () => {
    await api.dashboard.updateSettings(settings);
    alert('Settings saved!');
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: 'all' },
    { id: 'posts', label: isAuthor ? 'My Posts' : 'Posts', icon: FileText, roles: [ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.AUTHOR, ROLES.PRINCIPAL, 'Principal'] },
    { id: 'pages', label: 'Pages', icon: BookOpen, roles: [ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL, 'Principal'] },
    { id: 'categories', label: 'Categories', icon: FolderOpen, roles: [ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL, 'Principal'] },
    { id: 'users', label: 'Users', icon: Users, roles: [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, 'Principal'] },
    { id: 'moderation', label: `Moderation (${pendingComments.length})`, icon: Shield, roles: [ROLES.SUPER_ADMIN, ROLES.MODERATOR, ROLES.EDITOR, ROLES.PRINCIPAL, 'Principal'] },
    { id: 'browse', label: 'Browse Content', icon: Eye, roles: [ROLES.SUBSCRIBER] },
    { id: 'comments', label: 'My Comments', icon: MessageSquare, roles: [ROLES.SUBSCRIBER] },
    { id: 'settings', label: 'Settings', icon: Settings, roles: [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, 'Principal'] },
  ];

  const visibleNav = navItems.filter((item) => {
    if (item.roles === 'all') return true;
    return item.roles.includes(role);
  });

  const stats = dashboardData?.stats || {};

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-sm text-slate-500 animate-pulse">Loading dashboard...</div>
      </div>
    );
  }

  // Conditionally render specialized dashboards based on role
  if (role === ROLES.SUBSCRIBER || role === 'subscriber' || role === ROLES.CUSTOMER || role === 'Customer') {
    return <CustomerDashboard />;
  }

  if ([
    ROLES.SUPER_ADMIN,
    ROLES.PRINCIPAL,
    ROLES.REGISTRAR,
    ROLES.STAFF,
    ROLES.INSTRUCTOR,
    ROLES.TEACHER,
    ROLES.STUDENT,
    ROLES.GRADUATE,
    ROLES.PAST_STUDENT,
    ROLES.PARENT,
    ROLES.EMPLOYER,
    'Principal',
    'Registrar',
    'Staff',
    'Instructor',
    'Teacher',
    'Student',
    'Graduate',
    'PastStudent',
    'Parent',
    'Employer'
  ].includes(role)) {
    return <AdminDashboard />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-300 p-6 flex flex-col border-r border-slate-800 shrink-0">
        <div className="space-y-8">
          <div className="flex items-center space-x-3 text-white">
            <div className="bg-primary-600 p-1.5 rounded-xl">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight">TTI Portal</span>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-2xl border border-slate-800">
            <Avatar src={user.avatar} name={user.name} className="h-10 w-10 rounded-full border border-primary-500/20" />
            <div className="min-w-0">
              <p className="font-bold text-white text-xs truncate">{user.name}</p>
              <p className="text-[10px] text-primary-400 font-semibold truncate">{ROLE_LABELS[role]}</p>
            </div>
          </div>

          <button onClick={() => navigate('/profile')} className="w-full text-left px-3 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold uppercase tracking-wider text-slate-200">My Profile</button>

          <nav className="flex flex-col space-y-1 text-xs font-bold uppercase tracking-wider">
            {visibleNav.map((item) => (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setShowPostForm(false); setEditingPost(null); }}
                className={`text-left px-3 py-3 rounded-xl flex items-center gap-2 ${activeTab === item.id ? 'bg-primary-700 text-white' : 'hover:bg-slate-800'}`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <button
          onClick={() => { logout(); navigate('/'); }}
          className="text-left px-3 py-3 text-red-400 hover:text-red-300 font-bold text-xs uppercase tracking-wider mt-10 hover:bg-red-950/20 rounded-xl"
        >
          Sign Out
        </button>
      </aside>

      <main className="flex-grow p-6 sm:p-10 space-y-8 max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {ROLE_LABELS[role]} Dashboard
            </h1>
            <p className="text-xs text-slate-400 font-medium mt-1">
              {(isSuperAdmin || isPrincipal) && 'Full TTI Portal control — users, academic news, and settings'}
              {isEditor && 'Manage all TTI posts, pages, and categories'}
              {isAuthor && 'Create and manage your own technical or workshop articles'}
              {isModerator && 'Review pending comments and community reviews'}
              {isSubscriber && 'Browse published TTI articles and manage your comments'}
            </p>
          </div>
          <Link to="/" className="text-xs bg-slate-200 dark:bg-slate-800 px-4 py-2 rounded-xl font-semibold hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors">
            View Site
          </Link>
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {isSuperAdmin && (
                <>
                  <StatCard label="Total Users" value={stats.users} icon={Users} />
                  <StatCard label="Total Posts" value={stats.posts} icon={FileText} />
                  <StatCard label="Published" value={stats.published_posts} icon={Check} />
                  <StatCard label="Pending Review" value={stats.pending_comments + stats.pending_posts} icon={Clock} />
                </>
              )}
              {isEditor && (
                <>
                  <StatCard label="All Posts" value={stats.posts} icon={FileText} />
                  <StatCard label="Published" value={stats.published_posts} icon={Check} />
                  <StatCard label="Drafts" value={stats.draft_posts} icon={Edit} />
                  <StatCard label="Pages" value={stats.pages} icon={BookOpen} />
                </>
              )}
              {isAuthor && (
                <>
                  <StatCard label="My Posts" value={stats.my_posts} icon={PenTool} />
                  <StatCard label="Published" value={stats.my_published} icon={Check} />
                  <StatCard label="Drafts" value={stats.my_drafts} icon={Edit} />
                  <StatCard label="Pending" value={stats.my_pending} icon={Clock} />
                </>
              )}
              {isModerator && (
                <>
                  <StatCard label="Pending Comments" value={stats.pending_comments} icon={MessageSquare} />
                  <StatCard label="Pending Posts" value={stats.pending_posts} icon={FileText} />
                  <StatCard label="Total Reviews" value={stats.pending_reviews} icon={Shield} />
                  <StatCard label="Published Posts" value={stats.published_posts} icon={Check} />
                </>
              )}
              {isSubscriber && (
                <>
                  <StatCard label="Available Posts" value={stats.available_posts} icon={BookOpen} />
                  <StatCard label="My Comments" value={stats.my_comments} icon={MessageSquare} />
                </>
              )}
            </div>

            {(canManageContent || isAuthor || isModerator) && dashboardData?.recentPosts?.length > 0 && (
              <div className="glass-card">
                <h3 className="font-bold text-sm uppercase tracking-wider text-slate-400 mb-4">Recent Posts</h3>
                <div className="space-y-3">
                  {dashboardData.recentPosts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                      <div>
                        <p className="font-semibold text-sm">{p.title}</p>
                        <p className="text-xs text-slate-400">by {p.author_name}</p>
                      </div>
                      <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-lg ${STATUS_COLORS[p.status]}`}>{p.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isSubscriber && posts.filter((p) => p.status === 'published').slice(0, 5).map((p) => (
              <Link key={p.id} to={`/blog/${p.slug}`} className="block glass-card hover:shadow-lg transition-shadow">
                <h3 className="font-bold">{p.title}</h3>
                <p className="text-sm text-slate-500 mt-1">{p.excerpt}</p>
              </Link>
            ))}
          </div>
        )}

        {/* POSTS */}
        {activeTab === 'posts' && canWritePosts && (
          <div className="space-y-6">
            {!showPostForm && (
              <button
                onClick={() => { setShowPostForm(true); setEditingPost(null); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase"
              >
                <Plus className="h-4 w-4" /> New Post
              </button>
            )}

            {showPostForm && (
              <PostForm
                post={editingPost}
                categories={categories}
                onSave={handleSavePost}
                onCancel={() => { setShowPostForm(false); setEditingPost(null); }}
                role={role}
              />
            )}

            <div className="space-y-3">
              {posts.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{p.title}</p>
                    <p className="text-xs text-slate-400">{p.author_name} · {p.category_name || 'Uncategorized'} · {new Date(p.updated_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-lg ${STATUS_COLORS[p.status]}`}>{p.status}</span>
                    {p.status === 'published' && (
                      <Link to={`/blog/${p.slug}`} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><Eye className="h-4 w-4" /></Link>
                    )}
                    <button onClick={() => { setEditingPost(p); setShowPostForm(true); }} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><Edit className="h-4 w-4" /></button>
                    <button onClick={() => handleDeletePost(p.id)} className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 rounded-lg"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PAGES */}
        {activeTab === 'pages' && canManageContent && (
          <div className="space-y-6">
            {!showPageForm && (
              <button
                onClick={() => { setShowPageForm(true); setEditingPage(null); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase"
              >
                <Plus className="h-4 w-4" /> New Page
              </button>
            )}

            {showPageForm && (
              <PageForm
                page={editingPage}
                onSave={handleSavePage}
                onCancel={() => { setShowPageForm(false); setEditingPage(null); }}
              />
            )}

            <div className="space-y-3">
              {pages.map((pg) => (
                <div key={pg.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{pg.title}</p>
                    <p className="text-xs text-slate-400">/{pg.slug} · layout: {pg.layout || 'standard'} · author: {pg.author_name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-lg ${STATUS_COLORS[pg.status] || 'bg-slate-100 text-slate-600'}`}>{pg.status}</span>
                    <Link to={`/page/${pg.slug}`} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><Eye className="h-4 w-4 text-slate-500" /></Link>
                    <button onClick={() => { setEditingPage(pg); setShowPageForm(true); }} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><Edit className="h-4 w-4 text-slate-500" /></button>
                    <button onClick={() => handleDeletePage(pg.id)} className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 rounded-lg"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CATEGORIES */}
        {activeTab === 'categories' && canManageContent && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.map((c) => (
              <div key={c.id} className="glass-card">
                <h3 className="font-bold">{c.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{c.slug}</p>
                <p className="text-sm text-slate-500 mt-2">{c.description}</p>
              </div>
            ))}
          </div>
        )}

        {/* USERS */}
        {activeTab === 'users' && (isSuperAdmin || isPrincipal) && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">User Accounts Directory</h3>
                <p className="text-xs text-slate-400 mt-0.5">Manage institutional portal roles and site credentials.</p>
              </div>
              <button
                onClick={() => setViewTrash(!viewTrash)}
                className={`flex items-center gap-1.5 px-4 py-2 border rounded-xl text-xs font-bold uppercase ${viewTrash ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-600' : 'bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'}`}
              >
                <Trash2 className="h-4 w-4" /> {viewTrash ? `Active Directory` : `View Trash Bin (${trashedUsers.length})`}
              </button>
            </div>

            {!viewTrash ? (
              <div className="space-y-3">
                {users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <img src={u.avatar} alt={u.name} className="h-10 w-10 rounded-full" />
                      <div>
                        <p className="font-semibold text-sm text-slate-900 dark:text-white">{u.name}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                        {u.approval_status === 'pending' && <p className="text-[10px] text-amber-600 font-bold uppercase mt-1">Pending approval · requested {ROLE_LABELS[u.requested_role] || u.requested_role || 'account access'}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-bold"
                      >
                        {Object.entries(ROLE_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>{label}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 rounded-lg shrink-0"
                        title="Trash User"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-red-500">Deleted Accounts (Trash Bin)</h4>
                {trashedUsers.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">No users in the trash bin.</p>
                ) : (
                  trashedUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-red-200/50 dark:border-red-900/30">
                      <div className="flex items-center gap-3">
                        <img src={u.avatar} alt={u.name} className="h-10 w-10 rounded-full opacity-60" />
                        <div>
                          <p className="font-semibold text-sm text-slate-600 dark:text-slate-400">{u.name}</p>
                          <p className="text-xs text-slate-400">{u.email} · <span className="font-bold">{ROLE_LABELS[u.role] || u.role}</span></p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRestoreUser(u.id)}
                        className="flex items-center gap-1 px-4 py-2 bg-slate-850 hover:bg-slate-800 text-white rounded-xl text-xs font-bold uppercase"
                      >
                        <RefreshCw className="h-3 w-3" /> Restore
                      </button>
                      {u.deleted_at && new Date(u.deleted_at).getTime() <= Date.now() - 30 * 24 * 60 * 60 * 1000 && (
                        <button onClick={() => handlePermanentDeleteUser(u.id)} className="flex items-center gap-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold uppercase">
                          <Trash2 className="h-3 w-3" /> Permanently Delete
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* MODERATION */}
        {activeTab === 'moderation' && (isModerator || isEditor || isSuperAdmin || isPrincipal) && (
          <div className="space-y-8">
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-400 mb-4">Pending Comments</h3>
              {pendingComments.length === 0 ? (
                <p className="text-sm text-slate-500">No pending comments.</p>
              ) : (
                <div className="space-y-3">
                  {pendingComments.map((c) => (
                    <div key={c.id} className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                      <p className="text-sm">{c.content}</p>
                      <p className="text-xs text-slate-400 mt-2">by {c.user_name} on "{c.post_title}"</p>
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => handleCommentAction(c.id, 'approved')} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold">
                          <Check className="h-3 w-3" /> Approve
                        </button>
                        <button onClick={() => handleCommentAction(c.id, 'rejected')} className="flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold">
                          <X className="h-3 w-3" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-400 mb-4">Pending Posts</h3>
              {posts.filter((p) => p.status === 'pending').length === 0 ? (
                <p className="text-sm text-slate-500">No pending posts.</p>
              ) : (
                <div className="space-y-3">
                  {posts.filter((p) => p.status === 'pending').map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                      <div>
                        <p className="font-semibold text-sm">{p.title}</p>
                        <p className="text-xs text-slate-400">by {p.author_name}</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={async () => { await api.posts.update(p.id, { ...p, status: 'published' }); loadData(); }} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold">Publish</button>
                        <button onClick={async () => { await api.posts.update(p.id, { ...p, status: 'draft' }); loadData(); }} className="px-3 py-1.5 bg-slate-600 text-white rounded-lg text-xs font-bold">Return to Draft</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUBSCRIBER BROWSE */}
        {activeTab === 'browse' && isSubscriber && (
          <div className="grid gap-4">
            {posts.filter((p) => p.status === 'published').map((p) => (
              <Link key={p.id} to={`/blog/${p.slug}`} className="glass-card hover:shadow-lg transition-shadow block">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold">{p.title}</h3>
                    <p className="text-sm text-slate-500 mt-1">{p.excerpt}</p>
                    <p className="text-xs text-slate-400 mt-2">{p.category_name} · {p.author_name}</p>
                  </div>
                  <Send className="h-4 w-4 text-primary-600 shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* SUBSCRIBER COMMENTS */}
        {activeTab === 'comments' && isSubscriber && (
          <div className="space-y-3">
            {myComments.length === 0 ? (
              <p className="text-sm text-slate-500">You haven't commented yet. Browse posts to leave comments.</p>
            ) : (
              myComments.map((c) => (
                <div key={c.id} className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <p className="text-sm">{c.content}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <p className="text-xs text-slate-400">on "{c.post_title}"</p>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg ${STATUS_COLORS[c.status]}`}>{c.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === 'settings' && (isSuperAdmin || isPrincipal) && (
          <div className="max-w-lg space-y-4">
            {['site_name', 'site_tagline', 'site_description'].map((key) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-500 mb-1 capitalize">{key.replace(/_/g, ' ')}</label>
                <input
                  type="text"
                  value={settings[key] || ''}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
                />
              </div>
            ))}
            <button onClick={handleSaveSettings} className="px-5 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase">
              Save Settings
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
