/*
 * js/patient-history.js
 * Xem danh sach cac lan kham da hoan thanh cua benh nhan, chi tiet phieu kham 6 muc,
 * tai PDF bang html2pdf.js (co du phong in trinh duyet) va dat lich tai kham.
 */

(function () {
  const {
    loadDB, requireAuth, formatDate, formatCurrency, getSpecialtyName,
    getDoctorById, setBookingPrefill, onExternalChange,
  } = window.ClinicStore;
  const { escapeHtml, renderHeader, exportElementToPdf, icon, ICONS } = window.ClinicUI;

  const account = requireAuth(["Bệnh nhân"]);
  if (!account) return;

  const patientId = account.linkedId || "BN001";
  const main = document.getElementById("app-main");
  let selectedVisitId = null;

  renderHeader({
    account,
    roleLabel: "Bệnh nhân",
    navItems: [
      { label: "Tìm bác sĩ", href: "patient-booking.html" },
      { label: "Lịch hẹn", href: "patient-appointments.html" },
      { label: "Lịch sử khám", href: "patient-history.html", active: true },
    ],
  });

  function render() {
    const db = loadDB();
    const visits = db.appointments
      .filter((a) => a.patientId === patientId && a.status === "HoanThanh" && a.record)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

    if (visits.length === 0) {
      main.innerHTML = `
        <div class="page-heading">
          <h1>Lịch sử khám</h1>
          <p>Các ca khám đã hoàn thành sẽ tự động cập nhật tại đây</p>
        </div>
        <div class="empty-box">
          <div class="empty-icon">${icon("fileText", "icon-lg")}</div>
          <h3>Bạn chưa có lịch sử khám nào</h3>
          <p>Sau khi bác sĩ hoàn tất ca khám, phiếu khám và đơn thuốc sẽ hiển thị ngay lập tức.</p>
          <a href="patient-booking.html" class="btn-primary">Đặt lịch khám ngay</a>
        </div>
      `;
      return;
    }

    let selected = visits.find((v) => v.id === selectedVisitId);
    if (!selected) {
      selected = visits[0];
      selectedVisitId = selected.id;
    }

    const doc = getDoctorById(db, selected.doctorId);
    const specName = getSpecialtyName(db, selected.specialtyId);
    const rec = selected.record;
    const services = Array.isArray(rec.services) && rec.services.length > 0
      ? rec.services
      : [{ name: `Phí khám bệnh (${doc?.name || ""})`, price: doc?.price || 0 }];
    const totalService = services.reduce((sum, s) => sum + (Number(s.price) || 0), 0);

    const listHtml = visits
      .map((v) => {
        const vDoc = getDoctorById(db, v.doctorId);
        const vSpec = getSpecialtyName(db, v.specialtyId);
        return `
        <button type="button" class="history-item ${v.id === selected.id ? "selected" : ""}" data-visit-id="${escapeHtml(v.id)}">
          <strong>${formatDate(v.date)} - ${escapeHtml(v.time)}</strong>
          <span>${escapeHtml(vDoc?.name || "")}</span>
          <span>${escapeHtml(vSpec)}</span>
          <small class="tag HoanThanh" style="width:fit-content;margin-top:4px;">Hoàn thành</small>
        </button>`;
      })
      .join("");

    const clsRows =
      (rec.cls || []).length > 0
        ? `
        <div class="table-wrap">
          <table class="report-table">
            <thead><tr><th>Chỉ định</th><th>Kết quả</th></tr></thead>
            <tbody>
              ${rec.cls.map((t) => `<tr><td>${escapeHtml(t.type)}</td><td>${escapeHtml(t.result || "Chưa có kết quả")}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>`
        : `<p>Không có chỉ định cận lâm sàng.</p>`;

    const rxRows =
      (rec.prescription || []).length > 0
        ? `
        <div class="table-wrap">
          <table class="report-table">
            <thead><tr><th>Tên thuốc</th><th>Liều dùng</th><th>Tổng số lượng</th><th>Số ngày</th></tr></thead>
            <tbody>
              ${rec.prescription
                .map(
                  (m) => `
                  <tr>
                    <td>${escapeHtml(m.name)}</td>
                    <td>${m.perTime} ${escapeHtml(m.unit)} / lần · ${m.timesPerDay} lần / ngày${m.usage ? `<br /><span class="muted">${escapeHtml(m.usage)}</span>` : ""}</td>
                    <td>${m.total} ${escapeHtml(m.unit)}</td>
                    <td>${m.days} ngày</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`
        : `<p>Không có thuốc được kê.</p>`;

    const serviceRows = services
      .map((s) => `<tr><td>${escapeHtml(s.name)}</td><td>${formatCurrency(s.price)}</td></tr>`)
      .join("");

    const recheckHtml = rec.recheckDate
      ? `
      <p>Bác sĩ đề nghị tái khám vào ngày <strong>${formatDate(rec.recheckDate)}</strong>.</p>
      <div class="no-pdf" style="margin-top:10px;">
        <button type="button" class="btn-primary" id="btn-recheck">${icon("calendar", "icon-sm")}<span>Đặt lịch tái khám</span></button>
      </div>`
      : `<p>Bác sĩ không yêu cầu lịch tái khám.</p>`;

    const vitalsLine = [
      rec.pulse ? `Nhịp tim: ${rec.pulse} lần/phút` : "",
      rec.bloodPressure ? `Huyết áp: ${rec.bloodPressure} mmHg` : "",
      rec.temperature ? `Nhiệt độ: ${rec.temperature}°C` : "",
    ]
      .filter(Boolean)
      .join(" · ");

    main.innerHTML = `
      <div class="page-heading no-pdf">
        <h1>Lịch sử khám</h1>
        <p>Chọn một lần khám để xem chi tiết phiếu khám, đơn thuốc và hóa đơn dịch vụ</p>
      </div>

      <div class="history-layout">
        <aside class="history-list no-pdf">${listHtml}</aside>

        <section class="card print-only-card">
          <div class="history-detail-header no-pdf">
            <h3>Chi tiết lần khám ${formatDate(selected.date)} (${escapeHtml(selected.id)})</h3>
            <button type="button" class="btn-secondary btn-sm" id="btn-download-pdf">${icon("download", "icon-sm")}<span>Tải phiếu khám PDF</span></button>
          </div>

          <div id="medical-report" class="medical-report">
            <div class="report-heading">
              <div class="report-brand-row">${ICONS.cross}<h2>PHÒNG KHÁM AN TÂM</h2></div>
              <h3>PHIẾU KHÁM BỆNH VÀ ĐƠN THUỐC</h3>
              <p>Mã ca khám: ${escapeHtml(selected.id)} · Ngày khám: ${formatDate(selected.date)} - ${escapeHtml(selected.time)} · Phòng ${escapeHtml(selected.room || "-")}</p>
            </div>

            <div class="report-section">
              <h4>1. Thông tin ca khám</h4>
              <p><strong>Bệnh nhân:</strong> ${escapeHtml(selected.patient)} (${escapeHtml(selected.patientId)})</p>
              <p><strong>Bác sĩ:</strong> ${escapeHtml(doc?.name || "")}</p>
              <p><strong>Chuyên khoa:</strong> ${escapeHtml(specName)}</p>
              <p><strong>Lý do khám / triệu chứng:</strong> ${escapeHtml(rec.symptoms || selected.symptoms)}</p>
              ${vitalsLine ? `<p><strong>Sinh hiệu:</strong> ${escapeHtml(vitalsLine)}</p>` : ""}
            </div>

            <div class="report-section">
              <h4>2. Chẩn đoán và lời dặn</h4>
              <p><strong>Chẩn đoán chính:</strong> ${escapeHtml(rec.diagnosis)}</p>
              <p><strong>Lời dặn của bác sĩ:</strong> ${escapeHtml(rec.advice || "Không có")}</p>
            </div>

            <div class="report-section">
              <h4>3. Chỉ định cận lâm sàng và kết quả</h4>
              ${clsRows}
            </div>

            <div class="report-section">
              <h4>4. Đơn thuốc</h4>
              ${rxRows}
            </div>

            <div class="report-section">
              <h4>5. Hóa đơn dịch vụ</h4>
              <div class="table-wrap">
                <table class="report-table">
                  <thead><tr><th>Dịch vụ</th><th>Thành tiền</th></tr></thead>
                  <tbody>
                    ${serviceRows}
                    <tr class="total-row"><td>Tổng thanh toán</td><td>${formatCurrency(totalService)}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="report-section">
              <h4>6. Ngày tái khám</h4>
              ${recheckHtml}
            </div>

            <div class="report-footer">
              <p>Phiếu khám bệnh được lưu tại hệ thống Phòng khám An Tâm.</p>
            </div>
          </div>
        </section>
      </div>
    `;

    main.querySelectorAll("button[data-visit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedVisitId = btn.dataset.visitId;
        render();
      });
    });

    main.querySelector("#btn-download-pdf").addEventListener("click", (e) => {
      const safeDate = formatDate(selected.date).replaceAll("/", "-");
      exportElementToPdf("medical-report", `Phieu-kham-${selected.id}-${safeDate}.pdf`, e.currentTarget);
    });

    const recheckBtn = main.querySelector("#btn-recheck");
    if (recheckBtn) {
      recheckBtn.addEventListener("click", () => {
        setBookingPrefill({
          followUp: true,
          specialtyId: selected.specialtyId,
          doctorName: doc?.name || "",
          date: rec.recheckDate,
        });
        window.location.href = "patient-booking.html";
      });
    }
  }

  onExternalChange(() => render());
  render();
})();
