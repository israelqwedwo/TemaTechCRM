import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import useSiteSettings from '../../hooks/useSiteSettings';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const settings = useSiteSettings();

  return (
    <footer className="bg-primary-950 text-slate-300 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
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
                <a key={k} href={settings[k]} target="_blank" rel="noopener noreferrer" className="text-accent-300 hover:text-white">{l}</a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">The school</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/courses" className="hover:text-accent-300 transition-colors">Programmes</Link></li>
              <li><Link to="/about" className="hover:text-accent-300 transition-colors">Our story</Link></li>
              <li><Link to="/blog" className="hover:text-accent-300 transition-colors">News and events</Link></li>
              <li><Link to="/contact" className="hover:text-accent-300 transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">Get started</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/admissions" className="hover:text-accent-300 transition-colors">Apply for admission</Link></li>
              <li><Link to="/login" className="hover:text-accent-300 transition-colors">Sign in</Link></li>
              <li><Link to="/projects" className="hover:text-accent-300 transition-colors">Student projects</Link></li>
              <li><Link to="/portfolios" className="hover:text-accent-300 transition-colors">Graduate portfolios</Link></li>
              <li><Link to="/employer" className="hover:text-accent-300 transition-colors">For employers</Link></li>
            </ul>
          </div>

          <div className="space-y-3.5">
            <h3 className="text-white font-bold mb-4">Contact</h3>
            <div className="flex items-start space-x-3 text-sm text-slate-400">
              <MapPin className="h-5 w-5 text-accent-300 shrink-0 mt-0.5" />
              <span>{settings.contact_address || 'Location details will be published here after confirmation by TTI.'}</span>
            </div>
            <div className="flex items-center space-x-3 text-sm text-slate-400">
              <Phone className="h-4 w-4 text-accent-300 shrink-0" />
              <span>{settings.contact_phone || 'Phone number coming soon'}</span>
            </div>
            <div className="flex items-center space-x-3 text-sm text-slate-400">
              <Mail className="h-4 w-4 text-accent-300 shrink-0" />
              <span>{settings.contact_email ? <a href={`mailto:${settings.contact_email}`} className="hover:underline">{settings.contact_email}</a> : 'Email coming soon'}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <div className="space-y-2"><p>© {currentYear} Tema Technical Institute. All rights reserved.</p><p className="max-w-3xl leading-relaxed">Photo credits: <a href="https://commons.wikimedia.org/wiki/File:A%26B_Cluster_Schools_Accra_opening_classroom_B002a.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">USAID Africa (classroom, public domain)</a>; <a href="https://commons.wikimedia.org/wiki/File:A_Student_Welder_Exhibiting_His_Talent_At_Tamale_Technical_University_Practice.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Tahiru Rajab (welder)</a>; <a href="https://commons.wikimedia.org/wiki/File:Fixing_a_changeover_switch.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Korbla Johnny (electrician)</a>; <a href="https://commons.wikimedia.org/wiki/File:A_Ghanaian_Fasion_Designer.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Gkbediako (fashion)</a>; <a href="https://commons.wikimedia.org/wiki/File:Carpenter_Ghana.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Fquasie (carpentry)</a>; <a href="https://commons.wikimedia.org/wiki/File:Ghanaian_metal_work_boy.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Amuzujoe (metalwork)</a>; <a href="https://commons.wikimedia.org/wiki/File:Students_playing_ampe_06.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Kwameghana (campus life)</a>. CC BY-SA 4.0 photos are shared under the <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Creative Commons Attribution-ShareAlike 4.0 licence</a>.</p></div>
          <div className="flex space-x-6 mt-4 sm:mt-0">
            <Link to="/page/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/contact" className="hover:underline">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
