import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Hammer, Cpu, Cog, Scissors, HardDrive, CheckCircle2 } from 'lucide-react';

const projectsData = [
  {
    id: 1,
    title: '10KW School Library Solar Installation',
    category: 'Electrical Engineering',
    instructor: 'Mr. Isaac Cudjoe',
    description: 'Designed and installed a complete grid-tied solar photovoltaic system to power the TTI library building. Reduced administrative electricity costs by 70%.',
    image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=80',
    skillsUsed: ['Solar PV Design', 'Electrical Wiring', 'Inverter Configuration', 'Structural Mounting'],
    impact: 'Campus Green Initiative'
  },
  {
    id: 2,
    title: 'Harbour Clinic Expansion Brickwork',
    category: 'Building Construction',
    instructor: 'Mr. Jesse Nii Laryea',
    description: 'Constructed external brick partitions and slab foundations for the Harbour Health Clinic expansion in Tema Community 1. Completed under budget.',
    image: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=800&q=80',
    skillsUsed: ['Masonry', 'Concrete Mixing', 'Blueprints Reading', 'Cost Estimation'],
    impact: 'Community Infrastructure'
  },
  {
    id: 3,
    title: 'Kente Fusion Couture Bridal Set',
    category: 'Fashion Design',
    instructor: 'Mrs. Beatrice Osei',
    description: 'Created a set of five custom bridal gowns combining traditional Ghanaian hand-woven Kente textiles with modern Western couture silhouettes.',
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    skillsUsed: ['Pattern Drafting', 'Couture Draping', 'Textile Printing', 'Corset Construction'],
    impact: 'Exhibition Highlights'
  },
  {
    id: 4,
    title: 'Workshop CNC Precision Lathe Assembly',
    category: 'Mechanical Engineering',
    instructor: 'Mr. Isaac Cudjoe',
    description: 'Reassembled and calibrated a manual metal lathe to CNC-compatible standards. Fabricated custom steel gear shafts for campus equipment.',
    image: 'https://images.unsplash.com/photo-1508962914676-134849a727f0?auto=format&fit=crop&w=800&q=80',
    skillsUsed: ['Precision Machining', 'Lathe Operations', 'Gear Cutting', 'Safety Protocols'],
    impact: 'Workshop Efficiency'
  },
  {
    id: 5,
    title: 'EV Hybrid Powertrain Engine Stand',
    category: 'Automotive Engineering',
    instructor: 'Mr. Albert Kobina Mensah',
    description: 'Constructed an interactive educational demonstration engine stand integrating a hybrid vehicle battery system with auto-diagnostics.',
    image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80',
    skillsUsed: ['Hybrid Diagnostics', 'Wiring Harness Design', 'Engine Tuning', 'Metal Welding'],
    impact: 'Academic Innovation'
  },
  {
    id: 6,
    title: 'TTI Student Enrollment Web Portal',
    category: 'ICT & Design',
    instructor: 'Staff IT Department',
    description: 'Developed a prototype web dashboard for student course registration and digital portfolio hosting using React and SQLite databases.',
    image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80',
    skillsUsed: ['React Development', 'Database Design', 'Tailwind CSS', 'Responsive UI'],
    impact: 'Digital Transformation'
  }
];

export default function Projects() {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');

  const categories = ['All', 'Building Construction', 'Electrical Engineering', 'Mechanical Engineering', 'Automotive Engineering', 'Fashion Design', 'ICT & Design'];

  const filtered = projectsData.filter((proj) => {
    const matchesSearch = proj.title.toLowerCase().includes(search.toLowerCase()) || 
                          proj.description.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCat === 'All' || proj.category === selectedCat;
    return matchesSearch && matchesCat;
  });

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'Building Construction': return Hammer;
      case 'Electrical Engineering': return Cpu;
      case 'Mechanical Engineering': return Cog;
      case 'Automotive Engineering': return Cog;
      case 'Fashion Design': return Scissors;
      case 'ICT & Design': return HardDrive;
      default: return Hammer;
    }
  };

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Student & Engineering Projects</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Explore hands-on projects designed, built, and delivered by Tema Technical Institute students.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        
        {/* Controls */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="relative w-full lg:max-w-md">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-700/50 shadow-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                  selectedCat === cat
                    ? 'bg-primary-700 text-white shadow-md'
                    : 'bg-white dark:bg-slate-900 text-slate-650 dark:text-slate-305 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                }`}
              >
                {cat.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Projects Grid */}
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="popLayout">
            {filtered.map((proj) => {
              const IconComponent = getCategoryIcon(proj.category);
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  key={proj.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl overflow-hidden shadow-md hover:shadow-lg flex flex-col justify-between group"
                >
                  <div>
                    {/* Media */}
                    <div className="aspect-[16/10] overflow-hidden bg-slate-100 relative">
                      <img src={proj.image} alt={proj.title} className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300" />
                      <div className="absolute top-4 left-4 bg-primary-700 text-white p-2 rounded-xl">
                        <IconComponent className="h-4 w-4" />
                      </div>
                      <div className="absolute top-4 right-4 bg-emerald-600 text-white px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Verified</span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 space-y-4">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        <span>{proj.category}</span>
                        <span className="text-primary-700 dark:text-primary-400">{proj.impact}</span>
                      </div>
                      <h3 className="font-extrabold text-slate-900 dark:text-white text-lg leading-snug">
                        {proj.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {proj.description}
                      </p>
                      
                      {/* Skills */}
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {proj.skillsUsed.map((sk) => (
                          <span key={sk} className="text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350 px-2 py-0.5 rounded-md">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Instructor supervision info */}
                  <div className="border-t border-slate-150 dark:border-slate-850 p-6 pt-4 text-xs flex justify-between items-center text-slate-450">
                    <span>Supervisor: <strong>{proj.instructor}</strong></span>
                    <span className="font-bold text-primary-750 dark:text-primary-400 text-[10px] uppercase">Tema Tech</span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {filtered.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <p className="font-bold text-lg">No student projects found</p>
            <p className="text-sm mt-1">Try another category or keyword search.</p>
          </div>
        )}

      </section>

    </div>
  );
}
