-- E-Invoice establishments. SQLite; ለ MySQL / SQL Server ማስተካከያው README ላይ አለ።
CREATE TABLE IF NOT EXISTS einvoice_establishments (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  establishment_no TEXT NOT NULL UNIQUE,
  branch_name      TEXT NOT NULL DEFAULT '',
  source_no        TEXT NOT NULL DEFAULT '',
  city             TEXT NOT NULL,
  woreda           TEXT NOT NULL,
  house_no         TEXT NOT NULL DEFAULT '',
  phone            TEXT NOT NULL DEFAULT '',
  email            TEXT NOT NULL DEFAULT '',
  registered_name  TEXT NOT NULL,
  start_date       TEXT NOT NULL DEFAULT '',
  end_date         TEXT NOT NULL DEFAULT '',
  note             TEXT NOT NULL DEFAULT '',
  created_at       TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by       TEXT NOT NULL DEFAULT '',
  deleted_at       TEXT
);
-- አንድ Source Number ለሁለት ቅርንጫፍ እንዳይመዘገብ
CREATE UNIQUE INDEX IF NOT EXISTS ux_einvoice_source
  ON einvoice_establishments(source_no) WHERE source_no <> '' AND deleted_at IS NULL;
