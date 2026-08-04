import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Wrench, Clock, ShieldCheck, ChevronRight } from 'lucide-react';
import { mockCourses } from '../services/mockData';
import { motion, AnimatePresence } from 'framer-motion';

export default function Courses() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Engineering & Construction', 'Creative Arts & Design', 'Information Technology'];

  const filteredCourses = mockCourses.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.careerOpportunities.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'All' || course.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Technical Courses & Services</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Browse our technical trade tracks. Each course is run as a commercial service where students deploy to real projects.
          </p>
        </div>
      </section>

      {/* Filter and Search controls */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          
          {/* Search bar */}
          <div className="relative w-full lg:max-w-md">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search trade, skill, or career opportunity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-700/50 shadow-sm transition-all"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-150 ${
                  selectedCategory === cat
                    ? 'bg-primary-700 text-white shadow-md shadow-primary-700/15'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-350 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850'
                }`}
              >
                {cat.split(' ')[0]} {cat !== 'All' && '...'}
              </button>
            ))}
          </div>

        </div>

        {/* Results Info */}
        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
          Found {filteredCourses.length} technical courses
        </p>

        {/* Course Cards Grid */}
        <motion.div
          layout
          className="grid grid-cols-1 lg:grid-cols-2 gap-8"
        >
          <AnimatePresence mode="popLayout">
            {filteredCourses.map((course) => (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                key={course.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-md hover:shadow-lg transition-all group"
              >
                <div className="space-y-6">
                  {/* Category and Title */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 px-3 py-1 rounded-full w-fit">
                      {course.category}
                    </span>
                    <div className="flex items-center space-x-4 text-xs text-slate-500 dark:text-slate-400 font-semibold">
                      <span className="flex items-center space-x-1">
                        <Clock className="h-4 w-4 text-primary-500" />
                        <span>{course.duration.split(' ')[0]} Yrs</span>
                      </span>
                      <span>•</span>
                      <span>GHS {course.fees} / Term</span>
                    </div>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors">
                    {course.title}
                  </h3>

                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    {course.description}
                  </p>

                  {/* Requirements & Careers */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start space-x-2.5 text-xs">
                      <ShieldCheck className="h-5 w-5 text-primary-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-700 dark:text-slate-350">Requirements:</span>
                        <span className="text-slate-500 dark:text-slate-400 ml-1.5">{course.requirements}</span>
                      </div>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs">
                      <Wrench className="h-5 w-5 text-primary-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-700 dark:text-slate-350">Careers:</span>
                        <span className="text-slate-500 dark:text-slate-400 ml-1.5">{course.careerOpportunities}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-6 mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <Link
                    to={`/services/${course.id}`}
                    className="w-full sm:w-auto font-bold text-xs uppercase tracking-wider text-primary-700 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 py-3 text-center transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <span>View Service Marketplace</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>

                  <Link
                    to="/register"
                    className="w-full sm:w-auto bg-primary-700 text-white hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-500 px-6 py-3.5 rounded-xl shadow-lg shadow-primary-700/10 hover:shadow-primary-700/20 text-center text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Apply for this Course
                  </Link>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

    </div>
  );
}
