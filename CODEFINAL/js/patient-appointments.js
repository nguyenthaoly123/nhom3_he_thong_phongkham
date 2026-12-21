/*
 * js/patient-appointments.js
 * Xem danh sach lich hen sap toi cua benh nhan dang dang nhap;
 * ho tro doi lich va huy lich voi rang buoc truoc gio kham it nhat 24 gio.
 */

(function () {
  const {
    loadDB, saveDB, requireAuth, addDaysStr, formatDate, getSpecialtyName,
    getDoctorById, getInitials, hoursUntil, getAvailableSlots, checkSlot, onExternalChange,
  } = window.ClinicStore;
  const { STATUS_TEXT } = window.ClinicData;
  const { escapeHtml, showToast, renderHeader, openModal, icon } = window.ClinicUI;

  const account = requireAuth(["Bệnh nhân"]);
  if (!account) return;

  const patientId = account.linkedId || "BN001";
  const main = document.getElementById("app-main");
  let activeTab = "active"; // active | cancelled

  renderHeader({
    account,
    roleLabel: "Bệnh nhân",
    navItems: [
      { label: "Tìm bác sĩ", href: "patient-booking.html" },
      { label: "Lịch hẹn", href: "patient-appointments.html", active: true },
      { label: "Lịch sử khám", href: "patient-history.html" },
    ],
  });

  function openCancelModal(appt, db) {
    const doctor = getDoctorById(db, appt.doctorId);
    openModal(
      `
      <h2>Hủy lịch hẹn ${escapeHtml(appt.id)}?</h2>
      <div class="modal-info">
        <strong>${formatDate(appt.date)} · ${escapeHtml(appt.time)}</strong>
        <p>${escapeHtml(doctor?.name || "Chưa phân công")} · Phòng ${escapeHtml(appt.room || "Đang xếp")}</p>
      </div>
      <div class="form-field">
        <label for="cancel-reason">Lý do hủy (không bắt buộc)</label>
        <select id="cancel-reason">
          <option>Bận việc đột xuất</option>
          <option>Không còn nhu cầu khám</option>
          <option>Muốn đổi bác sĩ</option>
          <option>Lý do khác</option>
        </select>
      </div>
      <div class="notice warning" style="margin-bottom:0;">
        ${icon("alertTriangle", "icon-sm")}
        <div class="notice-content">Chỉ được hủy lịch khám trước giờ hẹn ít nhất 24 giờ.</div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn-ghost" id="btn-keep">Giữ lịch</button>
        <button type="button" class="btn-danger-solid" id="btn-confirm-cancel">Xác nhận hủy</button>
      </div>
      `,
      (root, close) => {
        root.querySelector("#btn-keep").addEventListener("click", close);
        root.querySelector("#btn-confirm-cancel").addEventListener("click", () => {
          const reason = root.querySelector("#cancel-reason").value;
          const freshDB = loadDB();
          const target = freshDB.appointments.find((a) => a.id === appt.id);
          if (!target) {
            close();
            return;
          }
          if (target.status !== "CanDieuPhoi" && hoursUntil(target.date, target.time) < 24) {
            showToast("Bạn chỉ được hủy lịch trước giờ khám ít nhất 24 giờ.", "error");
            close();
            render();
            return;
          }
          target.status = "DaHuy";
          target.cancelReason = reason;
          target.note = `Bệnh nhân hủy: ${reason}`;
          saveDB(freshDB);
          close();
          showToast(`Đã hủy lịch hẹn ${target.id} thành công.`, "success");
          render();
        });
      }
    );
  }

  function openRescheduleModal(appt, db) {
    const doctor = getDoctorById(db, appt.doctorId);
    const minDate = addDaysStr(1);
    let pickedDate = appt.date >= minDate ? appt.date : minDate;

    function buildSlotOptions(dateStr) {
      const slots = getAvailableSlots(loadDB(), appt.doctorId, dateStr, appt.id);
      if (slots.length === 0) return `<option value="">Không có giờ trống ngày này</option>`;
      return (
        `<option value="">-- Chọn giờ khám --</option>` +
        slots
          .map(
            (s) =>
              `<option value="${escapeHtml(s.time)}" ${s.time === appt.time && dateStr === appt.date ? "selected" : ""}>${escapeHtml(s.time)} (Phòng ${escapeHtml(s.room)})</option>`
          )
          .join("")
      );
    }

    openModal(
      `
      <h2>Đổi lịch hẹn ${escapeHtml(appt.id)}</h2>
      <div class="modal-info">
        <strong>Lịch hiện tại</strong>
        <p>${formatDate(appt.date)} · ${escapeHtml(appt.time)} · Phòng ${escapeHtml(appt.room || "-")}</p>
        <p>${escapeHtml(doctor?.name || "")}</p>
      </div>
      <form id="reschedule-form">
        <div class="form-field">
          <label for="new-date">Chọn ngày mới</label>
          <input id="new-date" type="date" min="${minDate}" value="${escapeHtml(pickedDate)}" required />
        </div>
        <div class="form-field">
          <label for="new-time">Chọn khung giờ còn trống</label>
          <select id="new-time" required>${buildSlotOptions(pickedDate)}</select>
        </div>
        <div class="notice warning" style="margin-bottom:0;">
          ${icon("alertTriangle", "icon-sm")}
          <div class="notice-content">Lịch mới phải cách thời điểm hiện tại ít nhất 24 giờ và bác sĩ còn trống lịch.</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-ghost" id="btn-cancel-rs">Quay lại</button>
          <button type="submit" class="btn-primary">Xác nhận đổi lịch</button>
        </div>
      </form>
      `,
      (root, close) => {
        const dateInput = root.querySelector("#new-date");
        const timeSelect = root.querySelector("#new-time");

        dateInput.addEventListener("change", () => {
          timeSelect.innerHTML = buildSlotOptions(dateInput.value);
        });

        root.querySelector("#btn-cancel-rs").addEventListener("click", close);

        root.querySelector("#reschedule-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const newDate = dateInput.value;
          const newTime = timeSelect.value;
          if (!newDate || !newTime) {
            showToast("Vui lòng chọn ngày và khung giờ mới.", "error");
            return;
          }
          if (hoursUntil(newDate, newTime) < 24) {
            showToast("Lịch mới phải cách thời điểm hiện tại ít nhất 24 giờ.", "error");
            return;
          }
          const freshDB = loadDB();
          const target = freshDB.appointments.find((a) => a.id === appt.id);
          if (!target) {
            close();
            return;
          }
          const check = checkSlot(freshDB, target.doctorId, newDate, newTime, target.id, true);
          if (check.error) {
            showToast(`Không thể đổi lịch: ${check.error}`, "error");
            return;
          }

          target.date = newDate;
          target.time = newTime;
          target.room = check.room;
          target.status = "ChoXacNhan";
          target.note = "Bệnh nhân đã yêu cầu đổi lịch, chờ xác nhận lại.";
          saveDB(freshDB);
          close();
          showToast("Đổi lịch thành công! Lịch hẹn đã chuyển sang chờ xác nhận lại.", "success");
          render();
        });
      }
    );
  }

  function render() {
    const db = loadDB();
    const mine = db.appointments.filter((a) => a.patientId === patientId);

    const activeList = mine
      .filter((a) => ["ChoXacNhan", "DaXacNhan", "DangKham", "CanDieuPhoi"].includes(a.status))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const cancelledList = mine
      .filter((a) => a.status === "DaHuy")
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

    const pendingCount = activeList.filter((a) => a.status === "ChoXacNhan").length;
    const confirmedCount = activeList.filter((a) => a.status === "DaXacNhan").length;
    const dispatchCount = activeList.filter((a) => a.status === "CanDieuPhoi").length;

    const shown = activeTab === "active" ? activeList : cancelledList;

    const cardsHtml =
      shown.length > 0
        ? shown
            .map((appt) => {
              const doc = getDoctorById(db, appt.doctorId);
              const specName = getSpecialtyName(db, appt.specialtyId);
              const isLockedTime =
                appt.status === "DangKham" ||
                (appt.status !== "CanDieuPhoi" && hoursUntil(appt.date, appt.time) < 24);
              const editable = appt.status !== "DaHuy" && appt.status !== "DangKham" && !isLockedTime;

              let noteHtml = "";
              if (appt.status === "CanDieuPhoi") {
                noteHtml = `<div class="appointment-deadline-note danger">Lịch cần điều phối hoặc dời lịch: ${escapeHtml(appt.note || "Bác sĩ có thay đổi lịch trực.")} Bạn có thể chủ động đổi lịch hoặc hủy lịch.</div>`;
              } else if (appt.status === "DangKham") {
                noteHtml = `<div class="appointment-deadline-note">Ca khám đang diễn ra tại phòng ${escapeHtml(appt.room || "-")}.</div>`;
              } else if (appt.status !== "DaHuy" && isLockedTime) {
                noteHtml = `<div class="appointment-deadline-note">Không thể đổi hoặc hủy trực tuyến vì lịch khám còn dưới 24 giờ.</div>`;
              } else if (appt.status === "DaHuy" && (appt.cancelReason || appt.note)) {
                noteHtml = `<div class="appointment-deadline-note danger">${escapeHtml(appt.note || appt.cancelReason)}</div>`;
              }

              return `
              <article class="appointment-card">
                <div class="avatar large">${escapeHtml(doc?.initials || getInitials(doc?.name || ""))}</div>
                <div class="appointment-main-info">
                  <div class="appointment-date">${icon("calendar", "icon-sm")}<span>${formatDate(appt.date)} · ${escapeHtml(appt.time)}</span> <span class="code-badge">${escapeHtml(appt.id)}</span></div>
                  <h2>${escapeHtml(doc?.name || "Chưa phân công")}</h2>
                  <p>${escapeHtml(specName)} · Phòng ${escapeHtml(appt.room || "Chưa xếp")} · Lý do: ${escapeHtml(appt.symptoms)}</p>
                  <span class="tag ${escapeHtml(appt.status)}">${escapeHtml(STATUS_TEXT[appt.status] || appt.status)}</span>
                </div>

                ${
                  appt.status !== "DaHuy"
                    ? `
                <div class="actions-group">
                  <button type="button" class="btn-secondary btn-sm" data-reschedule="${escapeHtml(appt.id)}" ${editable ? "" : "disabled"}>Đổi lịch</button>
                  <button type="button" class="btn-danger btn-sm" data-cancel="${escapeHtml(appt.id)}" ${editable ? "" : "disabled"}>Hủy lịch</button>
                </div>`
                    : ""
                }
                ${noteHtml}
              </article>`;
            })
            .join("")
        : `
        <div class="empty-box">
          <div class="empty-icon">${icon("calendar", "icon-lg")}</div>
          <h2>${activeTab === "active" ? "Bạn chưa có lịch hẹn sắp tới" : "Không có lịch hẹn đã hủy"}</h2>
          <p>${activeTab === "active" ? "Hãy tìm bác sĩ và đặt lịch khám mới." : "Các lịch hẹn bạn hoặc phòng khám hủy sẽ lưu tại đây."}</p>
          ${activeTab === "active" ? `<a href="patient-booking.html" class="btn-primary">Tìm bác sĩ</a>` : ""}
        </div>`;

    main.innerHTML = `
      <div class="heading-row">
        <div>
          <h1>Lịch hẹn của tôi</h1>
          <p>Theo dõi, đổi hoặc hủy các lịch khám đã đặt</p>
        </div>
        <a href="patient-booking.html" class="btn-primary">${icon("plus", "icon-sm")}<span>Đặt lịch mới</span></a>
      </div>

      <div class="summary-strip">
        <div class="summary-card">
          <div class="summary-icon" aria-hidden="true">${icon("checkCircle")}</div>
          <div><strong>${confirmedCount}</strong><span>Đã xác nhận</span></div>
        </div>
        <div class="summary-card">
          <div class="summary-icon pending" aria-hidden="true">${icon("clock")}</div>
          <div><strong>${pendingCount}</strong><span>Chờ xác nhận</span></div>
        </div>
        ${
          dispatchCount > 0
            ? `
        <div class="summary-card">
          <div class="summary-icon dispatch" aria-hidden="true">${icon("alertTriangle")}</div>
          <div><strong>${dispatchCount}</strong><span>Cần điều phối / dời</span></div>
        </div>`
            : ""
        }
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn ${activeTab === "active" ? "active" : ""}" data-tab="active">Lịch sắp tới (${activeList.length})</button>
        <button type="button" class="tab-btn ${activeTab === "cancelled" ? "active" : ""}" data-tab="cancelled">Đã hủy (${cancelledList.length})</button>
      </div>

      <section>${cardsHtml}</section>
    `;

    main.querySelectorAll("button[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });

    main.querySelectorAll("button[data-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const appt = db.appointments.find((a) => a.id === btn.dataset.cancel);
        if (appt) openCancelModal(appt, db);
      });
    });

    main.querySelectorAll("button[data-reschedule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const appt = db.appointments.find((a) => a.id === btn.dataset.reschedule);
        if (appt) openRescheduleModal(appt, db);
      });
    });
  }

  onExternalChange(() => render());
  render();
})();
