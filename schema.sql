-- Cấu trúc database Phòng khám An Tâm (SQLite)

CREATE TABLE IF NOT EXISTS "specialties" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  active INTEGER,
  fixed INTEGER
);

CREATE TABLE IF NOT EXISTS "doctors" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  initials TEXT,
  specialtyId TEXT,
  title TEXT,
  experience INTEGER,
  degree TEXT,
  price INTEGER,
  active INTEGER,
  FOREIGN KEY (specialtyId) REFERENCES specialties(id)
);

CREATE TABLE IF NOT EXISTS "patients" (
  id TEXT PRIMARY KEY,
  fullName TEXT NOT NULL,
  phone TEXT,
  email TEXT
);

CREATE TABLE IF NOT EXISTS "drugs" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  ingredient TEXT,
  unit TEXT,
  strength TEXT,
  "group" TEXT,
  stock INTEGER,
  active INTEGER,
  used INTEGER
);

CREATE TABLE IF NOT EXISTS "accounts" (
  id TEXT PRIMARY KEY,
  fullName TEXT,
  username TEXT UNIQUE,
  email TEXT,
  phone TEXT,
  password TEXT,
  role TEXT,
  linkedId TEXT,
  active INTEGER
);

CREATE TABLE IF NOT EXISTS "permissions" (
  role TEXT,
  feature TEXT,
  "view" INTEGER,
  "add" INTEGER,
  "edit" INTEGER,
  "delete" INTEGER,
  "approve" INTEGER,
  PRIMARY KEY (role, feature)
);

CREATE TABLE IF NOT EXISTS "schedules" (
  id TEXT PRIMARY KEY,
  doctorId TEXT,
  date TEXT,
  shift TEXT,
  room TEXT,
  FOREIGN KEY (doctorId) REFERENCES doctors(id)
);

CREATE TABLE IF NOT EXISTS "busyList" (
  id TEXT PRIMARY KEY,
  doctorId TEXT,
  date TEXT,
  shift TEXT,
  FOREIGN KEY (doctorId) REFERENCES doctors(id)
);

CREATE TABLE IF NOT EXISTS "appointments" (
  id TEXT PRIMARY KEY,
  patientId TEXT,
  patient TEXT,
  phone TEXT,
  symptoms TEXT,
  specialtyId TEXT,
  doctorId TEXT,
  date TEXT,
  time TEXT,
  room TEXT,
  status TEXT,
  note TEXT,
  cancelReason TEXT,
  FOREIGN KEY (patientId) REFERENCES patients(id),
  FOREIGN KEY (doctorId) REFERENCES doctors(id)
);

CREATE TABLE IF NOT EXISTS "records" (
  appointmentId TEXT PRIMARY KEY,
  symptoms TEXT,
  pulse TEXT,
  bloodPressure TEXT,
  temperature TEXT,
  diagnosis TEXT,
  advice TEXT,
  recheckDate TEXT,
  saved INTEGER,
  FOREIGN KEY (appointmentId) REFERENCES appointments(id)
);

CREATE TABLE IF NOT EXISTS "record_cls" (
  id INTEGER,
  appointmentId TEXT,
  type TEXT,
  note TEXT,
  result TEXT,
  status TEXT,
  price INTEGER,
  FOREIGN KEY (appointmentId) REFERENCES records(appointmentId)
);

CREATE TABLE IF NOT EXISTS "prescriptions" (
  appointmentId TEXT,
  drugId TEXT,
  name TEXT,
  unit TEXT,
  usage TEXT,
  perTime REAL,
  timesPerDay REAL,
  days INTEGER,
  total REAL,
  FOREIGN KEY (appointmentId) REFERENCES records(appointmentId)
);

CREATE TABLE IF NOT EXISTS "record_services" (
  appointmentId TEXT,
  name TEXT,
  price INTEGER,
  FOREIGN KEY (appointmentId) REFERENCES records(appointmentId)
);
