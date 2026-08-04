import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, ShieldAlert, CheckCircle, Upload, ChevronLeft, ArrowRight } from 'lucide-react';
import { mockServices } from '../services/mockData';

export default function ServiceDetails() {
  const { id } = useParams();

  // Find the service that maps to the course ID
  const service = mockServices.find((s) => s.courseId === id) || mockServices[0];

  const [activeTab, setActiveTab] = useState('book'); // 'book' | 'quote' | 'team'
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [mockRef, setMockRef] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    description: '',
    teamType: 'Mixed Technical Team',
    projectFile: null,
    address: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setFormData((prev) => ({ ...prev, projectFile: e.target.files[0] }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setMockRef(`TTI-ORD-${Math.floor(100000 + Math.random() * 900000)}`);
    setFormSubmitted(true);
    setTimeout(() => {
      // Clear form
      setFormData({
        name: '',
        email: '',
        phone: '',
        date: '',
        description: '',
        teamType: 'Mixed Technical Team',
        projectFile: null,
        address: ''
      });
    }, 4000);
  };

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      
      {/* Back button */}
      <Link
        to="/courses"
        className="inline-flex items-center space-x-2 text-sm font-semibold text-slate-500 hover:text-primary-700 dark:hover:text-primary-400 mb-8 transition-colors group"
      >
        <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
        <span>Back to Courses & Services</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Gallery, Description, Reviews */}
        <div className="lg:col-span-7 space-y-10">
          
          {/* Title and Ratings */}
          <div className="space-y-4">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 px-3 py-1 rounded-full w-fit">
              Service Details
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {service.name}
            </h1>
            <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500 dark:text-slate-400 font-semibold">
              <div className="flex items-center space-x-1 text-amber-500">
                <Star className="h-5 w-5 fill-current" />
                <span className="text-slate-900 dark:text-slate-100 font-bold">{service.rating}</span>
                <span className="font-normal text-xs text-slate-400">({service.reviews.length} Customer Reviews)</span>
              </div>
              <span>•</span>
              <span className="text-primary-700 dark:text-primary-400">Supervised by Trade Instructors</span>
            </div>
          </div>

          {/* Media Showcase */}
          <div className="space-y-4">
            <div className="aspect-[16/10] rounded-3xl overflow-hidden border border-slate-200/50 dark:border-slate-800/50 bg-slate-100 dark:bg-slate-950 shadow-md">
              <img
                src={service.image}
                alt={service.name}
                className="w-full h-full object-cover"
              />
            </div>
            {/* Gallery Thumbnail strip */}
            <div className="grid grid-cols-2 gap-4">
              {service.gallery.map((imgUrl, idx) => (
                <div key={idx} className="aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200/40 dark:border-slate-800/40 bg-slate-100 dark:bg-slate-950">
                  <img src={imgUrl} alt={`${service.name} gallery ${idx}`} className="w-full h-full object-cover hover:scale-102 transition-transform duration-300" />
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Service Scope & Standards</h2>
            <p className="text-slate-600 dark:text-slate-350 leading-relaxed text-sm">
              {service.description} Our work complies with CTVET standards, ensuring building works, electrical cabling, structural fabrication, or caterings are executed with certified quality.
            </p>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/40 dark:border-slate-800/40 flex items-start space-x-3 text-xs leading-relaxed text-slate-500">
              <ShieldAlert className="h-5 w-5 text-primary-500 shrink-0 mt-0.5" />
              <span>
                <strong>Note:</strong> Work is executed by senior vocational students, under direct on-site supervision by certified master trade instructors. All client payments directly fund student stipends and material costs.
              </span>
            </div>
          </div>

          {/* Reviews List */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Client Reviews</h2>
            <div className="space-y-4">
              {service.reviews.map((rev, idx) => (
                <div key={idx} className="border border-slate-200/40 dark:border-slate-800/40 rounded-2xl p-5 bg-white dark:bg-slate-900 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-850 dark:text-white text-sm">{rev.name}</h4>
                    <span className="text-xs text-slate-400 font-semibold">{rev.date}</span>
                  </div>
                  <div className="flex items-center text-amber-500 space-x-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < rev.rating ? 'fill-current' : 'text-slate-200 dark:text-slate-800'}`} />
                    ))}
                  </div>
                  <p className="text-slate-600 dark:text-slate-350 text-xs sm:text-sm leading-relaxed italic">
                    "{rev.comment}"
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Interaction Form Tab Deck */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 p-6 sm:p-8 shadow-xl bg-white dark:bg-slate-900 flex flex-col space-y-6">
            
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Estimated Starting Price</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                GHS {service.startingPrice} <span className="text-xs text-slate-400 font-medium">base quote</span>
              </p>
            </div>

            {/* Tab selection */}
            <div className="grid grid-cols-3 bg-slate-100 dark:bg-slate-950 p-1 rounded-2xl text-center text-xs font-bold uppercase tracking-wider">
              <button
                onClick={() => { setActiveTab('book'); setFormSubmitted(false); }}
                className={`py-2.5 rounded-xl transition-all duration-150 ${activeTab === 'book' ? 'bg-white dark:bg-slate-900 text-primary-700 dark:text-primary-400 shadow-sm' : 'text-slate-500'}`}
              >
                Book
              </button>
              <button
                onClick={() => { setActiveTab('quote'); setFormSubmitted(false); }}
                className={`py-2.5 rounded-xl transition-all duration-150 ${activeTab === 'quote' ? 'bg-white dark:bg-slate-900 text-primary-700 dark:text-primary-400 shadow-sm' : 'text-slate-500'}`}
              >
                Quote
              </button>
              <button
                onClick={() => { setActiveTab('team'); setFormSubmitted(false); }}
                className={`py-2.5 rounded-xl transition-all duration-150 ${activeTab === 'team' ? 'bg-white dark:bg-slate-900 text-primary-700 dark:text-primary-400 shadow-sm' : 'text-slate-500'}`}
              >
                Team
              </button>
            </div>

            {/* Success screen */}
            {formSubmitted ? (
              <div className="text-center py-10 space-y-4">
                <CheckCircle className="h-14 w-14 text-emerald-500 mx-auto" />
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">Submission Successful!</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Your request has been filed in the TTI CRM Ecosystem. Our admissions and trade coordinators will follow up in 24 hours.
                </p>
                <div className="text-[10px] text-primary-700 bg-primary-50 dark:bg-primary-950/40 p-2 rounded-xl">
                  Mock Reference: {mockRef}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
                
                {/* Form fields depending on selected tab */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. Samuel Kojo"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email</label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="sam@gmail.com"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+233 24 000 0000"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 transition-all"
                      />
                    </div>
                  </div>

                  {activeTab === 'book' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Preferred Date</label>
                        <input
                          type="date"
                          name="date"
                          required
                          value={formData.date}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Service Site Address</label>
                        <input
                          type="text"
                          name="address"
                          required
                          value={formData.address}
                          onChange={handleInputChange}
                          placeholder="e.g. Tema Community 4"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 transition-all"
                        />
                      </div>
                    </div>
                  )}

                  {activeTab === 'quote' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Upload Layouts / Blueprints (Optional)</label>
                        <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 text-center flex flex-col items-center justify-center space-y-1.5 cursor-pointer relative hover:bg-slate-100 transition-colors">
                          <Upload className="h-5 w-5 text-slate-400" />
                          <span className="text-[10px] text-slate-500">Drag files here or click to browse</span>
                          <input type="file" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer" />
                        </div>
                        {formData.projectFile && (
                          <div className="flex items-center space-x-1.5 mt-1 text-[10px] text-emerald-600 font-semibold">
                            <CheckCircle className="h-3.5 w-3.5" />
                            <span>Selected: {formData.projectFile.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === 'team' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Select Student Team Track</label>
                      <select
                        name="teamType"
                        value={formData.teamType}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 transition-all text-xs"
                      >
                        <option value="Construction Team">Construction Student Team</option>
                        <option value="Electrical Team">Electrical Installation Student Team</option>
                        <option value="Plumbing Team">Plumbing Student Team</option>
                        <option value="Welding Team">Welding & Metal Fabrication Student Team</option>
                        <option value="Mixed Technical Team">Mixed Technical Team (Multi-disciplinary)</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Project description & Requirements</label>
                    <textarea
                      name="description"
                      required
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={3}
                      placeholder="Describe work details, size, and timeframe..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 transition-all"
                    ></textarea>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-primary-700 text-white hover:bg-primary-600 py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs shadow-lg shadow-primary-700/10 hover:shadow-primary-700/20 transition-all flex items-center justify-center space-x-2"
                >
                  {activeTab === 'book' && <span>Book Service Consultation</span>}
                  {activeTab === 'quote' && <span>Request Quotation</span>}
                  {activeTab === 'team' && <span>Request Student Team</span>}
                  <ArrowRight className="h-4 w-4" />
                </button>

              </form>
            )}

            {/* Verification portal plug */}
            <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-4 text-center">
              <Link to="/contact" className="text-[10px] text-slate-400 hover:text-primary-700 dark:hover:text-primary-400 transition-colors font-medium">
                Need help with booking? Open Support ticket
              </Link>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
