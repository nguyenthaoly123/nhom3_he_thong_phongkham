/*
 * js/doctor.js
 * Cong lam viec cua bac si: lich bieu, bao ban (>= 24 gio), danh sach cho,
 * va man hinh kham benh 5 the (lich su y te, tham kham, can lam sang, ket luan, ke don).
 * Dong bo truc tiep voi localStorage (dat lich, tru ton kho, khoa benh an, tra phieu cho benh nhan).
 */

(function () {
  const {
    loadDB, saveDB, requireAuth, todayStr, addDaysStr, formatDate,
    getDoctorById, getSpecialtyName, getInitials, isWithinShift,
    getClsPrice, hoursUntil, onExternalChange,
  } = window.ClinicStore;
  const { SHIFTS, STATUS_TEXT, CLS_SERVICES } = window.ClinicData;
  const { escapeHtml, showToast, renderHeader, exportElementToPdf, icon } = window.ClinicUI;

  const account = requireAuth(["Bác sĩ"]);
  if (!account) return;

  const doctorId = account.linkedId || "BS001";
  const main = document.getElementById("app-main");

  let view = "schedule"; // schedule | waiting | exam
  let currentApptId = null;
  let examTab = "exam"; // history | exam | cls | conclusion | rx
  let pickedHistoryId = null;

  // Trang thai tam cho ke don va tim thuoc
  let drugSearch = "";
  let selectedDrugId = null;
  let rxError = "";
  let clsDraftResults = {};

  function updateHeader() {
    renderHeader({
      account,
      roleLabel: "Bác sĩ",
      navItems: [
        { key: "schedule", label: "Lịch biểu", active: view === "schedule" },
        { key: "waiting", label: "Danh sách chờ", active: view === "waiting" },
        { key: "exam", label: "Khám bệnh", active: view === "exam", disabled: !currentApptId },
      ],
      onNavClick: (key) => {
        if (key === "exam" && !currentApptId) return;
        view = key;
        render();
      },
    });
  }

  function ensureRecord(appt) {
    if (!appt.record) {
      appt.record = {
        symptoms: appt.symptoms || "",
        pulse: "",
        bloodPressure: "",
        temperature: "",
        cls: [],
        diagnosis: "",
        advice: "",
        recheckDate: "",
        saved: false,
        prescription: [],
        services: [],
      };
    }
    return appt.record;
  }

  function renderScheduleView(db) {
    const today = todayStr();
    const myDoctor = getDoctorById(db, doctorId);
    const myTodayAppts = db.appointments
      .filter((a) => a.doctorId === doctorId && a.date === today && a.status !== "DaHuy")
      .sort((a, b) => a.time.localeCompare(b.time));

    const myUpcomingAppts = db.appointments
      .filter(
        (a) =>
          a.doctorId === doctorId &&
          a.date > today &&
          ["ChoXacNhan", "DaXacNhan", "CanDieuPhoi"].includes(a.status)
      )
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const myBusy = (db.busyList || [])
      .filter((b) => b.doctorId === doctorId)
      .sort((a, b) => (a.date + a.shift).localeCompare(b.date + b.shift));

    const defaultBusyDate = addDaysStr(2);

    const todayRows =
      myTodayAppts.length > 0
        ? myTodayAppts
            .map(
              (a) => `
              <tr>
                <td><strong>${escapeHtml(a.time)}</strong></td>
                <td><span class="code-badge">${escapeHtml(a.id)}</span></td>
                <td><strong>${escapeHtml(a.patient)}</strong><br /><span class="muted">${escapeHtml(a.phone)}</span></td>
                <td>${escapeHtml(a.room || "-")}</td>
                <td>${escapeHtml(a.symptoms)}</td>
                <td><span class="tag ${escapeHtml(a.status)}">${escapeHtml(STATUS_TEXT[a.status] || a.status)}</span></td>
              </tr>`
            )
            .join("")
        : `<tr><td colspan="6">Hôm nay chưa có ca khám nào được phân công.</td></tr>`;

    const upcomingRows =
      myUpcomingAppts.length > 0
        ? myUpcomingAppts
            .map(
              (a) => `
              <tr>
                <td>${formatDate(a.date)} · <strong>${escapeHtml(a.time)}</strong></td>
                <td><span class="code-badge">${escapeHtml(a.id)}</span></td>
                <td>${escapeHtml(a.patient)}</td>
                <td>${escapeHtml(a.room || "-")}</td>
                <td><span class="tag ${escapeHtml(a.status)}">${escapeHtml(STATUS_TEXT[a.status] || a.status)}</span></td>
              </tr>`
            )
            .join("")
        : `<tr><td colspan="5">Chưa có lịch hẹn sắp tới.</td></tr>`;

    const busyHtml =
      myBusy.length > 0
        ? `<ul class="doc-busy-list">
            ${myBusy
              .map(
                (b) => `
                <li>
                  <span>${formatDate(b.date)} - ${escapeHtml(SHIFTS[b.shift]?.label || b.shift)}</span>
                  <button type="button" class="btn-ghost btn-sm" data-remove-busy="${escapeHtml(b.id)}">Hủy báo bận</button>
                </li>`
              )
              .join("")}
          </ul>`
        : `<p class="muted" style="margin:10px 0 0;">Chưa có ca báo bận nào.</p>`;

    main.innerHTML = `
      <div class="page-heading">
        <h1>Lịch biểu hôm nay — ${escapeHtml(myDoctor?.name || account.fullName)}</h1>
        <p>${formatDate(today)} · ${escapeHtml(getSpecialtyName(db, myDoctor?.specialtyId))} · Tổng ca hôm nay: <strong>${myTodayAppts.length}</strong></p>
      </div>

      <div class="card">
        <div class="card-section-header">
          <h2>Ca khám hôm nay</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Giờ</th><th>Mã</th><th>Bệnh nhân</th><th>Phòng</th><th>Lý do khám</th><th>Trạng thái</th></tr>
            </thead>
            <tbody>${todayRows}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-section-header">
          <h2>Các lịch hẹn sắp tới</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Thời gian</th><th>Mã</th><th>Bệnh nhân</th><th>Phòng</th><th>Trạng thái</th></tr>
            </thead>
            <tbody>${upcomingRows}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-section-header">
          <h2>Đăng ký báo bận</h2>
        </div>
        <p class="muted" style="margin-top:-4px;margin-bottom:14px;">
          Báo bận phải thực hiện trước ít nhất 24 giờ. Các lịch hẹn đang chờ hoặc đã xác nhận trong ca đó sẽ tự động chuyển sang <strong>Cần điều phối</strong> để quản trị viên và bệnh nhân xử lý.
        </p>

        <form class="form-row-flex" id="busy-form">
          <div class="form-field">
            <label for="busy-date">Ngày bận</label>
            <input id="busy-date" type="date" min="${addDaysStr(1)}" value="${defaultBusyDate}" required />
          </div>
          <div class="form-field">
            <label for="busy-shift">Ca làm việc</label>
            <select id="busy-shift">
              ${Object.entries(SHIFTS)
                .map(([key, s]) => `<option value="${escapeHtml(key)}">${escapeHtml(s.label)}</option>`)
                .join("")}
            </select>
          </div>
          <button type="submit" class="btn-primary">Báo bận</button>
        </form>

        ${busyHtml}
      </div>
    `;

    main.querySelector("#busy-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const date = main.querySelector("#busy-date").value;
      const shift = main.querySelector("#busy-shift").value;
      if (!date) {
        showToast("Vui lòng chọn ngày báo bận.", "error");
        return;
      }
      const startTime = SHIFTS[shift].start;
      if (hoursUntil(date, startTime) < 24) {
        showToast("Báo bận phải thực hiện trước ít nhất 24 giờ.", "error");
        return;
      }

      const freshDB = loadDB();
      freshDB.busyList = freshDB.busyList || [];
      const dup = freshDB.busyList.some(
        (b) => b.doctorId === doctorId && b.date === date && b.shift === shift
      );
      if (dup) {
        showToast("Bạn đã báo bận ca này rồi.", "warning");
        return;
      }

      freshDB.busyList.push({
        id: `BB${Date.now()}`,
        doctorId,
        date,
        shift,
      });

      let affectedCount = 0;
      freshDB.appointments.forEach((a) => {
        if (
          a.doctorId === doctorId &&
          a.date === date &&
          isWithinShift(a.time, shift) &&
          ["ChoXacNhan", "DaXacNhan"].includes(a.status)
        ) {
          a.status = "CanDieuPhoi";
          a.note = `Bác sĩ báo bận ${SHIFTS[shift].label} ngày ${formatDate(date)} - cần điều phối hoặc dời lịch.`;
          affectedCount += 1;
        }
      });

      saveDB(freshDB);
      showToast(
        affectedCount > 0
          ? `Đã báo bận. Có ${affectedCount} lịch hẹn đã chuyển sang Cần điều phối.`
          : "Đã báo bận. Không có lịch hẹn nào bị ảnh hưởng.",
        "success",
        5500
      );
      render();
    });

    main.querySelectorAll("button[data-remove-busy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const busyId = btn.dataset.removeBusy;
        const freshDB = loadDB();
        freshDB.busyList = (freshDB.busyList || []).filter((b) => b.id !== busyId);
        saveDB(freshDB);
        showToast("Đã hủy đăng ký báo bận.", "info");
        render();
      });
    });
  }

  function renderWaitingView(db) {
    const today = todayStr();
    const list = db.appointments
      .filter(
        (a) =>
          a.doctorId === doctorId &&
          a.date === today &&
          ["DaXacNhan", "DangKham"].includes(a.status)
      )
      .sort((a, b) => a.time.localeCompare(b.time));

    const cardsHtml =
      list.length > 0
        ? list
            .map(
              (a) => `
              <article class="doc-patient-card ${a.status === "DangKham" ? "in-progress" : ""}">
                <div class="doc-patient-info">
                  <div class="doc-queue-time">
                    ${escapeHtml(a.time)}
                    <span>${escapeHtml(a.room || "-")}</span>
                  </div>
                  <div class="avatar large">${escapeHtml(getInitials(a.patient))}</div>
                  <div>
                    <h2>${escapeHtml(a.patient)} <span class="muted">(${escapeHtml(a.patientId)})</span></h2>
                    <p>Mã ${escapeHtml(a.id)} · ${escapeHtml(a.phone)} · Giờ hẹn ${escapeHtml(a.time)} · Phòng ${escapeHtml(a.room || "-")}</p>
                    <span class="doc-reason">${escapeHtml(a.symptoms)}</span>
                  </div>
                </div>
                ${
                  a.status === "DangKham"
                    ? `<button type="button" class="btn-secondary" data-continue="${escapeHtml(a.id)}">Đang khám - tiếp tục</button>`
                    : `<button type="button" class="btn-primary" data-start="${escapeHtml(a.id)}">Bắt đầu khám</button>`
                }
              </article>`
            )
            .join("")
        : `
        <div class="empty-box">
          <div class="empty-icon">${icon("clipboard", "icon-lg")}</div>
          <h3>Không có bệnh nhân đang chờ</h3>
          <p>Các ca khám đã được quản trị viên xác nhận trong ngày hôm nay sẽ xuất hiện tại đây.</p>
        </div>`;

    main.innerHTML = `
      <div class="page-heading">
        <h1>Danh sách chờ khám</h1>
        <p>Bệnh nhân đã xác nhận ngày ${formatDate(today)}, sắp xếp theo khung giờ hẹn</p>
      </div>
      <div class="doc-list">${cardsHtml}</div>
    `;

    main.querySelectorAll("button[data-start]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.start;
        const freshDB = loadDB();
        const running = freshDB.appointments.find(
          (a) => a.doctorId === doctorId && a.status === "DangKham" && a.id !== id
        );
        if (running) {
          showToast(
            `Bạn đang khám bệnh nhân ${running.patient} (${running.id}). Vui lòng hoàn tất ca này trước.`,
            "warning",
            5000
          );
          return;
        }
        const appt = freshDB.appointments.find((a) => a.id === id);
        if (!appt) return;
        appt.status = "DangKham";
        ensureRecord(appt);
        saveDB(freshDB);
        currentApptId = id;
        examTab = "exam";
        drugSearch = "";
        selectedDrugId = null;
        rxError = "";
        view = "exam";
        render();
      });
    });

    main.querySelectorAll("button[data-continue]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentApptId = btn.dataset.continue;
        examTab = "exam";
        drugSearch = "";
        selectedDrugId = null;
        rxError = "";
        view = "exam";
        render();
      });
    });
  }

  function renderExamView(db) {
    const appt = db.appointments.find((a) => a.id === currentApptId);
    if (!appt) {
      view = "waiting";
      renderWaitingView(db);
      return;
    }

    const record = ensureRecord(appt);
    const locked = appt.status === "HoanThanh";
    const doc = getDoctorById(db, doctorId);

    const tabs = [
      ["history", "Lịch sử y tế"],
      ["exam", "Thăm khám"],
      ["cls", "Cận lâm sàng"],
      ["conclusion", "Kết luận và Bệnh án"],
      ["rx", "Kê đơn thuốc"],
    ];

    let bodyHtml = "";

    if (examTab === "history") {
      const done = db.appointments
        .filter((a) => a.patientId === appt.patientId && a.status === "HoanThanh" && a.id !== appt.id && a.record)
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

      if (done.length === 0) {
        bodyHtml = `<p class="muted">Bệnh nhân chưa có lịch sử khám nào tại phòng khám.</p>`;
      } else {
        const picked = done.find((d) => d.id === pickedHistoryId) || done[0];
        pickedHistoryId = picked.id;
        const medsText = (picked.record.prescription || []).length
          ? picked.record.prescription.map((m) => `${m.name} x ${m.total} ${m.unit}`).join("; ")
          : "Không kê đơn";
        bodyHtml = `
          <p class="muted" style="margin-top:0;">Chọn ngày khám để xem chi tiết (đồng bộ từ tất cả bác sĩ):</p>
          <div class="actions-group" style="margin-bottom:14px;">
            ${done
              .map(
                (d) =>
                  `<button type="button" class="${d.id === picked.id ? "btn-primary" : "btn-secondary"} btn-sm" data-pick-hist="${escapeHtml(d.id)}">${formatDate(d.date)} (${escapeHtml(d.id)})</button>`
              )
              .join("")}
          </div>
          <div class="doc-detail-box">
            <p><strong>Bác sĩ khám:</strong> ${escapeHtml(getDoctorById(db, picked.doctorId)?.name || "")}</p>
            <p><strong>Chẩn đoán:</strong> ${escapeHtml(picked.record.diagnosis)}</p>
            <p><strong>Đơn thuốc:</strong> ${escapeHtml(medsText)}</p>
            <p><strong>Lời dặn:</strong> ${escapeHtml(picked.record.advice || "Không có")}</p>
          </div>`;
      }
    } else if (examTab === "exam") {
      bodyHtml = `
        <div class="form-field">
          <label for="ex-symptoms">Triệu chứng lâm sàng</label>
          <textarea id="ex-symptoms" rows="4" ${locked ? "disabled" : ""}>${escapeHtml(record.symptoms)}</textarea>
        </div>
        <div class="exam-vitals-panel">
          <div class="exam-vitals-title">Chỉ số sinh hiệu</div>
          <div class="grid-3">
            <div class="form-field">
              <label for="ex-pulse">Nhịp tim (lần/phút)</label>
              <input id="ex-pulse" type="text" ${locked ? "disabled" : ""} value="${escapeHtml(record.pulse)}" placeholder="VD: 80" />
            </div>
            <div class="form-field">
              <label for="ex-bp">Huyết áp (mmHg)</label>
              <input id="ex-bp" type="text" ${locked ? "disabled" : ""} value="${escapeHtml(record.bloodPressure)}" placeholder="VD: 120/80" />
            </div>
            <div class="form-field">
              <label for="ex-temp">Nhiệt độ (°C)</label>
              <input id="ex-temp" type="text" ${locked ? "disabled" : ""} value="${escapeHtml(record.temperature)}" placeholder="VD: 37.0" />
            </div>
          </div>
        </div>
        ${!locked ? `<p class="muted" style="margin:0;">Thông tin thăm khám tự động lưu tạm vào hệ thống khi bạn nhập.</p>` : ""}
      `;
    } else if (examTab === "cls") {
      const formHtml = !locked
        ? `
        <div class="form-row-flex">
          <div class="form-field">
            <label for="cls-type">Loại chỉ định</label>
            <select id="cls-type">
              ${CLS_SERVICES.map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} (${s.price.toLocaleString("vi-VN")} đ)</option>`).join("")}
            </select>
          </div>
          <div class="form-field grow">
            <label for="cls-note">Yêu cầu kỹ thuật</label>
            <input id="cls-note" type="text" placeholder="Không bắt buộc" />
          </div>
          <button type="button" class="btn-primary" id="btn-send-cls">Gửi chỉ định</button>
        </div>`
        : "";

      const clsTable =
        (record.cls || []).length === 0
          ? `<p class="muted">Chưa có chỉ định cận lâm sàng nào. Nếu ca khám không cần, bạn có thể chuyển thẳng sang thẻ Kết luận và Bệnh án.</p>`
          : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Loại chỉ định</th><th>Yêu cầu</th><th>Trạng thái</th><th>Kết quả</th>${!locked ? "<th></th>" : ""}</tr></thead>
              <tbody>
                ${record.cls
                  .map(
                    (c) => `
                    <tr>
                      <td><strong>${escapeHtml(c.type)}</strong><br /><span class="muted">${(c.price || getClsPrice(c.type)).toLocaleString("vi-VN")} đ</span></td>
                      <td>${escapeHtml(c.note || "-")}</td>
                      <td><span class="tag ${escapeHtml(c.status)}">${c.status === "ChoKetQua" ? "Chờ kết quả" : "Đã có kết quả"}</span></td>
                      <td>
                        ${
                          c.status === "DaHoanThanh"
                            ? escapeHtml(c.result)
                            : locked
                            ? "-"
                            : `
                            <div class="cls-inline-row">
                              <input type="text" data-cls-res="${c.id}" value="${escapeHtml(clsDraftResults[c.id] || "")}" placeholder="Nhập kết quả trả về" />
                              <button type="button" class="btn-secondary btn-sm" data-cls-receive="${c.id}">Nhận kết quả</button>
                            </div>`
                        }
                      </td>
                      ${
                        !locked
                          ? `<td><button type="button" class="btn-danger btn-sm" data-cls-del="${c.id}">Xóa</button></td>`
                          : ""
                      }
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>`;
      bodyHtml = formHtml + clsTable;
    } else if (examTab === "conclusion") {
      bodyHtml = `
        <div class="form-field">
          <label for="c-diagnosis">Chẩn đoán chính (bắt buộc)</label>
          <input id="c-diagnosis" type="text" ${locked ? "disabled" : ""} value="${escapeHtml(record.diagnosis)}" placeholder="VD: Viêm họng cấp" />
        </div>
        <div class="form-field">
          <label for="c-advice">Lời dặn của bác sĩ</label>
          <textarea id="c-advice" rows="4" ${locked ? "disabled" : ""} placeholder="Hướng dẫn dùng thuốc, nghỉ ngơi...">${escapeHtml(record.advice)}</textarea>
        </div>
        <div class="form-field" style="max-width:260px;">
          <label for="c-recheck">Ngày hẹn tái khám (không bắt buộc)</label>
          <input id="c-recheck" type="date" min="${addDaysStr(1)}" ${locked ? "disabled" : ""} value="${escapeHtml(record.recheckDate || "")}" />
        </div>
        <div class="doc-switch-row">
          ${!locked ? `<button type="button" class="btn-primary" id="btn-save-record">Lưu bệnh án</button>` : ""}
          ${record.saved ? `<span class="ok-text">${icon("checkCircle", "icon-sm")}<span>Đã lưu bệnh án</span></span>` : `<span class="muted">Cần lưu bệnh án (có chẩn đoán chính) trước khi hoàn tất ca khám.</span>`}
        </div>
      `;
    } else if (examTab === "rx") {
      const kw = drugSearch.trim().toLowerCase();
      const foundDrugs = kw
        ? db.drugs.filter(
            (d) =>
              d.active &&
              (d.name.toLowerCase().includes(kw) || d.ingredient.toLowerCase().includes(kw))
          )
        : [];
      const selectedDrug = db.drugs.find((d) => d.id === selectedDrugId) || null;

      const pickerHtml = !locked
        ? `
        <div class="form-field">
          <label for="rx-search">Tìm thuốc trong kho (chỉ hiện thuốc đang sử dụng)</label>
          <input id="rx-search" type="text" value="${escapeHtml(drugSearch)}" placeholder="Nhập tên thuốc hoặc hoạt chất..." />
        </div>
        ${
          kw && foundDrugs.length === 0
            ? `<p class="error-text" style="margin-bottom:12px;">Không tìm thấy thuốc phù hợp trong kho.</p>`
            : ""
        }
        ${
          foundDrugs.length > 0
            ? `<div class="doc-drug-results">${foundDrugs
                .map(
                  (d) =>
                    `<div class="doc-drug-item ${selectedDrugId === d.id ? "picked" : ""}" data-pick-drug="${escapeHtml(d.id)}">
                      <span><strong>${escapeHtml(d.name)}</strong> · ${escapeHtml(d.ingredient)}</span>
                      <span class="code-badge">còn ${d.stock} ${escapeHtml(d.unit)}</span>
                    </div>`
                )
                .join("")}</div>`
            : ""
        }
        ${
          selectedDrug
            ? `
          <div class="doc-detail-box">
            <p>Đang kê: <strong>${escapeHtml(selectedDrug.name)}</strong> (còn ${selectedDrug.stock} ${escapeHtml(selectedDrug.unit)})</p>
            <div class="grid-4">
              <div class="form-field">
                <label for="rx-usage">Cách dùng</label>
                <input id="rx-usage" type="text" placeholder="VD: sau ăn" />
              </div>
              <div class="form-field">
                <label for="rx-per-time">Số lượng / lần</label>
                <input id="rx-per-time" type="number" min="1" value="1" />
              </div>
              <div class="form-field">
                <label for="rx-times-day">Số lần / ngày</label>
                <input id="rx-times-day" type="number" min="1" value="2" />
              </div>
              <div class="form-field">
                <label for="rx-days">Số ngày</label>
                <input id="rx-days" type="number" min="1" value="5" />
              </div>
            </div>
            <p>Tổng số lượng: <strong class="rx-total-badge" id="rx-total-preview">10 ${escapeHtml(selectedDrug.unit)}</strong></p>
            <button type="button" class="btn-primary btn-sm" id="btn-add-rx-line">${icon("plus", "icon-sm")}<span>Thêm vào đơn</span></button>
          </div>`
            : ""
        }
        `
        : "";

      const rxRows =
        (record.prescription || []).length === 0
          ? `<tr><td colspan="${locked ? 3 : 4}">Chưa có thuốc trong đơn.</td></tr>`
          : record.prescription
              .map(
                (line, idx) => `
                <tr>
                  <td>${escapeHtml(line.name)}</td>
                  <td>${line.perTime} ${escapeHtml(line.unit)} × ${line.timesPerDay} lần/ngày × ${line.days} ngày${line.usage ? ` (${escapeHtml(line.usage)})` : ""}</td>
                  <td><strong>${line.total} ${escapeHtml(line.unit)}</strong></td>
                  ${!locked ? `<td class="no-pdf"><button type="button" class="btn-secondary btn-sm" data-rx-del="${idx}">Xóa</button></td>` : ""}
                </tr>`
              )
              .join("");

      bodyHtml = `
        ${pickerHtml}
        ${rxError ? `<p class="error-text" style="font-size:13px;font-weight:600;">${escapeHtml(rxError)}</p>` : ""}

        <div class="doc-print-area print-only-card" id="prescription-pdf">
          <h2>ĐƠN THUỐC</h2>
          <p><strong>Phòng khám An Tâm</strong> · Mã ca khám: ${escapeHtml(appt.id)} · Ngày: ${formatDate(appt.date)}</p>
          <p><strong>Bệnh nhân:</strong> ${escapeHtml(appt.patient)} (${escapeHtml(appt.patientId)}) · <strong>Chẩn đoán:</strong> ${escapeHtml(record.diagnosis || "(chưa nhập)")}</p>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Thuốc</th><th>Cách dùng</th><th>Tổng</th>${!locked ? `<th class="no-pdf"></th>` : ""}</tr>
              </thead>
              <tbody>${rxRows}</tbody>
            </table>
          </div>
          <p><strong>Lời dặn:</strong> ${escapeHtml(record.advice || "Không có")}</p>
          ${record.recheckDate ? `<p><strong>Ngày tái khám dự kiến:</strong> ${formatDate(record.recheckDate)}</p>` : ""}
          <p><strong>Bác sĩ kê đơn:</strong> ${escapeHtml(doc?.name || account.fullName)}</p>
        </div>

        <div class="actions-group no-pdf">
          ${!locked ? `<button type="button" class="btn-primary" id="btn-finish-exam">${icon("checkCircle", "icon-sm")}<span>Hoàn tất ca khám</span></button>` : ""}
          <button type="button" class="btn-secondary" id="btn-rx-pdf">${icon("download", "icon-sm")}<span>Tải đơn thuốc PDF</span></button>
        </div>
      `;
    }

    main.innerHTML = `
      <div class="no-pdf">
        <button type="button" class="back-button" id="btn-back-waiting">${icon("arrowLeft", "icon-sm")}<span>Quay lại danh sách chờ</span></button>
        <div class="exam-patient-banner">
          <h1>Khám bệnh: ${escapeHtml(appt.patient)}</h1>
          <div class="exam-meta-pills">
            <span class="exam-meta-pill">Mã BN: <strong>${escapeHtml(appt.patientId)}</strong></span>
            <span class="exam-meta-pill">SĐT: <strong>${escapeHtml(appt.phone)}</strong></span>
            <span class="exam-meta-pill">Mã lịch: <strong>${escapeHtml(appt.id)}</strong></span>
            <span class="exam-meta-pill">Giờ hẹn: <strong>${escapeHtml(appt.time)}</strong></span>
            <span class="exam-meta-pill">Phòng: <strong>${escapeHtml(appt.room || "-")}</strong></span>
          </div>
        </div>
      </div>

      ${
        locked
          ? `<div class="notice success no-pdf">
              ${icon("checkCircle", "icon-sm")}
              <div class="notice-content">Ca khám đã hoàn tất, bệnh án đã được khóa chỉnh sửa và đã đồng bộ sang Lịch sử khám của bệnh nhân.</div>
            </div>`
          : ""
      }

      <div class="tabs no-pdf">
        ${tabs
          .map(
            ([k, label]) =>
              `<button type="button" class="tab-btn ${examTab === k ? "active" : ""}" data-exam-tab="${k}">${escapeHtml(label)}</button>`
          )
          .join("")}
      </div>

      <div class="card">${bodyHtml}</div>
    `;

    main.querySelector("#btn-back-waiting").addEventListener("click", () => {
      view = "waiting";
      render();
    });

    main.querySelectorAll("button[data-exam-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        examTab = btn.dataset.examTab;
        rxError = "";
        render();
      });
    });

    // Helper persist record field changes
    function mutateAppt(fn) {
      const freshDB = loadDB();
      const target = freshDB.appointments.find((a) => a.id === currentApptId);
      if (!target || target.status === "HoanThanh") return;
      ensureRecord(target);
      fn(target, freshDB);
      saveDB(freshDB);
    }

    if (examTab === "history") {
      main.querySelectorAll("button[data-pick-hist]").forEach((btn) => {
        btn.addEventListener("click", () => {
          pickedHistoryId = btn.dataset.pickHist;
          render();
        });
      });
    } else if (examTab === "exam" && !locked) {
      const bindAutoSave = (selector, field) => {
        const el = main.querySelector(selector);
        if (el) {
          el.addEventListener("input", () => {
            mutateAppt((t) => {
              t.record[field] = el.value;
            });
          });
        }
      };
      bindAutoSave("#ex-symptoms", "symptoms");
      bindAutoSave("#ex-pulse", "pulse");
      bindAutoSave("#ex-bp", "bloodPressure");
      bindAutoSave("#ex-temp", "temperature");
    } else if (examTab === "cls" && !locked) {
      main.querySelector("#btn-send-cls").addEventListener("click", () => {
        const type = main.querySelector("#cls-type").value;
        const note = main.querySelector("#cls-note").value.trim();
        mutateAppt((t) => {
          t.record.cls.push({
            id: Date.now(),
            type,
            note,
            result: "",
            status: "ChoKetQua",
            price: getClsPrice(type),
          });
        });
        showToast(`Đã gửi chỉ định: ${type}.`, "success");
        render();
      });

      main.querySelectorAll("input[data-cls-res]").forEach((inp) => {
        inp.addEventListener("input", () => {
          clsDraftResults[inp.dataset.clsRes] = inp.value;
        });
      });

      main.querySelectorAll("button[data-cls-receive]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.clsReceive);
          const val = (clsDraftResults[id] || "").trim();
          if (!val) {
            showToast("Vui lòng nhập kết quả trước khi bấm Nhận kết quả.", "error");
            return;
          }
          mutateAppt((t) => {
            const item = t.record.cls.find((c) => c.id === id);
            if (item) {
              item.result = val;
              item.status = "DaHoanThanh";
            }
          });
          delete clsDraftResults[id];
          showToast("Đã nhận kết quả cận lâm sàng.", "success");
          render();
        });
      });

      main.querySelectorAll("button[data-cls-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.clsDel);
          mutateAppt((t) => {
            t.record.cls = t.record.cls.filter((c) => c.id !== id);
          });
          render();
        });
      });
    } else if (examTab === "conclusion" && !locked) {
      const diagInput = main.querySelector("#c-diagnosis");
      const advInput = main.querySelector("#c-advice");
      const recheckInput = main.querySelector("#c-recheck");

      const markUnsaved = () => {
        mutateAppt((t) => {
          t.record.diagnosis = diagInput.value;
          t.record.advice = advInput.value;
          t.record.recheckDate = recheckInput.value;
          t.record.saved = false;
        });
      };
      diagInput.addEventListener("input", markUnsaved);
      advInput.addEventListener("input", markUnsaved);
      recheckInput.addEventListener("change", markUnsaved);

      main.querySelector("#btn-save-record").addEventListener("click", () => {
        if (!diagInput.value.trim()) {
          showToast('Vui lòng nhập "Chẩn đoán chính" để lưu bệnh án.', "error");
          return;
        }
        mutateAppt((t) => {
          t.record.diagnosis = diagInput.value.trim();
          t.record.advice = advInput.value.trim();
          t.record.recheckDate = recheckInput.value;
          t.record.saved = true;
        });
        showToast("Đã lưu bệnh án.", "success");
        render();
      });
    } else if (examTab === "rx") {
      if (!locked) {
        const searchInput = main.querySelector("#rx-search");
        searchInput.addEventListener("input", () => {
          drugSearch = searchInput.value;
          selectedDrugId = null;
          rxError = "";
          const pos = searchInput.selectionStart;
          render();
          const newInp = main.querySelector("#rx-search");
          if (newInp) {
            newInp.focus();
            newInp.setSelectionRange(pos, pos);
          }
        });

        main.querySelectorAll(".doc-drug-item").forEach((el) => {
          el.addEventListener("click", () => {
            selectedDrugId = el.dataset.pickDrug;
            rxError = "";
            render();
          });
        });

        const perTimeInp = main.querySelector("#rx-per-time");
        const timesInp = main.querySelector("#rx-times-day");
        const daysInp = main.querySelector("#rx-days");
        const preview = main.querySelector("#rx-total-preview");
        const pickedDrug = db.drugs.find((d) => d.id === selectedDrugId);

        if (perTimeInp && timesInp && daysInp && preview && pickedDrug) {
          const calcTotal = () => {
            const total = Number(perTimeInp.value) * Number(timesInp.value) * Number(daysInp.value);
            preview.textContent = `${total > 0 ? total : 0} ${pickedDrug.unit}`;
          };
          perTimeInp.addEventListener("input", calcTotal);
          timesInp.addEventListener("input", calcTotal);
          daysInp.addEventListener("input", calcTotal);

          main.querySelector("#btn-add-rx-line").addEventListener("click", () => {
            const usage = main.querySelector("#rx-usage").value.trim();
            const perTime = Number(perTimeInp.value);
            const timesPerDay = Number(timesInp.value);
            const days = Number(daysInp.value);
            const total = perTime * timesPerDay * days;

            if (!(perTime > 0 && timesPerDay > 0 && days > 0 && total > 0)) {
              rxError = "Số lượng, số lần/ngày và số ngày phải lớn hơn 0.";
              render();
              return;
            }

            const freshDB = loadDB();
            const freshDrug = freshDB.drugs.find((d) => d.id === selectedDrugId);
            const freshAppt = freshDB.appointments.find((a) => a.id === currentApptId);
            const already = (freshAppt.record?.prescription || [])
              .filter((l) => l.drugId === freshDrug.id)
              .reduce((s, l) => s + l.total, 0);

            if (already + total > freshDrug.stock) {
              rxError = `Vượt quá tồn kho. ${freshDrug.name} chỉ còn ${freshDrug.stock} ${freshDrug.unit} (đã kê ${already}).`;
              render();
              return;
            }

            ensureRecord(freshAppt);
            freshAppt.record.prescription.push({
              drugId: freshDrug.id,
              name: freshDrug.name,
              unit: freshDrug.unit,
              usage,
              perTime,
              timesPerDay,
              days,
              total,
            });
            saveDB(freshDB);
            rxError = "";
            drugSearch = "";
            selectedDrugId = null;
            showToast(`Đã thêm ${freshDrug.name} vào đơn.`, "success");
            render();
          });
        }

        main.querySelectorAll("button[data-rx-del]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.rxDel);
            mutateAppt((t) => {
              t.record.prescription = t.record.prescription.filter((_, i) => i !== idx);
            });
            render();
          });
        });

        main.querySelector("#btn-finish-exam").addEventListener("click", () => {
          const freshDB = loadDB();
          const target = freshDB.appointments.find((a) => a.id === currentApptId);
          if (!target) return;
          ensureRecord(target);
          if (!target.record.saved || !target.record.diagnosis.trim()) {
            rxError = "Vui lòng lưu bệnh án (có Chẩn đoán chính) ở thẻ Kết luận và Bệnh án trước khi hoàn tất.";
            render();
            return;
          }
          if (!window.confirm("Hoàn tất ca khám? Hệ thống sẽ trừ tồn kho thuốc, khóa bệnh án và trả phiếu khám cho bệnh nhân.")) {
            return;
          }

          // Kiem tra va tru ton kho thuoc
          for (const line of target.record.prescription) {
            const drug = freshDB.drugs.find((d) => d.id === line.drugId);
            if (!drug || drug.stock < line.total) {
              rxError = `Không đủ tồn kho cho thuốc ${line.name}. Vui lòng kiểm tra lại.`;
              render();
              return;
            }
          }
          target.record.prescription.forEach((line) => {
            const drug = freshDB.drugs.find((d) => d.id === line.drugId);
            if (drug) {
              drug.stock -= line.total;
              drug.used = true;
            }
          });

          // Tao hoa don dich vu tu dong tu gia kham bac si + chi dinh CLS
          const myDoc = getDoctorById(freshDB, doctorId);
          const services = [
            { name: `Phí khám bệnh (${myDoc?.name || account.fullName})`, price: myDoc?.price || 250000 },
          ];
          (target.record.cls || []).forEach((c) => {
            services.push({ name: c.type, price: c.price || getClsPrice(c.type) });
          });
          target.record.services = services;
          target.status = "HoanThanh";
          saveDB(freshDB);

          rxError = "";
          showToast("Đã hoàn tất ca khám! Tồn kho đã được trừ và phiếu khám đã gửi về Lịch sử khám của bệnh nhân.", "success", 6000);
          render();
        });
      }

      main.querySelector("#btn-rx-pdf").addEventListener("click", (e) => {
        const safeDate = formatDate(appt.date).replaceAll("/", "-");
        exportElementToPdf("prescription-pdf", `Don-thuoc-${appt.id}-${safeDate}.pdf`, e.currentTarget);
      });
    }
  }

  function render() {
    updateHeader();
    const db = loadDB();
    if (view === "waiting") renderWaitingView(db);
    else if (view === "exam") renderExamView(db);
    else renderScheduleView(db);
  }

  onExternalChange(() => render());
  render();
})();
