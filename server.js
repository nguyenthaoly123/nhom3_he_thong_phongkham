// Máy chủ + database SQLite cho Phòng khám An Tâm. Chạy: node server.js
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const WEB = path.join(__dirname, "CODEFINAL");
const db = new DatabaseSync(path.join(__dirname, "phongkham.db"));
db.exec("PRAGMA foreign_keys = ON");
db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

const TABLES = ["specialties", "doctors", "patients", "drugs", "accounts", "schedules", "busyList"];
const BOOL = ["active", "fixed", "used", "saved", "view", "add", "edit", "delete", "approve"];
const columns = (t) => db.prepare(`PRAGMA table_info("${t}")`).all().map((c) => c.name);

function insert(table, obj) {
  const cols = columns(table).filter((c) => obj[c] !== undefined);
  const values = cols.map((c) => (typeof obj[c] === "boolean" ? Number(obj[c]) : obj[c]));
  db.prepare(`INSERT INTO "${table}" (${cols.map((c) => `"${c}"`)}) VALUES (${cols.map(() => "?")})`).run(...values);
}

function select(table) {
  return db.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all().map((row) => {
    const o = {};
    for (const [k, v] of Object.entries(row)) {
      if (v !== null || k === "linkedId") o[k] = BOOL.includes(k) ? Boolean(v) : v;
    }
    return o;
  });
}

function readAll() {
  if (!db.prepare("SELECT 1 FROM accounts").get()) return null; // database còn trống
  const data = { version: 2, permissions: {} };
  TABLES.forEach((t) => (data[t] = select(t)));
  for (const { role, feature, ...p } of select("permissions")) {
    (data.permissions[role] ||= {})[feature] = p;
  }
  const records = select("records");
  const children = { cls: select("record_cls"), prescription: select("prescriptions"), services: select("record_services") };
  data.appointments = select("appointments").map((a) => {
    const found = records.find((r) => r.appointmentId === a.id);
    let record = null;
    if (found) {
      const { appointmentId, ...rest } = found;
      record = rest;
      for (const [key, rows] of Object.entries(children)) {
        record[key] = rows.filter((x) => x.appointmentId === a.id).map(({ appointmentId: _, ...x }) => x);
      }
    }
    return { ...a, record };
  });
  return data;
}

// Ghi lại toàn bộ dữ liệu trong 1 transaction: lỗi thì hoàn tác hết
function writeAll(data) {
  db.exec("BEGIN");
  try {
    db.exec("PRAGMA defer_foreign_keys = ON");
    [...TABLES, "permissions", "appointments", "records", "record_cls", "prescriptions", "record_services"]
      .reverse().forEach((t) => db.exec(`DELETE FROM "${t}"`));
    TABLES.forEach((t) => (data[t] || []).forEach((row) => insert(t, row)));
    for (const [role, features] of Object.entries(data.permissions)) {
      for (const [feature, p] of Object.entries(features)) insert("permissions", { role, feature, ...p });
    }
    for (const a of data.appointments) {
      insert("appointments", a);
      if (!a.record) continue;
      const appointmentId = a.id;
      insert("records", { ...a.record, appointmentId });
      (a.record.cls || []).forEach((x) => insert("record_cls", { ...x, appointmentId }));
      (a.record.prescription || []).forEach((x) => insert("prescriptions", { ...x, appointmentId }));
      (a.record.services || []).forEach((x) => insert("record_services", { ...x, appointmentId }));
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

http.createServer((req, res) => {
  const send = (code, body, type = "application/json") => {
    res.writeHead(code, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" });
    res.end(body);
  };
  const url = req.url.split("?")[0];
  const fail = (err) => { console.error(err); send(500, JSON.stringify({ error: err.message })); };

  if (url === "/api/db" && req.method === "GET") {
    try { return send(200, JSON.stringify(readAll())); } catch (err) { return fail(err); }
  }
  if (url === "/api/db" && req.method === "PUT") {
    // Chỉ nhận JSON, để trang web khác không tự ý ghi vào database
    if (req.headers["content-type"] !== "application/json") return send(415, "{}");
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try { writeAll(JSON.parse(Buffer.concat(chunks))); send(200, "{}"); } catch (err) { fail(err); }
    });
    return;
  }
  const file = path.join(WEB, url === "/" ? "index.html" : url);
  if (!file.startsWith(WEB + path.sep)) return send(403, "", "text/plain");
  fs.readFile(file, (err, content) =>
    err ? send(404, "Not found", "text/plain") : send(200, content, TYPES[path.extname(file)]));
}).listen(3000, "127.0.0.1", () => console.log("Mở http://localhost:3000"));
