import { Link } from 'react-router-dom';
import { LayoutDashboard, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-white">
              <div className="bg-primary-600 p-2 rounded-xl">
                <LayoutDashboard className="h-6 w-6" />
              </div>
              <span className="font-extrabold text-2xl tracking-tight">Tema Tech</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Pioneering practical vocational and technical education in Ghana. Accredited by CTVET and NVTI.
            </p>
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
              <li>Super Admin</li>
              <li>Editor</li>
              <li>Author</li>
              <li>Moderator</li>
              <li>Subscriber</li>
            </ul>
          </div>

          <div className="space-y-3.5">
            <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Contact</h3>
            <div className="flex items-start space-x-3 text-sm text-slate-400">
              <MapPin className="h-5 w-5 text-primary-500 shrink-0 mt-0.5" />
              <span>Tema Community 1, Harbour Road, Greater Accra, Ghana</span>
            </div>
            <div className="flex items-center space-x-3 text-sm text-slate-400">
              <Phone className="h-4 w-4 text-primary-500 shrink-0" />
              <span>+233 (0) 30 320 4567</span>
            </div>
            <div className="flex items-center space-x-3 text-sm text-slate-400">
              <Mail className="h-4 w-4 text-primary-500 shrink-0" />
              <span>info@tti.edu.gh</span>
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
