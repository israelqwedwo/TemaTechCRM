import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import WelcomeOnboarding from './components/WelcomeOnboarding';
import Home from './pages/Home';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import PageView from './pages/PageView';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import About from './pages/About';
import Contact from './pages/Contact';
import Courses from './pages/Courses';
import Portfolios from './pages/Portfolios';
import ServiceDetails from './pages/ServiceDetails';
import Projects from './pages/Projects';
import Admissions from './pages/Admissions';
import Employer from './pages/Employer';
import Journey from './pages/Journey';
import AcademicCenter from './pages/AcademicCenter';
import { ForgotPassword, ResetPassword } from './pages/ForgotPassword';
import Profile from './pages/Profile';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/ui';
import useSiteSettings from './hooks/useSiteSettings';

function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
      <p className="text-6xl font-extrabold text-primary-600">404</p>
      <h1 className="text-2xl font-bold">We couldn't find that page</h1>
      <p className="text-slate-500">The link may be old or mistyped.</p>
      <Link to="/" className="inline-block px-5 py-2.5 rounded-xl bg-primary-700 text-white text-sm font-bold">Back to home</Link>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const settings = useSiteSettings();
  const sampleOn = settings.sample_mode === '1';
  const isDashboard = ['/dashboard', '/academic'].includes(location.pathname);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      {sampleOn && !isDashboard && location.pathname !== '/' && <div className="bg-accent-300/60 text-primary-950 text-center text-xs font-semibold py-1.5 px-3">Demonstration site: some content is sample material and will be replaced with real TTI information.</div>}
      {!isDashboard && <Navbar />}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/page/:slug" element={<PageView />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot" element={<ForgotPassword />} />
          <Route path="/reset" element={<ResetPassword />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/portfolios" element={<Portfolios />} />
          <Route path="/services/:id" element={<ServiceDetails />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/admissions" element={<Admissions />} />
          <Route path="/employer" element={<Employer />} />
          <Route path="/journey" element={<ProtectedRoute><Journey /></ProtectedRoute>} />
          <Route path="/academic" element={<ProtectedRoute><AcademicCenter /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isDashboard && <Footer />}
      <WelcomeOnboarding />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Router>
            <AppContent />
          </Router>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
