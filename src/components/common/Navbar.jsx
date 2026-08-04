import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, Menu, X, User, LogOut, ChevronDown, LayoutDashboard } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, logout, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/');
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Courses', path: '/courses' },
    { name: 'Portfolios', path: '/portfolios' },
    { name: 'Projects', path: '/projects' },
    { name: 'Admissions', path: '/admissions' },
    { name: 'Employer', path: '/employer' },
    { name: 'News', path: '/blog' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <nav className="sticky top-0 z-50 glass border-b border-slate-200/50 dark:border-slate-800/50 backdrop-blur-md transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="bg-primary-700 text-white p-2 rounded-xl transition-all duration-300 group-hover:scale-105 group-hover:bg-primary-600 shadow-md shadow-primary-700/20">
              <LayoutDashboard className="h-6 sm:h-7 w-6 sm:w-7" />
            </div>
            <div>
              <span className="font-extrabold text-xl sm:text-2xl tracking-tight text-primary-700 dark:text-primary-400">
                Tema Tech
              </span>
              <span className="hidden sm:inline-block ml-1.5 font-semibold text-xs tracking-wide uppercase text-slate-500 dark:text-slate-400">
                Institute
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center space-x-6">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className="font-medium text-sm text-slate-600 hover:text-primary-700 dark:text-slate-300 dark:hover:text-primary-400 transition-colors duration-200"
              >
                {link.name}
              </Link>
            ))}

            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl text-slate-600 hover:text-primary-700 dark:text-slate-300 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200"
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center space-x-2 p-1.5 pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200"
                >
                  <img src={user.avatar} alt={user.name} className="h-8 w-8 rounded-full border border-primary-700/10" />
                  <span className="font-semibold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    {user.name}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-xl py-2 px-1 text-sm text-slate-700 dark:text-slate-300">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="font-semibold truncate text-slate-800 dark:text-slate-100">{user.name}</p>
                      <p className="text-xs text-primary-700 dark:text-primary-400 font-medium">{user.roleLabel || user.role}</p>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center space-x-2 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-150 mt-1 font-medium"
                    >
                      <User className="h-4 w-4" />
                      <span>Dashboard</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center space-x-2 px-3 py-2.5 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors duration-150 font-medium"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link to="/login" className="font-semibold text-sm text-primary-700 dark:text-primary-400 hover:text-primary-800 px-4 py-2">
                  Sign In
                </Link>
                <Link to="/register" className="font-semibold text-sm bg-primary-700 text-white hover:bg-primary-600 px-4 py-2.5 rounded-xl shadow-lg shadow-primary-700/10 transition-all">
                  Register
                </Link>
              </div>
            )}
          </div>

          <div className="md:hidden flex items-center space-x-2">
            <button onClick={toggleTheme} className="p-2 rounded-xl text-slate-600 dark:text-slate-300">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button onClick={() => setIsOpen(!isOpen)} className="inline-flex items-center justify-center p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden glass border-b border-slate-200/50 dark:border-slate-800/50 px-4 pt-2 pb-6 space-y-2">
          {navLinks.map((link) => (
            <Link key={link.name} to={link.path} onClick={() => setIsOpen(false)} className="block px-3 py-2.5 rounded-xl font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
              {link.name}
            </Link>
          ))}
          <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-4 mt-2">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-3 px-3 py-2">
                  <img src={user.avatar} alt={user.name} className="h-10 w-10 rounded-full" />
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{user.name}</p>
                    <p className="text-xs text-primary-700 dark:text-primary-400 font-medium">{user.roleLabel || user.role}</p>
                  </div>
                </div>
                <Link to="/dashboard" onClick={() => setIsOpen(false)} className="block px-3 py-2.5 rounded-xl font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                  Dashboard
                </Link>
                <button onClick={handleLogout} className="w-full text-left block px-3 py-2.5 rounded-xl font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
                  Log Out
                </button>
              </div>
            ) : (
              <div className="flex flex-col space-y-2 px-3">
                <Link to="/login" onClick={() => setIsOpen(false)} className="w-full text-center font-semibold text-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 py-2.5 rounded-xl">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setIsOpen(false)} className="w-full text-center font-semibold text-sm bg-primary-700 text-white py-2.5 rounded-xl shadow-lg">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
