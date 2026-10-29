import db from './db.js';

export function audit({ actorAccountId = null, action, entityType = null, entityId = null, oldValues = null, newValues = null, req = null }) {
  try {
    db.prepare(`
      INSERT INTO audit_logs
        (actor_account_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      actorAccountId,
      action,
      entityType,
      entityId == null ? null : String(entityId),
      oldValues == null ? null : JSON.stringify(oldValues),
      newValues == null ? null : JSON.stringify(newValues),
      req?.ip || null,
      req?.get('user-agent') || null,
    );
  } catch (error) {
    console.error('Audit logging failed:', error.message);
  }
}

export function securityEvent({ accountId = null, eventType, req = null, metadata = null }) {
  try {
    db.prepare(`
      INSERT INTO security_events (account_id, event_type, ip_address, user_agent, metadata)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      accountId,
      eventType,
      req?.ip || null,
      req?.get('user-agent') || null,
      metadata == null ? null : JSON.stringify(metadata),
    );
  } catch (error) {
    console.error('Security event logging failed:', error.message);
  }
}
