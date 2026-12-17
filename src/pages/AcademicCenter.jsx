import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../services/api';

// The academic tools now live inside the portal. This keeps old links working.
export default function AcademicCenter() {
  const { user } = useAuth();
  const role = user?.role;
  const tab = [ROLES.INSTRUCTOR, ROLES.TEACHER].includes(role) ? 'classes'
    : [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR].includes(role) ? 'review'
    : 'report-cards';
  return <Navigate to={`/dashboard?tab=${tab}`} replace />;
}
