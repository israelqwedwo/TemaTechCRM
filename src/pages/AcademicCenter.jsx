import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Settings2, FileCheck2, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../services/api';
import TeacherClasses from '../components/TeacherClasses';
import AcademicSetup from '../components/AcademicSetup';
import ReportCards from '../components/ReportCards';
import NotificationBell from '../components/NotificationBell';
import HelpGuide from '../components/HelpGuide';

// One simple page per role. Teachers see "My Classes", the school office sees setup + review,
// students and graduates see their report card.
export default function AcademicCenter() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = user?.role;
  const isStudent = [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT].includes(role);
  const isTeacher = [ROLES.INSTRUCTOR, ROLES.TEACHER].includes(role);
  const isOffice = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR].includes(role);
  const [tab, setTab] = useState('review');

  const tabs = [['review', 'Check & publish marks', FileCheck2], ['setup', 'Set up the school', Settings2]];
  const title = isTeacher ? 'My Classes' : isOffice ? 'Academic Office' : 'My Report Card';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HelpGuide role={role} userId={user?.id} name={user?.name} />
      <header className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary-300">Tema Technical Institute</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-3"><GraduationCap className="h-7 w-7 text-primary-300" /> {title}</h1>
          </div>
          <div className="flex items-center gap-3"><NotificationBell dark />
          <button onClick={() => navigate('/dashboard')} className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider border border-slate-600 rounded-xl px-4 py-2.5 hover:bg-slate-800"><ArrowLeft className="h-4 w-4" /> Back to dashboard</button></div>
        </div>
        {isOffice && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1">
            {tabs.map(([id, label, Icon]) => (
              <button key={id} onClick={() => setTab(id)} className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold rounded-t-xl ${tab === id ? 'bg-slate-50 text-slate-900' : 'text-slate-300 hover:text-white'}`}><Icon className="h-4 w-4" /> {label}</button>
            ))}
          </div>
        )}
      </header>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {isTeacher && <TeacherClasses mode="teacher" />}
        {isOffice && (tab === 'review' ? <TeacherClasses mode="review" /> : <AcademicSetup />)}
        {isStudent && <ReportCards mode="self" />}
        {!isTeacher && !isOffice && !isStudent && <p className="text-sm text-slate-500"><ClipboardList className="inline h-4 w-4 mr-1" />There is nothing to show here for your account.</p>}
      </div>
    </div>
  );
}
