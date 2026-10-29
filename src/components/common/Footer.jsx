import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import useSiteSettings from '../../hooks/useSiteSettings';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const settings = useSiteSettings();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-white">
              <span className="relative h-11 w-11 shrink-0 rounded-lg bg-white border border-slate-200 p-0.5 flex items-center justify-center overflow-hidden">
                <img src={settings.logo_url || '/brand/logo.png'} alt="Tema Technical Institute crest" className="h-full w-full object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; if (e.currentTarget.nextElementSibling) e.currentTarget.nextElementSibling.style.display = 'flex'; }} />
                <span aria-hidden="true" className="absolute inset-0 hidden items-center justify-center text-primary-800 font-black text-sm">TTI</span>
              </span>
              <span className="font-extrabold text-2xl tracking-tight">Tema Tech</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {settings.footer_note || 'Technical and vocational education information and digital services.'}
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-bold uppercase tracking-wider">
              {[['social_facebook', 'Facebook'], ['social_instagram', 'Instagram'], ['social_x', 'X'], ['social_tiktok', 'TikTok'], ['social_youtube', 'YouTube']].filter(([k]) => settings[k]).map(([k, l]) => (
                <a key={k} href={settings[k]} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-white">{l}</a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-primary-400 transition-colors">Home</Link></li>
              <li><Link to="/courses" className="hover:text-primary-400 transition-colors">Courses</Link></li>
              <li><Link to="/portfolios" className="hover:text-primary-400 transition-colors">Portfolios</Link></li>
              <li><Link to="/projects" className="hover:text-primary-400 transition-colors">Projects</Link></li>
              <li><Link to="/admissions" className="hover:text-primary-400 transition-colors">Admissions</Link></li>
              <li><Link to="/employer" className="hover:text-primary-400 transition-colors">Recruiters</Link></li>
              <li><Link to="/blog" className="hover:text-primary-400 transition-colors">News & Events</Link></li>
              <li><Link to="/about" className="hover:text-primary-400 transition-colors">About TTI</Link></li>
              <li><Link to="/contact" className="hover:text-primary-400 transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-4">User Roles</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>Administration</li>
              <li>Teachers / Instructors</li>
              <li>Students & Graduates</li>
              <li>Employers / Recruiters</li>
              <li>Customers & Guardians</li>
            </ul>
          </div>

          <div className="space-y-3.5">
            <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Contact</h3>
            <div className="flex items-start space-x-3 text-sm text-slate-400">
              <MapPin className="h-5 w-5 text-primary-500 shrink-0 mt-0.5" />
              <span>{settings.contact_address || 'Location details will be published here after confirmation by TTI.'}</span>
            </div>
            <div className="flex items-center space-x-3 text-sm text-slate-400">
              <Phone className="h-4 w-4 text-primary-500 shrink-0" />
              <span>{settings.contact_phone || 'Phone number coming soon'}</span>
            </div>
            <div className="flex items-center space-x-3 text-sm text-slate-400">
              <Mail className="h-4 w-4 text-primary-500 shrink-0" />
              <span>{settings.contact_email ? <a href={`mailto:${settings.contact_email}`} className="hover:underline">{settings.contact_email}</a> : 'Email coming soon'}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {currentYear} Tema Technical Institute. All rights reserved.</p>
          <div className="flex space-x-6 mt-4 sm:mt-0">
            <Link to="/page/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/contact" className="hover:underline">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
