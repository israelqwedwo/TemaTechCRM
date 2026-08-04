import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { mockBookings } from '../services/mockData';
import {
  Calendar, Wrench, FileText, CheckCircle, Upload, Plus, DollarSign
} from 'lucide-react';

export default function CustomerDashboard() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [bookings] = useState(mockBookings);
  const [activeTab, setActiveTab] = useState('bookings'); // 'bookings' | 'files' | 'billing'
  const [uploadedFiles, setUploadedFiles] = useState([
    { name: 'Electrical_House_Plan_Final.pdf', size: '1.4 MB', date: '2026-06-11' },
    { name: 'Kitchen_Plumbing_Inspiration.jpg', size: '850 KB', date: '2026-06-13' }
  ]);
  const [feedback, setFeedback] = useState({ rating: 5, comment: '' });

  // Redirect if not logged in
  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  if (!user) return null;

  const handleUploadFile = (e) => {
    const file = e.target.files[0];
    if (file) {
      const newFile = {
        name: file.name,
        size: `${Math.round(file.size / 1024)} KB`,
        date: new Date().toISOString().split('T')[0]
      };
      setUploadedFiles([newFile, ...uploadedFiles]);
      alert('Project file uploaded successfully!');
    }
  };

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    setTimeout(() => {
      setFeedback({ rating: 5, comment: '' });
      alert('Thank you for your review! It has been posted to the trade service portal.');
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 flex flex-col lg:flex-row">
      
      {/* Sidebar Nav */}
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-300 p-6 flex flex-col justify-between border-r border-slate-800 shrink-0">
        <div className="space-y-8">
          <div className="flex items-center space-x-3 text-white">
            <div className="bg-primary-600 p-1.5 rounded-xl">
              <Wrench className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight">TTI Marketplace</span>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-2xl border border-slate-800">
            <img src={user.avatar} alt={user.name} className="h-10 w-10 rounded-full border border-primary-500/20" />
            <div className="min-w-0">
              <p className="font-bold text-white text-xs truncate uppercase tracking-wider">{user.name}</p>
              <p className="text-[10px] text-primary-400 font-semibold truncate">{user.role}</p>
            </div>
          </div>

          <nav className="flex flex-col space-y-1 text-xs font-bold uppercase tracking-wider">
            <button
              onClick={() => setActiveTab('bookings')}
              className={`text-left px-3 py-3 rounded-xl transition-all duration-150 ${activeTab === 'bookings' ? 'bg-primary-700 text-white' : 'hover:bg-slate-800'}`}
            >
              My Service Bookings
            </button>
            <button
              onClick={() => setActiveTab('files')}
              className={`text-left px-3 py-3 rounded-xl transition-all duration-150 ${activeTab === 'files' ? 'bg-primary-700 text-white' : 'hover:bg-slate-800'}`}
            >
              Project Mockups & Files
            </button>
            <button
              onClick={() => setActiveTab('billing')}
              className={`text-left px-3 py-3 rounded-xl transition-all duration-150 ${activeTab === 'billing' ? 'bg-primary-700 text-white' : 'hover:bg-slate-800'}`}
            >
              Billing & Statements
            </button>
          </nav>
        </div>

        <button
          onClick={() => { logout(); navigate('/'); }}
          className="text-left px-3 py-3 text-red-400 hover:text-red-300 font-bold text-xs uppercase tracking-wider mt-10 hover:bg-red-950/20 rounded-xl"
        >
          Exit Dashboard
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-6 sm:p-10 space-y-10 max-h-screen overflow-y-auto">
        
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white uppercase tracking-tight">
              Customer Portal
            </h1>
            <p className="text-xs text-slate-400 font-medium">Track your technical bookings and payments</p>
          </div>
          <Link
            to="/courses"
            className="bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-md hover:bg-primary-600 transition-all flex items-center space-x-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Book New Service</span>
          </Link>
        </div>

        {/* ----------------- KPI Metrics for Customer ----------------- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-slate-400 font-semibold">Total Orders</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{bookings.length} Bookings</p>
            </div>
            <div className="bg-primary-50 dark:bg-primary-950/30 text-primary-650 p-2.5 rounded-xl"><Calendar className="h-5 w-5" /></div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-slate-400 font-semibold">Approved Orders</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                {bookings.filter(b => ['Approved', 'In Progress'].includes(b.status)).length} Active
              </p>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-650 p-2.5 rounded-xl"><CheckCircle className="h-5 w-5" /></div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-slate-400 font-semibold">Billing Total</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">GHS 1,250</p>
            </div>
            <div className="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-650 p-2.5 rounded-xl"><DollarSign className="h-5 w-5" /></div>
          </div>
        </div>

        {/* ----------------- 1. MY SERVICE BOOKINGS TAB ----------------- */}
        {activeTab === 'bookings' && (
          <div className="space-y-8">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Active Service Bookings</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-250 dark:border-slate-850 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-3">Service Trade</th>
                      <th className="py-3">Target Date</th>
                      <th className="py-3">Assigned Team</th>
                      <th className="py-3">Amount</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map(book => (
                      <tr key={book.id} className="border-b border-slate-100 dark:border-slate-850">
                        <td className="py-4 font-bold text-slate-900 dark:text-white">{book.service}</td>
                        <td className="py-4 text-slate-500 font-semibold">{book.date}</td>
                        <td className="py-4 text-slate-500 font-semibold">
                          <span className="flex items-center space-x-1 text-primary-750 dark:text-primary-400">
                            <span>{book.teamAssigned}</span>
                          </span>
                        </td>
                        <td className="py-4 font-bold text-slate-900 dark:text-white">GHS {book.amount}</td>
                        <td className="py-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${book.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : book.status === 'In Progress' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20' : 'bg-amber-50 text-amber-600 dark:bg-amber-950/20'}`}>{book.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Leave a review mock form */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4 max-w-xl">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Submit Completed Project Review</h3>
              <p className="text-[11px] text-slate-450 leading-normal">
                Recently completed a project with a TTI student team? Share your ratings and feedback.
              </p>
              
              <form onSubmit={handleFeedbackSubmit} className="space-y-4 text-xs sm:text-sm">
                <div className="flex items-center space-x-2">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rating:</label>
                  <select
                    value={feedback.rating}
                    onChange={(e) => setFeedback({ ...feedback, rating: parseInt(e.target.value) })}
                    className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs"
                  >
                    <option value="5">5 Stars (Excellent)</option>
                    <option value="4">4 Stars (Good)</option>
                    <option value="3">3 Stars (Average)</option>
                    <option value="2">2 Stars (Poor)</option>
                  </select>
                </div>
                <div>
                  <textarea
                    required
                    value={feedback.comment}
                    onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
                    rows={3}
                    placeholder="Write your review comments here..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                  ></textarea>
                </div>
                <button type="submit" className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all">
                  Post Trade Review
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ----------------- 2. PROJECT FILES TAB ----------------- */}
        {activeTab === 'files' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* File List */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Uploaded Project Blueprints</h3>
              
              <div className="space-y-3">
                {uploadedFiles.map((file, idx) => (
                  <div key={idx} className="border border-slate-100 dark:border-slate-850 p-4 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-950/20 transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className="bg-primary-50 dark:bg-primary-950/30 text-primary-750 p-2.5 rounded-xl"><FileText className="h-5 w-5" /></div>
                      <div>
                        <p className="font-bold text-slate-800 dark:text-white">{file.name}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{file.size} • Uploaded on {file.date}</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-semibold underline cursor-pointer hover:text-primary-750">Download</span>
                  </div>
                ))}
              </div>
            </div>

            {/* File Uploader */}
            <div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Upload New Reference File</h3>
                <p className="text-[11px] text-slate-500 leading-normal">
                  Upload architectural drawings, plumbing templates, or catering menu drafts for student teams.
                </p>
                <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-slate-50 dark:bg-slate-950 text-center flex flex-col items-center justify-center space-y-2 cursor-pointer relative hover:bg-slate-100 transition-colors">
                  <Upload className="h-6 w-6 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-700">Choose blueprint file</span>
                  <span className="text-[9px] text-slate-400">PDF, JPG, CAD (Max 10MB)</span>
                  <input type="file" onChange={handleUploadFile} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ----------------- 3. BILLING TAB ----------------- */}
        {activeTab === 'billing' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm space-y-6">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Invoice & Payments Ledger</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3">Transaction Reference</th>
                    <th className="py-3">Type</th>
                    <th className="py-3">Date</th>
                    <th className="py-3">Amount</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100 dark:border-slate-850">
                    <td className="py-4 font-bold text-primary-750 dark:text-primary-400">TTI-TX-982347</td>
                    <td className="py-4 text-slate-500 font-semibold">Electrical Cabling Deposit</td>
                    <td className="py-4 text-slate-400 font-semibold">2026-06-11</td>
                    <td className="py-4 font-extrabold">GHS 450</td>
                    <td className="py-4">
                      <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-extrabold uppercase text-[9px]">Success</span>
                    </td>
                  </tr>
                  <tr className="border-b border-slate-100 dark:border-slate-850">
                    <td className="py-4 font-bold text-primary-750 dark:text-primary-400">TTI-TX-902834</td>
                    <td className="py-4 text-slate-500 font-semibold">Kitchen Plumbing Consult</td>
                    <td className="py-4 text-slate-400 font-semibold">2026-06-13</td>
                    <td className="py-4 font-extrabold">GHS 300</td>
                    <td className="py-4">
                      <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-extrabold uppercase text-[9px]">Success</span>
                    </td>
                  </tr>
                  <tr className="border-b border-slate-100 dark:border-slate-850">
                    <td className="py-4 font-bold text-primary-750 dark:text-primary-400">TTI-TX-883492</td>
                    <td className="py-4 text-slate-500 font-semibold">Fashion Design Base Quote</td>
                    <td className="py-4 text-slate-400 font-semibold">2026-06-20</td>
                    <td className="py-4 font-extrabold">GHS 500</td>
                    <td className="py-4">
                      <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded font-extrabold uppercase text-[9px]">Invoice Issued</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

    </div>
  );
}
