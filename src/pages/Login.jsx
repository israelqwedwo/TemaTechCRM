import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <div className="max-w-md w-full glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 p-8 shadow-xl bg-white dark:bg-slate-900 space-y-6">
        <div className="text-center space-y-3">
          <div className="bg-primary-700 text-white p-3 rounded-2xl w-fit mx-auto shadow-md">
            <LayoutDashboard className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Sign in to TTI Ecosystem</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Access your vocational studies and services portal.</p>
          </div>
        </div>

        <div className="p-3 bg-primary-50 dark:bg-primary-950/35 border border-primary-100 dark:border-primary-900/60 rounded-2xl text-xs text-slate-500 space-y-1">
          <p className="font-semibold text-primary-700 dark:text-primary-400">TTI Demo accounts (pw: prefix + 123, e.g. student123):</p>
          <p className="grid grid-cols-2 gap-1 mt-1 text-[10px]">
            <span>Admin: admin@cms.local</span>
            <span>Principal: principal@tti.edu.gh</span>
            <span>Registrar: registrar@tti.edu.gh</span>
            <span>Instructor: instructor@tti.edu.gh</span>
            <span>Student: student@tti.edu.gh</span>
            <span>Graduate: graduate@tti.edu.gh</span>
            <span>Recruiter: recruiter@tti.edu.gh</span>
            <span>Parent: parent@tti.edu.gh</span>
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs sm:text-sm">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@tti.edu.gh"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/30"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/30"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-700 text-white hover:bg-primary-600 disabled:bg-primary-500 py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs shadow-lg shadow-primary-700/10 transition-all flex items-center justify-center space-x-2"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-4 text-center">
          <p className="text-xs text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-bold text-primary-700 hover:underline">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
