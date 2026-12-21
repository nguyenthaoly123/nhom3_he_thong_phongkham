/*
 * js/data.js
 * Du lieu mau chuan hoa cho Phong kham An Tam.
 * Da dong bo ma phong kham (P101, P102, P201), ma lich hen (PK...),
 * trang thai, gia kham bac si, chuyen khoa va danh muc thuoc giua cac vai tro.
 */

(function () {
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function addDaysStr(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  const SHIFTS = {
    morning: { label: "Ca sáng (07:00 - 12:00)", start: "07:00", end: "12:00" },
    afternoon: { label: "Ca chiều (13:00 - 17:00)", start: "13:00", end: "17:00" },
  };

  const ROOMS = ["P101", "P102", "P201"];

  const TIME_SLOTS = [];
  for (let h = 7; h <= 16; h++) {
    if (h === 12) continue;
    TIME_SLOTS.push(`${pad2(h)}:00`, `${pad2(h)}:30`);
  }

  const STATUS_TEXT = {
    ChoXacNhan: "Chờ xác nhận",
    DaXacNhan: "Đã xác nhận",
    DangKham: "Đang khám",
    HoanThanh: "Hoàn thành",
    CanDieuPhoi: "Cần điều phối",
    DaHuy: "Đã hủy",
  };

  const ACCOUNT_ROLES = ["Quản trị viên", "Bác sĩ", "Bệnh nhân"];
  const PERMISSION_ROLES = ["Quản trị viên", "Bác sĩ"];
  const PERMISSION_FEATURES = [
    "Lịch hẹn",
    "Chuyên khoa",
    "Danh mục thuốc",
    "Hồ sơ bác sĩ",
    "Tài khoản",
    "Phân quyền",
  ];
  const PERMISSION_ACTIONS = [
    ["view", "Xem"],
    ["add", "Thêm"],
    ["edit", "Sửa"],
    ["delete", "Xóa"],
    ["approve", "Xác nhận / Duyệt"],
  ];

  // Bang gia dich vu can lam sang thong nhat
  const CLS_SERVICES = [
    { name: "Xét nghiệm máu", price: 100000 },
    { name: "Công thức máu", price: 100000 },
    { name: "X-Quang", price: 120000 },
    { name: "Siêu âm", price: 150000 },
    { name: "Đo huyết áp", price: 30000 },
    { name: "Đo nhiệt độ", price: 20000 },
  ];

  function permRow(view, add, edit, del, approve) {
    return { view, add, edit, delete: del, approve };
  }

  function createInitialSchedules() {
    const schedules = [];
    let counter = 1;
    // Tao lich lam viec tu hom nay den 7 ngay toi, khong trung bac si / khong trung phong
    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const date = addDaysStr(dayOffset);
      // Ca sang co dinh theo phong
      schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS001", date, shift: "morning", room: "P101" });
      schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS002", date, shift: "morning", room: "P102" });
      schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS004", date, shift: "morning", room: "P201" });
      // Ca chieu luon phien khong xung dot phong
      if (dayOffset % 2 === 0) {
        schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS001", date, shift: "afternoon", room: "P101" });
        schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS003", date, shift: "afternoon", room: "P102" });
      } else {
        schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS003", date, shift: "afternoon", room: "P101" });
        schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS002", date, shift: "afternoon", room: "P102" });
        schedules.push({ id: `LV${pad2(counter++)}`, doctorId: "BS004", date, shift: "afternoon", room: "P201" });
      }
    }
    return schedules;
  }

  function createSeedData() {
    const today = addDaysStr(0);
    const tomorrow = addDaysStr(1);
    const d2 = addDaysStr(2);
    const d3 = addDaysStr(3);
    const d4 = addDaysStr(4);
    const d5 = addDaysStr(5);
    const recheckUpcoming = addDaysStr(7);

    const specialties = [
      { id: "CK01", name: "Nội tổng quát", description: "Khám và điều trị bệnh nội khoa thông thường", active: true, fixed: true },
      { id: "CK02", name: "Da liễu", description: "Các bệnh về da, tóc, móng", active: true, fixed: false },
      { id: "CK03", name: "Tim mạch", description: "Tầm soát và điều trị bệnh tim mạch", active: true, fixed: false },
      { id: "CK04", name: "Nhi khoa", description: "Khám bệnh cho trẻ em", active: false, fixed: false },
    ];

    const doctors = [
      { id: "BS001", name: "BS. Nguyễn Văn An", initials: "NA", specialtyId: "CK01", title: "Thạc sĩ", experience: 10, degree: "Bác sĩ CKI", price: 300000, active: true },
      { id: "BS002", name: "BS. Trần Thị Bình", initials: "TB", specialtyId: "CK01", title: "Bác sĩ", experience: 7, degree: "Bác sĩ đa khoa", price: 250000, active: true },
      { id: "BS003", name: "BS. Lê Minh Châu", initials: "LC", specialtyId: "CK02", title: "Bác sĩ", experience: 5, degree: "Bác sĩ CKI", price: 200000, active: true },
      { id: "BS004", name: "BS. Phạm Quốc Huy", initials: "PH", specialtyId: "CK03", title: "Tiến sĩ", experience: 8, degree: "Bác sĩ CKII", price: 350000, active: true },
      { id: "BS005", name: "BS. Võ Văn Dũng", initials: "VD", specialtyId: "CK02", title: "Bác sĩ", experience: 3, degree: "Bác sĩ đa khoa", price: 220000, active: false },
    ];

    const patients = [
      { id: "BN001", fullName: "Trần Thị Mai", phone: "0901234567", email: "mai.tran@gmail.com" },
      { id: "BN002", fullName: "Lê Văn Hùng", phone: "0912345678", email: "hung.le@gmail.com" },
      { id: "BN003", fullName: "Phạm Thu Hà", phone: "0987654321", email: "ha.pham@gmail.com" },
      { id: "BN004", fullName: "Nguyễn Văn Nam", phone: "0933445566", email: "nam.nguyen@gmail.com" },
    ];

    const drugs = [
      { id: "T01", name: "Paracetamol 500mg", ingredient: "Paracetamol", unit: "Viên", strength: "500mg", group: "Giảm đau - hạ sốt", stock: 200, active: true, used: true },
      { id: "T02", name: "Amoxicillin 500mg", ingredient: "Amoxicillin", unit: "Viên", strength: "500mg", group: "Kháng sinh", stock: 60, active: true, used: true },
      { id: "T03", name: "Omeprazol 20mg", ingredient: "Omeprazol", unit: "Viên", strength: "20mg", group: "Tiêu hóa", stock: 10, active: true, used: true },
      { id: "T04", name: "Siro ho Prospan", ingredient: "Cao lá thường xuân", unit: "Chai", strength: "100ml", group: "Hô hấp", stock: 15, active: true, used: false },
      { id: "T05", name: "Vitamin C 500mg", ingredient: "Acid ascorbic", unit: "Viên", strength: "500mg", group: "Vitamin và khoáng chất", stock: 120, active: true, used: true },
      { id: "T06", name: "Cetirizine 10mg", ingredient: "Cetirizine", unit: "Viên", strength: "10mg", group: "Chống dị ứng", stock: 45, active: true, used: true },
    ];

    // Luu y: mat khau chi luu dang thu nghiem cuc bo cho ban demo giao dien,
    // trong he thong thuc te bat buoc bam mat khau phia may chu.
    const accounts = [
      { id: "TK01", fullName: "Quản trị viên hệ thống", username: "admin", email: "admin@antam.vn", phone: "0900000001", password: "admin123", role: "Quản trị viên", linkedId: null, active: true },
      { id: "TK02", fullName: "BS. Nguyễn Văn An", username: "bs.an", email: "bsan@antam.vn", phone: "0900000011", password: "123456", role: "Bác sĩ", linkedId: "BS001", active: true },
      { id: "TK03", fullName: "BS. Trần Thị Bình", username: "bs.binh", email: "bsbinh@antam.vn", phone: "0900000012", password: "123456", role: "Bác sĩ", linkedId: "BS002", active: true },
      { id: "TK04", fullName: "BS. Lê Minh Châu", username: "bs.chau", email: "bschau@antam.vn", phone: "0900000013", password: "123456", role: "Bác sĩ", linkedId: "BS003", active: true },
      { id: "TK05", fullName: "BS. Phạm Quốc Huy", username: "bs.huy", email: "bshuy@antam.vn", phone: "0900000014", password: "123456", role: "Bác sĩ", linkedId: "BS004", active: true },
      { id: "TK06", fullName: "Trần Thị Mai", username: "mai.tran", email: "mai.tran@gmail.com", phone: "0901234567", password: "123456", role: "Bệnh nhân", linkedId: "BN001", active: true },
      { id: "TK07", fullName: "Lê Văn Hùng", username: "hung.le", email: "hung.le@gmail.com", phone: "0912345678", password: "123456", role: "Bệnh nhân", linkedId: "BN002", active: true },
      { id: "TK08", fullName: "Phạm Thu Hà", username: "ha.pham", email: "ha.pham@gmail.com", phone: "0987654321", password: "123456", role: "Bệnh nhân", linkedId: "BN003", active: true },
    ];

    const permissions = {
      "Quản trị viên": {
        "Lịch hẹn": permRow(true, true, true, true, true),
        "Chuyên khoa": permRow(true, true, true, true, true),
        "Danh mục thuốc": permRow(true, true, true, true, true),
        "Hồ sơ bác sĩ": permRow(true, true, true, true, true),
        "Tài khoản": permRow(true, true, true, true, true),
        "Phân quyền": permRow(true, true, true, true, true),
      },
      "Bác sĩ": {
        "Lịch hẹn": permRow(true, false, false, false, false),
        "Chuyên khoa": permRow(true, false, false, false, false),
        "Danh mục thuốc": permRow(true, false, false, false, false),
        "Hồ sơ bác sĩ": permRow(true, false, false, false, false),
        "Tài khoản": permRow(false, false, false, false, false),
        "Phân quyền": permRow(false, false, false, false, false),
      },
    };

    const schedules = createInitialSchedules();

    const appointments = [
      // Ca kham hom nay cho BS001 (de test man hinh Bac si ngay khi dang nhap)
      {
        id: "PK0001", patientId: "BN001", patient: "Trần Thị Mai", phone: "0901234567",
        symptoms: "Ho kéo dài, sốt nhẹ", specialtyId: "CK01", doctorId: "BS001",
        date: today, time: "08:00", room: "P101", status: "DaXacNhan", note: "", cancelReason: "", record: null,
      },
      {
        id: "PK0002", patientId: "BN002", patient: "Lê Văn Hùng", phone: "0912345678",
        symptoms: "Đau dạ dày", specialtyId: "CK01", doctorId: "BS001",
        date: today, time: "09:00", room: "P101", status: "DaXacNhan", note: "", cancelReason: "", record: null,
      },
      {
        id: "PK0003", patientId: "BN003", patient: "Phạm Thu Hà", phone: "0987654321",
        symptoms: "Đau đầu, mất ngủ", specialtyId: "CK01", doctorId: "BS001",
        date: today, time: "14:00", room: "P101", status: "DaXacNhan", note: "", cancelReason: "", record: null,
      },
      // Lich sap toi: PK0004 va PK0005 co y trung khung gio de demo kiem tra trung lich o Admin
      {
        id: "PK0004", patientId: "BN001", patient: "Trần Thị Mai", phone: "0901234567",
        symptoms: "Tái khám định kỳ", specialtyId: "CK01", doctorId: "BS001",
        date: d2, time: "08:00", room: "P101", status: "DaXacNhan", note: "", cancelReason: "", record: null,
      },
      {
        id: "PK0005", patientId: "BN002", patient: "Lê Văn Hùng", phone: "0912345678",
        symptoms: "Đau âm ỉ vùng thượng vị", specialtyId: "CK01", doctorId: "BS001",
        date: d2, time: "08:00", room: "P101", status: "ChoXacNhan", note: "", cancelReason: "", record: null,
      },
      {
        id: "PK0006", patientId: "BN003", patient: "Phạm Thu Hà", phone: "0987654321",
        symptoms: "Nổi mẩn đỏ", specialtyId: "CK02", doctorId: "BS003",
        date: tomorrow, time: "14:00", room: "P101", status: "ChoXacNhan", note: "", cancelReason: "", record: null,
      },
      {
        id: "PK0007", patientId: "BN004", patient: "Nguyễn Văn Nam", phone: "0933445566",
        symptoms: "Hồi hộp, khó thở", specialtyId: "CK03", doctorId: "BS004",
        date: d3, time: "09:00", room: "P201", status: "ChoXacNhan", note: "", cancelReason: "", record: null,
      },
      {
        id: "PK0008", patientId: "BN001", patient: "Trần Thị Mai", phone: "0901234567",
        symptoms: "Khám tổng quát", specialtyId: "CK01", doctorId: "BS002",
        date: d4, time: "10:00", room: "P102", status: "DaXacNhan", note: "", cancelReason: "", record: null,
      },
      {
        id: "PK0009", patientId: "BN001", patient: "Trần Thị Mai", phone: "0901234567",
        symptoms: "Kiểm tra da dị ứng", specialtyId: "CK02", doctorId: "BS003",
        date: d5, time: "15:00", room: "P101", status: "DaXacNhan", note: "", cancelReason: "", record: null,
      },
      // Lich su kham da hoan thanh (dong bo gia kham, chuyen khoa, ma thuoc)
      {
        id: "PK0097", patientId: "BN001", patient: "Trần Thị Mai", phone: "0901234567",
        symptoms: "Đau đầu, mệt mỏi", specialtyId: "CK01", doctorId: "BS001",
        date: addDaysStr(-20), time: "08:30", room: "P101", status: "HoanThanh", note: "", cancelReason: "",
        record: {
          symptoms: "Đau đầu, mệt mỏi, rát họng",
          pulse: "82",
          bloodPressure: "118/76",
          temperature: "37.2",
          cls: [
            { id: 1001, type: "Công thức máu", note: "Kiểm tra bạch cầu", result: "Các chỉ số trong giới hạn bình thường", status: "DaHoanThanh", price: 100000 },
            { id: 1002, type: "Đo nhiệt độ", note: "", result: "37.2°C", status: "DaHoanThanh", price: 20000 },
          ],
          diagnosis: "Viêm họng cấp",
          advice: "Uống thuốc đúng liều. Nghỉ ngơi, uống nhiều nước. Nếu sốt cao hoặc triệu chứng kéo dài, hãy quay lại phòng khám.",
          recheckDate: recheckUpcoming,
          saved: true,
          prescription: [
            { drugId: "T01", name: "Paracetamol 500mg", unit: "Viên", usage: "sau ăn", perTime: 1, timesPerDay: 3, days: 5, total: 15 },
            { drugId: "T05", name: "Vitamin C 500mg", unit: "Viên", usage: "sau ăn sáng/trưa", perTime: 1, timesPerDay: 2, days: 5, total: 10 },
          ],
          services: [
            { name: "Phí khám bệnh (BS. Nguyễn Văn An)", price: 300000 },
            { name: "Công thức máu", price: 100000 },
            { name: "Đo nhiệt độ", price: 20000 },
          ],
        },
      },
      {
        id: "PK0098", patientId: "BN001", patient: "Trần Thị Mai", phone: "0901234567",
        symptoms: "Ngứa và nổi mẩn đỏ", specialtyId: "CK02", doctorId: "BS003",
        date: addDaysStr(-45), time: "09:00", room: "P102", status: "HoanThanh", note: "", cancelReason: "",
        record: {
          symptoms: "Ngứa rải rác ở cẳng tay, nổi mẩn đỏ nhẹ",
          pulse: "78",
          bloodPressure: "120/80",
          temperature: "36.7",
          cls: [],
          diagnosis: "Viêm da dị ứng",
          advice: "Tránh tiếp xúc với các tác nhân gây dị ứng. Không tự ý sử dụng thuốc ngoài đơn.",
          recheckDate: "",
          saved: true,
          prescription: [
            { drugId: "T06", name: "Cetirizine 10mg", unit: "Viên", usage: "trước khi ngủ", perTime: 1, timesPerDay: 1, days: 7, total: 7 },
          ],
          services: [
            { name: "Phí khám bệnh (BS. Lê Minh Châu)", price: 200000 },
          ],
        },
      },
      {
        id: "PK0099", patientId: "BN002", patient: "Lê Văn Hùng", phone: "0912345678",
        symptoms: "Đau vùng thượng vị sau ăn", specialtyId: "CK01", doctorId: "BS001",
        date: addDaysStr(-30), time: "10:00", room: "P101", status: "HoanThanh", note: "", cancelReason: "",
        record: {
          symptoms: "Ợ chua, đau rát vùng thượng vị",
          pulse: "80",
          bloodPressure: "122/80",
          temperature: "36.6",
          cls: [],
          diagnosis: "Viêm dạ dày",
          advice: "Ăn uống đúng giờ, hạn chế đồ cay nóng và chất kích thích.",
          recheckDate: "",
          saved: true,
          prescription: [
            { drugId: "T03", name: "Omeprazol 20mg", unit: "Viên", usage: "trước ăn sáng 30 phút", perTime: 1, timesPerDay: 2, days: 7, total: 14 },
          ],
          services: [
            { name: "Phí khám bệnh (BS. Nguyễn Văn An)", price: 300000 },
          ],
        },
      },
      {
        id: "PK0100", patientId: "BN001", patient: "Trần Thị Mai", phone: "0901234567",
        symptoms: "Khám sức khỏe định kỳ", specialtyId: "CK01", doctorId: "BS001",
        date: addDaysStr(-5), time: "08:00", room: "P101", status: "HoanThanh", note: "", cancelReason: "",
        record: {
          symptoms: "Không có triệu chứng bất thường",
          pulse: "76",
          bloodPressure: "120/80",
          temperature: "36.6",
          cls: [
            { id: 1003, type: "Đo huyết áp", note: "", result: "120/80 mmHg", status: "DaHoanThanh", price: 30000 },
          ],
          diagnosis: "Sức khỏe ổn định",
          advice: "Duy trì chế độ ăn uống và sinh hoạt lành mạnh.",
          recheckDate: "",
          saved: true,
          prescription: [],
          services: [
            { name: "Phí khám bệnh (BS. Nguyễn Văn An)", price: 300000 },
            { name: "Đo huyết áp", price: 30000 },
          ],
        },
      },
    ];

    return {
      version: 2,
      specialties,
      doctors,
      patients,
      drugs,
      accounts,
      permissions,
      schedules,
      busyList: [],
      appointments,
    };
  }

  window.ClinicData = {
    SHIFTS,
    ROOMS,
    TIME_SLOTS,
    STATUS_TEXT,
    ACCOUNT_ROLES,
    PERMISSION_ROLES,
    PERMISSION_FEATURES,
    PERMISSION_ACTIONS,
    CLS_SERVICES,
    addDaysStr,
    createSeedData,
  };
})();
