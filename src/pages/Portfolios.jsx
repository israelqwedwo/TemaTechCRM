import { useEffect, useMemo, useState } from 'react';
import { Search, Mail, Phone, Award, X, ChevronRight, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import Photo from '../components/common/Photo';

const GithubIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

export default function Portfolios() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let alive = true;
    api.portfolios.getPublic()
      .then(({ portfolios: records = [] }) => { if (alive) setPortfolios(records.map(record => ({ ...record, skills: Array.isArray(record.skills) ? record.skills : [], certifications: Array.isArray(record.certifications) ? record.certifications : [], projects: Array.isArray(record.projects) ? record.projects : [] }))); })
      .catch(error => { if (alive) setLoadError(error.message || 'Portfolio records could not be loaded.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const filteredPortfolios = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return portfolios.filter(student => `${student.name || ''} ${student.trade || ''} ${(student.skills || []).join(' ')}`.toLowerCase().includes(query));
  }, [portfolios, searchQuery]);

  // Escape closes the portfolio detail; keeps focus usable for keyboard users.
  useEffect(() => {
    if (!selectedStudent) return;
    const onKey = (e) => { if (e.key === 'Escape') setSelectedStudent(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedStudent]);

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <Photo slot="electrical" className="absolute inset-0 h-full w-full opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/50" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Student Portfolio Directory</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Meet TTI graduates and students. Browse their skills, certificates and real projects, then get in touch.
          </p>
        </div>
      </section>

      {/* Directory Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        
        {/* Search bar */}
        <div className="relative w-full max-w-lg mx-auto">
          <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name, trade, or technical skill (e.g. Solar, Kente)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-700/50 shadow-sm"
          />
        </div>

        {loading && <div className="py-12 text-center text-sm text-slate-500">Loading portfolio records…</div>}
        {loadError && <div className="py-8 text-center text-sm text-amber-700">{loadError}</div>}
        {/* Directory Grid */}
        {!loading && !loadError && <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
          {filteredPortfolios.map((student) => (
            <div
              key={student.id}
              role="button"
              tabIndex={0}
              aria-label={`View full portfolio for ${student.name}`}
              onClick={() => setSelectedStudent(student)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedStudent(student); } }}
              className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-6 shadow-md hover:shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer group hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-700/60"
            >
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <img
                    src={student.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(student.name || student.id)}`}
                    alt={student.name}
                    className="h-16 w-16 rounded-full border-2 border-primary-700/10 bg-slate-50"
                  />
                  <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors">
                      {student.name}
                    </h3>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 px-2.5 py-0.5 rounded-full">
                      {student.trade}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                  {student.bio || 'No biography has been added.'}
                </p>

                {/* Skill badges */}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {student.skills.map((skill) => (
                    <span
                      key={skill}
                      className="text-[9px] bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold px-2 py-0.5 rounded-md"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-4 mt-6 flex items-center justify-between text-xs font-bold text-primary-700 dark:text-primary-400">
                <span>View Full Portfolio</span>
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          ))}
        </div>}

        {/* Empty state */}
        {!loading && !loadError && filteredPortfolios.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <p className="font-bold text-lg">No portfolio records available</p>
            <p className="text-sm mt-1">Published portfolio records will appear here when they have been entered into the portal.</p>
          </div>
        )}

      </section>

      {/* Portfolio Detail Modal overlay */}
      <AnimatePresence>
        {selectedStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedStudent(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedStudent.name} portfolio`}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 flex flex-col justify-between relative"
              onClick={(e) => e.stopPropagation()}
            >
              
              {/* Close button */}
              <button
                onClick={() => setSelectedStudent(null)}
                className="absolute top-6 right-6 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="space-y-8 text-xs sm:text-sm">
                
                {/* Header Profile info */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
                  <img
                    src={selectedStudent.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(selectedStudent.name || selectedStudent.id)}`}
                    alt={selectedStudent.name}
                    className="h-24 w-24 rounded-full border-4 border-slate-100 dark:border-slate-800 shadow-inner bg-slate-50"
                  />
                  <div className="text-center sm:text-left space-y-2.5">
                    <div>
                      <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{selectedStudent.name}</h2>
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 px-3 py-1 rounded-full mt-1.5">
                        {selectedStudent.trade}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <span className="flex items-center space-x-1.5">
                        <Mail className="h-4 w-4 text-primary-500" />
                        <span>{selectedStudent.email || 'Email not provided'}</span>
                      </span>
                      <span className="flex items-center space-x-1.5">
                        <Phone className="h-4 w-4 text-primary-500" />
                        <span>{selectedStudent.phone || 'Phone not provided'}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Biography */}
                <div className="space-y-3">
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Biography</h3>
                  <p className="text-slate-600 dark:text-slate-350 leading-relaxed text-sm">
                    {selectedStudent.bio || 'No biography has been added.'}
                  </p>
                </div>

                {/* Certifications and Skills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center space-x-2">
                      <Award className="h-5 w-5 text-primary-500" />
                      <span>Listed Certifications</span>
                    </h3>
                    <ul className="space-y-2">
                      {(selectedStudent.certifications || []).map((cert, i) => (
                        <li key={i} className="flex items-center space-x-2 text-xs bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                          <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                          <span className="font-semibold text-slate-700 dark:text-slate-350">{cert}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center space-x-2">
                      <Award className="h-5 w-5 text-primary-500" />
                      <span>Key Trade Skills</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(selectedStudent.skills || []).map((skill) => (
                        <span key={skill} className="bg-primary-50 dark:bg-primary-950/40 text-primary-800 dark:text-primary-300 font-bold px-3 py-1 rounded-xl text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Project Showcase Gallery */}
                <div className="space-y-4">
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Project Showcase</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {(selectedStudent.projects || []).map((proj, i) => (
                      <div key={i} className="border border-slate-200/40 dark:border-slate-800/40 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950 flex flex-col justify-between">
                        <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-slate-800">
                          <img src={proj.image || ''} alt={proj.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-4 space-y-1">
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{proj.title}</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-450 leading-relaxed">{proj.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Social links */}
                <div className="flex justify-center space-x-4 border-t border-slate-200/50 dark:border-slate-800/50 pt-6">
                  {selectedStudent.github && (
                    <a href={selectedStudent.github} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white">
                      <GithubIcon className="h-4 w-4" />
                      <span className="text-xs">GitHub</span>
                    </a>
                  )}
                  {selectedStudent.linkedin && (
                    <a href={selectedStudent.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white">
                      <LinkedinIcon className="h-4 w-4" />
                      <span className="text-xs">LinkedIn</span>
                    </a>
                  )}
                </div>

              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
