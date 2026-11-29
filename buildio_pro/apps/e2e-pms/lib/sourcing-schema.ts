export const sourcingSchema = `
CREATE TABLE supplier_groups (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
) STRICT;

CREATE TABLE suppliers (
  id INTEGER PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES supplier_groups(id),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  approval_status TEXT NOT NULL,
  risk_rating TEXT NOT NULL
) STRICT;

CREATE TABLE supplier_certifications (
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  certification TEXT NOT NULL,
  valid_through TEXT NOT NULL CHECK (valid_through GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  PRIMARY KEY (supplier_id, certification)
) STRICT;

CREATE TABLE plants (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  city TEXT NOT NULL
) STRICT;

CREATE TABLE parts (
  id INTEGER PRIMARY KEY,
  part_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL
) STRICT;

CREATE TABLE contracts (
  id INTEGER PRIMARY KEY,
  contract_number TEXT NOT NULL UNIQUE,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
  status TEXT NOT NULL,
  starts_on TEXT NOT NULL CHECK (starts_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  ends_on TEXT NOT NULL CHECK (ends_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  currency TEXT NOT NULL CHECK (length(currency) = 3)
) STRICT;

CREATE TABLE contract_lines (
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  part_id INTEGER NOT NULL REFERENCES parts(id),
  plant_id INTEGER NOT NULL REFERENCES plants(id),
  unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor > 0),
  annual_quantity INTEGER NOT NULL CHECK (annual_quantity > 0),
  PRIMARY KEY (contract_id, part_id, plant_id)
) STRICT;

CREATE TABLE rfqs (
  id INTEGER PRIMARY KEY,
  rfq_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  plant_id INTEGER NOT NULL REFERENCES plants(id),
  buyer TEXT NOT NULL,
  status TEXT NOT NULL,
  issued_on TEXT NOT NULL CHECK (issued_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  due_on TEXT NOT NULL CHECK (due_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  currency TEXT NOT NULL CHECK (length(currency) = 3)
) STRICT;

CREATE TABLE rfq_lines (
  rfq_id INTEGER NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  part_id INTEGER NOT NULL REFERENCES parts(id),
  requested_quantity INTEGER NOT NULL CHECK (requested_quantity > 0),
  target_unit_price_minor INTEGER NOT NULL CHECK (target_unit_price_minor > 0),
  PRIMARY KEY (rfq_id, part_id)
) STRICT;

CREATE TABLE rfq_suppliers (
  rfq_id INTEGER NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
  invited_on TEXT NOT NULL CHECK (invited_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  PRIMARY KEY (rfq_id, supplier_id)
) STRICT;

CREATE TABLE quotes (
  rfq_id INTEGER NOT NULL,
  part_id INTEGER NOT NULL,
  supplier_id INTEGER NOT NULL,
  unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor > 0),
  lead_time_days INTEGER NOT NULL CHECK (lead_time_days >= 0),
  submitted_on TEXT NOT NULL CHECK (submitted_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  awarded_on TEXT CHECK (awarded_on IS NULL OR awarded_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  PRIMARY KEY (rfq_id, part_id, supplier_id),
  FOREIGN KEY (rfq_id, part_id) REFERENCES rfq_lines(rfq_id, part_id) ON DELETE CASCADE,
  FOREIGN KEY (rfq_id, supplier_id) REFERENCES rfq_suppliers(rfq_id, supplier_id) ON DELETE CASCADE
) STRICT;
`;
