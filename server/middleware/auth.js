import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'cms-dev-secret-change-in-production';

export function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const token = header.slice(7);
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  EDITOR: 'editor',
  AUTHOR: 'author',
  MODERATOR: 'moderator',
  SUBSCRIBER: 'subscriber',
  PRINCIPAL: 'Principal',
  REGISTRAR: 'Registrar',
  STAFF: 'Staff',
  INSTRUCTOR: 'Instructor',
  STUDENT: 'Student',
  GRADUATE: 'Graduate',
  PAST_STUDENT: 'PastStudent',
  PARENT: 'Parent',
  EMPLOYER: 'Employer',
};

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  editor: 'Editor',
  author: 'Author',
  moderator: 'Moderator',
  subscriber: 'Subscriber',
  Principal: 'Principal / Studies Director',
  Registrar: 'Registrar',
  Staff: 'Administrative Staff',
  Instructor: 'Workshop Instructor',
  Student: 'Student',
  Graduate: 'TTI Graduate',
  PastStudent: 'Past Student / Graduate',
  Parent: 'Parent / Guardian',
  Employer: 'Recruiter / Employer',
};
