/*
 * js/store.js
 * Quan ly du lieu tap trung bang localStorage va dong bo giua cac tab trinh duyet.
 * Tat ca vai tro (Benh nhan, Bac si, Quan tri vien) deu doc/ghi cung 1 kho du lieu.
 */

(function () {
  const DB_KEY = "phong_kham_an_tam_db_v2";
  const SESSION_KEY = "phong_kham_an_tam_session_v2";
  const PREFILL_KEY = "phong_kham_an_tam_booking_prefill_v2";

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function todayStr() {
    return window.ClinicData.addDaysStr(0);
  }

  function addDaysStr(offset) {
    return window.ClinicData.addDaysStr(offset);
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("vi-VN").format(Number(value) || 0) + " đ";
  }

  function getInitials(fullName) {
    if (!fullName) return "PK";
    const cleaned = fullName.replace(/^BS\.\s*/i, "").trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[parts.length - 2].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function nextId(prefix, list, width = 2) {
    const max = list.reduce((m, item) => {
      const raw = String(item.id || "");
      if (!raw.startsWith(prefix)) return m;
      const num = parseInt(raw.slice(prefix.length), 10);
      return Number.isFinite(num) ? Math.max(m, num) : m;
    }, 0);
    return prefix + String(max + 1).padStart(width, "0");
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 2 && Array.isArray(parsed.appointments)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error("Lỗi đọc localStorage:", err);
    }
    const seed = window.ClinicData.createSeedData();
    saveDB(seed);
    return seed;
  }

  function saveDB(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (err) {
      console.error("Lỗi ghi localStorage:", err);
      alert("Không thể lưu dữ liệu vào trình duyệt (có thể bộ nhớ đầy).");
    }
  }

  function resetDB() {
    const seed = window.ClinicData.createSeedData();
    saveDB(seed);
    return seed;
  }

  // Session helpers
  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function setSession(user) {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    const db = loadDB();
    const acc = db.accounts.find((a) => a.id === user.id) || user;
    const safeSession = {
      id: acc.id,
      fullName: acc.fullName,
      username: acc.username,
      email: acc.email,
      phone: acc.phone || "",
      role: acc.role,
      linkedId: acc.linkedId || null,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeSession));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(PREFILL_KEY);
  }

  function getCurrentAccount() {
    const session = getSession();
    if (!session) return null;
    const db = loadDB();
    const acc = db.accounts.find((a) => a.id === session.id);
    if (!acc || !acc.active) return null;
    return acc;
  }

  function getHomePageForRole(role, isFromRoot) {
    const prefix = isFromRoot ? "pages/" : "";
    if (role === "Bệnh nhân") return `${prefix}patient-booking.html`;
    if (role === "Bác sĩ") return `${prefix}doctor.html`;
    if (role === "Quản trị viên") return `${prefix}admin.html`;
    return isFromRoot ? "index.html" : "../index.html";
  }

  function requireAuth(allowedRoles) {
    const acc = getCurrentAccount();
    if (!acc) {
      clearSession();
      window.location.href = "../index.html";
      return null;
    }
    if (Array.isArray(allowedRoles) && !allowedRoles.includes(acc.role)) {
      window.location.href = getHomePageForRole(acc.role, false);
      return null;
    }
    return acc;
  }

  // Prefill cho luong dat lich tai kham
  function setBookingPrefill(data) {
    if (!data) {
      localStorage.removeItem(PREFILL_KEY);
    } else {
      localStorage.setItem(PREFILL_KEY, JSON.stringify(data));
    }
  }

  function consumeBookingPrefill() {
    try {
      const raw = localStorage.getItem(PREFILL_KEY);
      localStorage.removeItem(PREFILL_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  // Kiem tra quyen RBAC
  function hasPermission(db, role, feature, action) {
    if (role === "Quản trị viên") return true;
    const rolePerm = db.permissions && db.permissions[role];
    if (!rolePerm || !rolePerm[feature]) return false;
    return Boolean(rolePerm[feature][action]);
  }

  // Tieu chi nghiep vu thoi gian va phong kham
  function isWithinShift(time, shiftKey) {
    const shift = window.ClinicData.SHIFTS[shiftKey];
    if (!shift) return false;
    return time >= shift.start && time < shift.end;
  }

  function getShiftKeyForTime(time) {
    return time < "12:00" ? "morning" : "afternoon";
  }

  function isSlotBusyReported(db, doctorId, date, time) {
    return (db.busyList || []).some(
      (b) => b.doctorId === doctorId && b.date === date && isWithinShift(time, b.shift)
    );
  }

  function findDoctorScheduleForTime(db, doctorId, date, time) {
    return db.schedules.find(
      (s) => s.doctorId === doctorId && s.date === date && isWithinShift(time, s.shift)
    ) || null;
  }

  function checkSlot(db, doctorId, date, time, ignoreId, strictAllPending) {
    const doctor = db.doctors.find((d) => d.id === doctorId);
    if (!doctor || !doctor.active) {
      return { error: "Bác sĩ không tồn tại hoặc đã ngừng hoạt động.", room: "" };
    }
    if (isSlotBusyReported(db, doctorId, date, time)) {
      return { error: "Bác sĩ đã báo bận vào ca làm việc này.", room: "" };
    }
    const schedule = findDoctorScheduleForTime(db, doctorId, date, time);
    if (!schedule) {
      return { error: "Bác sĩ không có lịch làm việc vào thời điểm này.", room: "" };
    }
    const blockingStatuses = strictAllPending
      ? ["ChoXacNhan", "DaXacNhan", "DangKham"]
      : ["DaXacNhan", "DangKham"];
    const conflict = db.appointments.some(
      (a) =>
        a.id !== ignoreId &&
        a.doctorId === doctorId &&
        a.date === date &&
        a.time === time &&
        blockingStatuses.includes(a.status)
    );
    if (conflict) {
      return { error: "Bác sĩ đã có lịch khám khác vào khung giờ này.", room: schedule.room };
    }
    return { error: "", room: schedule.room };
  }

  function getAvailableSlots(db, doctorId, date, ignoreId) {
    const doctor = db.doctors.find((d) => d.id === doctorId);
    if (!doctor || !doctor.active || !date) return [];
    const doctorSchedules = db.schedules.filter((s) => s.doctorId === doctorId && s.date === date);
    if (doctorSchedules.length === 0) return [];

    const slots = [];
    window.ClinicData.TIME_SLOTS.forEach((time) => {
      const matched = doctorSchedules.find((s) => isWithinShift(time, s.shift));
      if (!matched) return;
      if (isSlotBusyReported(db, doctorId, date, time)) return;
      const occupied = db.appointments.some(
        (a) =>
          a.id !== ignoreId &&
          a.doctorId === doctorId &&
          a.date === date &&
          a.time === time &&
          ["ChoXacNhan", "DaXacNhan", "DangKham"].includes(a.status)
      );
      if (!occupied) {
        slots.push({ time, room: matched.room, shift: matched.shift });
      }
    });
    return slots;
  }

  function hoursUntil(dateStr, timeStr) {
    const dt = new Date(`${dateStr}T${timeStr}:00`);
    return (dt.getTime() - Date.now()) / 3600000;
  }

  function getClsPrice(serviceName) {
    const found = window.ClinicData.CLS_SERVICES.find((s) => s.name === serviceName);
    return found ? found.price : 100000;
  }

  function getSpecialtyName(db, id) {
    return db.specialties.find((s) => s.id === id)?.name || "Chưa rõ";
  }

  function getDoctorById(db, id) {
    return db.doctors.find((d) => d.id === id) || null;
  }

  function getDoctorName(db, id) {
    return getDoctorById(db, id)?.name || "Chưa phân công";
  }

  function onExternalChange(callback) {
    window.addEventListener("storage", (event) => {
      if (event.key === DB_KEY || event.key === SESSION_KEY) {
        callback();
      }
    });
  }

  window.ClinicStore = {
    DB_KEY,
    SESSION_KEY,
    pad2,
    todayStr,
    addDaysStr,
    formatDate,
    formatCurrency,
    getInitials,
    nextId,
    loadDB,
    saveDB,
    resetDB,
    getSession,
    setSession,
    clearSession,
    getCurrentAccount,
    getHomePageForRole,
    requireAuth,
    setBookingPrefill,
    consumeBookingPrefill,
    hasPermission,
    isWithinShift,
    getShiftKeyForTime,
    isSlotBusyReported,
    findDoctorScheduleForTime,
    checkSlot,
    getAvailableSlots,
    hoursUntil,
    getClsPrice,
    getSpecialtyName,
    getDoctorById,
    getDoctorName,
    onExternalChange,
  };
})();
