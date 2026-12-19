import db from './db.js';

// Artisan hire: (1) clients no longer need an account, so requests and contracts may have no
// customer account and carry contact details instead; (2) the trade catalogue is seeded.
const TRADES = [
  ['WELD', 'Welding and fabrication', 'Gates, burglar bars, frames, trailers, metal furniture and repairs.', 'Engineering'],
  ['ELEC', 'Electrical installation', 'House wiring, lighting, sockets, distribution boards and fault finding.', 'Engineering'],
  ['CARP', 'Carpentry and joinery', 'Doors, windows, roofing timber, wardrobes, tables and custom furniture.', 'Construction'],
  ['PLUM', 'Plumbing', 'Pipe laying, water tanks, fittings, drainage and repairs.', 'Construction'],
  ['BUILD', 'Building and masonry', 'Blockwork, plastering, tiling, painting and small building jobs.', 'Construction'],
  ['AUTO', 'Auto mechanics', 'Servicing, diagnosis and repair of cars and light vehicles.', 'Engineering'],
  ['MECH', 'Industrial and mechanical work', 'Machine repair, maintenance and fabrication of parts.', 'Engineering'],
  ['TAIL', 'Tailoring and fashion', 'Dresses, uniforms, suits, kente work and alterations.', 'Fashion'],
  ['CATER', 'Catering', 'Food for events, meetings and offices.', 'Hospitality'],
  ['PHOTO', 'Photography', 'Events, portraits, products and documents.', 'Media'],
  ['PRINT', 'Printing', 'Banners, programmes, brochures, cards and labels.', 'Media'],
  ['TEXT', 'Textiles', 'Fabric, weaving, dyeing and printing.', 'Fashion'],
];

export function ensureServiceSchema() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all();
  const reqCols = cols('service_requests');
  const needs = reqCols.find((c) => c.name === 'customer_account_id')?.notnull === 1 || !reqCols.some((c) => c.name === 'contact_phone');
  if (needs) {
    db.exec('PRAGMA foreign_keys = OFF;');
    try {
      db.exec('BEGIN');
      db.exec(`
        CREATE TABLE service_requests_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          customer_account_id INTEGER,
          service_id INTEGER NOT NULL,
          requested_date TEXT,
          location TEXT,
          description TEXT NOT NULL,
          attachment_file_id INTEGER,
          status TEXT NOT NULL DEFAULT 'submitted',
          created_at TEXT DEFAULT (datetime('now')),
          updated_at TEXT DEFAULT (datetime('now')),
          contact_name TEXT, contact_phone TEXT, contact_email TEXT, staff_note TEXT,
          FOREIGN KEY (customer_account_id) REFERENCES accounts(id),
          FOREIGN KEY (service_id) REFERENCES service_catalog(id),
          FOREIGN KEY (attachment_file_id) REFERENCES files(id)
        );
        INSERT INTO service_requests_new (id, customer_account_id, service_id, requested_date, location, description, attachment_file_id, status, created_at, updated_at)
          SELECT id, customer_account_id, service_id, requested_date, location, description, attachment_file_id, status, created_at, updated_at FROM service_requests;
        DROP TABLE service_requests;
        ALTER TABLE service_requests_new RENAME TO service_requests;
        CREATE INDEX IF NOT EXISTS idx_service_requests_customer ON service_requests(customer_account_id, created_at);
        CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests(status, created_at);
      `);
      const cc = cols('service_contracts');
      if (cc.find((c) => c.name === 'customer_account_id')?.notnull === 1) {
        db.exec(`
          CREATE TABLE service_contracts_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            request_id INTEGER NOT NULL UNIQUE,
            quote_id INTEGER NOT NULL UNIQUE,
            customer_account_id INTEGER,
            amount INTEGER NOT NULL,
            currency TEXT NOT NULL DEFAULT 'GHS',
            scheduled_date TEXT,
            status TEXT NOT NULL DEFAULT 'awaiting_payment',
            assigned_team TEXT,
            started_at TEXT, completed_at TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (request_id) REFERENCES service_requests(id),
            FOREIGN KEY (quote_id) REFERENCES service_quotes(id),
            FOREIGN KEY (customer_account_id) REFERENCES accounts(id)
          );
          INSERT INTO service_contracts_new SELECT id, request_id, quote_id, customer_account_id, amount, currency, scheduled_date, status, assigned_team, started_at, completed_at, created_at, updated_at FROM service_contracts;
          DROP TABLE service_contracts;
          ALTER TABLE service_contracts_new RENAME TO service_contracts;
          CREATE INDEX IF NOT EXISTS idx_service_contracts_customer ON service_contracts(customer_account_id, status);
        `);
      }
      db.exec('COMMIT');
    } catch (e) { try { db.exec('ROLLBACK'); } catch {} throw e; }
    finally { db.exec('PRAGMA foreign_keys = ON;'); }
  }
  const ins = db.prepare("INSERT OR IGNORE INTO service_catalog (code, name, description, department, status) VALUES (?, ?, ?, ?, 'active')");
  for (const t of TRADES) ins.run(...t);
}
