import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, User, LogOut, ChevronDown } from 'lucide-react';
import useSiteSettings from '../../hooks/useSiteSettings';
import { useAuth } from '../../context/AuthContext';

import Avatar from './Avatar';
export default function Navbar() {
  const settings = useSiteSettings();
  const { user, logout, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/');
  };

  const navLinks = [
    { name: 'Programmes', path: '/courses' },
    { name: 'Admissions', path: '/admissions' },
    { name: 'Shop', path: '/shop' },
    { name: 'Hire an artisan', path: '/hire' },
    { name: 'Contact', path: '/contact' },
  ];
  const exploreLinks = [
    { name: 'Our story', path: '/about' },
    { name: 'News', path: '/blog' },
    { name: 'Student projects', path: '/projects' },
    { name: 'Graduate portfolios', path: '/portfolios' },
    { name: 'For employers', path: '/employer' },
  ];
  const [exploreOpen, setExploreOpen] = useState(false);
  const overHero = location.pathname === '/' && !scrolled && !isOpen;
  const linkTone = overHero ? 'text-white/90 hover:text-white hover:bg-white/10' : 'text-slate-700 hover:text-primary-700 hover:bg-primary-50';
  useEffect(() => { setExploreOpen(false); setDropdownOpen(false); }, [location.pathname]);

  return (
    <nav className={`${location.pathname === '/' ? 'fixed inset-x-0' : 'sticky'} top-0 z-50 transition-all duration-300 ${overHero ? 'bg-transparent' : 'glass-light shadow-[0_10px_30px_-18px_rgba(18,15,51,.45)]'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Link to="/" className="flex items-center space-x-3 group">
            <span className="relative h-11 w-11 shrink-0 rounded-lg bg-white border border-slate-200 p-0.5 flex items-center justify-center overflow-hidden">
              <img src={settings.logo_url || '/brand/logo.png'} alt="Tema Technical Institute crest" className="h-full w-full object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; if (e.currentTarget.nextElementSibling) e.currentTarget.nextElementSibling.style.display = 'flex'; }} />
              <span aria-hidden="true" className="absolute inset-0 hidden items-center justify-center text-primary-800 font-black text-sm">TTI</span>
            </span>
            <div>
              <span className={`font-extrabold text-xl sm:text-2xl tracking-tight ${overHero ? 'text-white' : 'text-primary-800'}`}>
                Tema Tech
              </span>
              <span className={`hidden sm:inline-block ml-1.5 font-semibold text-xs tracking-wide ${overHero ? 'text-white/70' : 'text-slate-500'}`}>
                Institute
              </span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`font-medium text-sm px-3.5 py-2 rounded-full transition-colors duration-200 ${active ? (overHero ? 'bg-white/15 text-white' : 'text-primary-800 bg-primary-50') : linkTone}`}
                >
                  {link.name}
                </Link>
              );
            })}
            <div className="relative">
              <button onClick={() => setExploreOpen(!exploreOpen)} aria-expanded={exploreOpen} className={`flex items-center gap-1 font-medium text-sm px-3.5 py-2 rounded-full transition-colors ${linkTone}`}>Explore <ChevronDown className="h-4 w-4" /></button>
              {exploreOpen && (
                <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white shadow-xl border border-slate-200/60 p-1.5 text-sm text-slate-700">
                  {exploreLinks.map((l) => <Link key={l.path} to={l.path} className="block px-3 py-2.5 rounded-xl font-medium hover:bg-primary-50 hover:text-primary-800">{l.name}</Link>)}
                </div>
              )}
            </div>
            <span className="w-3" />

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center space-x-2 p-1.5 pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200"
                >
                  <Avatar src={user.avatar} name={user.name} className="h-8 w-8 rounded-full border border-primary-700/10" />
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
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center space-x-2 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-150 mt-1 font-medium"
                    >
                      <User className="h-4 w-4" />
                      <span>My Profile</span>
                    </Link>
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
                <Link to="/login" className={`font-semibold text-sm px-4 py-2 rounded-full whitespace-nowrap ${overHero ? 'text-white hover:bg-white/10' : 'text-primary-800 hover:bg-primary-50'}`}>
                  Sign in
                </Link>
                <Link to="/admissions" className="font-semibold text-sm px-5 py-2.5 rounded-full bg-accent-500 text-white hover:bg-accent-600 shadow-lg shadow-accent-500/30 whitespace-nowrap">
                  Apply now
                </Link>
              </div>
            )}
          </div>

          <div className="lg:hidden flex items-center space-x-2">
            <button onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? 'Close menu' : 'Open menu'} aria-expanded={isOpen} aria-controls="mobile-nav" className={`inline-flex items-center justify-center p-2 rounded-xl ${overHero ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-slate-100"}`}>
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div id="mobile-nav" className="lg:hidden glass-light border-b border-slate-200/50 dark:border-slate-800/50 px-4 pt-2 pb-6 space-y-2">
          {[...navLinks, ...exploreLinks].map((link) => (
            <Link key={link.name} to={link.path} onClick={() => setIsOpen(false)} className={`block px-3 py-2.5 rounded-xl font-medium transition-colors ${location.pathname === link.path ? 'text-primary-800 bg-primary-50 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}>
              {link.name}
            </Link>
          ))}
          <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-4 mt-2">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-3 px-3 py-2">
                  <Avatar src={user.avatar} name={user.name} className="h-10 w-10 rounded-full" />
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{user.name}</p>
                    <p className="text-xs text-primary-700 dark:text-primary-400 font-medium">{user.roleLabel || user.role}</p>
                  </div>
                </div>
                <Link to="/profile" onClick={() => setIsOpen(false)} className="block px-3 py-2.5 rounded-xl font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                  My Profile
                </Link>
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
                <Link to="/admissions" onClick={() => setIsOpen(false)} className="w-full text-center font-semibold text-sm bg-accent-500 text-white py-2.5 rounded-xl shadow-lg">
                  Apply now
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
