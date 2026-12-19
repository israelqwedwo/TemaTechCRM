import ContentTab from './ContentTab';
import ModerationTab from './ModerationTab';
import UsersTab from './UsersTab';
import SettingsTab from './SettingsTab';
import AuditTab from './AuditTab';
import MessagesTab from './MessagesTab';
import { ROLES } from '../../services/api';

// Which console tabs each leadership role gets. Used by the sidebar and the panel renderer.
export function consoleTabsFor(role) {
  if ([ROLES.SUPER_ADMIN, ROLES.PRINCIPAL].includes(role)) {
    return [['users', 'People & Access'], ['content', 'Website Pages'], ['moderation', 'Review Posts'], ['settings', 'Site Studio'], ['messages', 'Messages & Backups'], ['audit', 'Activity log']];
  }
  if (role === ROLES.REGISTRAR) return [['users', 'People & Access'], ['moderation', 'Blog Access'], ['messages', 'Messages']];
  return [];
}

export default function AdminConsole({ tab, user }) {
  const allowed = consoleTabsFor(user.role).map(([k]) => k);
  if (!allowed.includes(tab)) return null;
  if (tab === 'users') return <UsersTab me={user} />;
  if (tab === 'content') return <ContentTab />;
  if (tab === 'moderation') return <ModerationTab canModerateComments={user.role !== ROLES.REGISTRAR} />;
  if (tab === 'settings') return <SettingsTab me={user} />;
  if (tab === 'audit') return <AuditTab />;
  if (tab === 'messages') return <MessagesTab me={user} />;
  return null;
}
