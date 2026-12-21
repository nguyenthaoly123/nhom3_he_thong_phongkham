/*
 * js/patient-booking.js
 * Tim bac si theo chuyen khoa, ten, ngay kham; hien thi khung gio trong thuc te
 * theo lich truc & lich hen da luu trong localStorage; ho tro dat lich tai kham.
 */

(function () {
  const {
    loadDB, saveDB, requireAuth, addDaysStr, formatDate, formatCurrency,
    getSpecialtyName, getAvailableSlots, checkSlot, consumeBookingPrefill,
    nextId, onExternalChange, getInitials,
  } = window.ClinicStore;
  const { escapeHtml, showToast, renderHeader, icon } = window.ClinicUI;

  const account = requireAuth(["Bệnh nhân"]);
  if (!account) return;

  const main = document.getElementById("app-main");
  const tomorrow = addDaysStr(1);

  const prefill = consumeBookingPrefill();
  const recheckExpired = Boolean(prefill && prefill.date && prefill.date < tomorrow);

  let state = {
    specialtyId: prefill?.specialtyId || "",
    doctorKeyword: prefill?.doctorName || "",
    date: prefill?.date && !recheckExpired ? prefill.date : tomorrow,
    sortBy: "price",
    searched: Boolean(prefill?.followUp),
    followUp: prefill?.followUp
      ? {
          doctorName: prefill.doctorName,
          date: prefill.date,
          expired: recheckExpired,
        }
      : null,
    selectedDoctorId: null,
    selectedTime: "",
    selectedRoom: "",
    fullName: account.fullName || "",
    phone: account.phone || "",
    symptoms: "",
  };

  renderHeader({
    account,
    roleLabel: "Bệnh nhân",
    navItems: [
      { label: "Tìm bác sĩ", href: "patient-booking.html", active: true },
      { label: "Lịch hẹn", href: "patient-appointments.html" },
      { label: "Lịch sử khám", href: "patient-history.html" },
    ],
  });

  function getFilteredDoctors(db) {
    const kw = state.doctorKeyword.trim().toLowerCase();
    return db.doctors
      .filter((doc) => doc.active)
      .filter((doc) => {
        const matchSpec = !state.specialtyId || doc.specialtyId === state.specialtyId;
        const matchName = !kw || doc.name.toLowerCase().includes(kw);
        return matchSpec && matchName;
      })
      .map((doc) => ({
        doctor: doc,
        slots: getAvailableSlots(db, doc.id, state.date, null),
      }))
      .sort((a, b) => {
        if (state.sortBy === "price") {
          return a.doctor.price - b.doctor.price;
        }
        const aTime = a.slots[0]?.time || "99:99";
        const bTime = b.slots[0]?.time || "99:99";
        return aTime.localeCompare(bTime);
      });
  }

  function renderSearchView(db) {
    const activeSpecs = db.specialties.filter((s) => s.active);
    const items = getFilteredDoctors(db);

    const followUpBanner = state.followUp
      ? `
      <div class="notice">
        ${icon("info", "icon-sm")}
        <div class="notice-content">
          <strong>Đặt lịch tái khám</strong> với ${escapeHtml(state.followUp.doctorName)}.
          Bác sĩ đề nghị tái khám vào ngày <strong>${formatDate(state.followUp.date)}</strong>.
          ${
            state.followUp.expired
              ? " Ngày này đã qua hoặc sát giờ hiện tại, hệ thống đã chọn mặc định ngày mai — bạn có thể đổi ngày mới."
              : ""
          }
        </div>
      </div>`
      : "";

    const listHtml =
      items.length > 0
        ? items
            .map(({ doctor, slots }) => {
              const specName = getSpecialtyName(db, doctor.specialtyId);
              const slotsHtml =
                slots.length > 0
                  ? slots
                      .map(
                        (s) =>
                          `<button type="button" class="time-button" data-doc="${escapeHtml(doctor.id)}" data-time="${escapeHtml(s.time)}" data-room="${escapeHtml(s.room)}" title="Phòng ${escapeHtml(s.room)}">${escapeHtml(s.time)}</button>`
                      )
                      .join("")
                  : `<span class="slot-empty-note">Hết giờ trống hoặc bác sĩ không trực ngày ${formatDate(state.date)}.</span>`;

              return `
              <article class="doctor-card">
                <div class="doctor-info">
                  <div class="avatar large">${escapeHtml(doctor.initials || getInitials(doctor.name))}</div>
                  <div class="doctor-details">
                    <h2>${escapeHtml(doctor.name)}</h2>
                    <div class="doctor-meta-row">
                      <span class="spec-pill">${escapeHtml(specName)}</span>
                    </div>
                    <p>${doctor.experience} năm kinh nghiệm · ${escapeHtml(doctor.title)}</p>
                    <div class="doctor-fee">
                      <span class="doctor-fee-label">Phí khám</span>
                      <strong class="doctor-fee-value">${formatCurrency(doctor.price)}</strong>
                    </div>
                  </div>
                </div>

                <div class="doctor-schedule">
                  <span class="schedule-label">${icon("clock", "icon-sm")}<span>Khung giờ còn trống (${formatDate(state.date)})</span></span>
                  <div class="time-list">${slotsHtml}</div>
                </div>

                <div class="doctor-cta">
                  <button
                    type="button"
                    class="btn-primary"
                    data-quick-doc="${escapeHtml(doctor.id)}"
                    ${slots.length === 0 ? "disabled" : ""}
                  >
                    Đặt lịch
                  </button>
                </div>
              </article>`;
            })
            .join("")
        : `
        <div class="empty-box">
          <div class="empty-icon">${icon("search", "icon-lg")}</div>
          <h3>Không tìm thấy bác sĩ</h3>
          <p>Bạn hãy thử chọn chuyên khoa, tên bác sĩ hoặc ngày khám khác.</p>
        </div>`;

    main.innerHTML = `
      <div class="page-heading">
        <h1>Tìm bác sĩ và khung giờ trống</h1>
        <p>Khung giờ hiển thị được đồng bộ trực tiếp theo lịch làm việc và các lịch hẹn đã đặt</p>
      </div>

      ${followUpBanner}

      <form class="search-box" id="search-form">
        <div class="form-field">
          <label for="f-spec">Chuyên khoa</label>
          <select id="f-spec">
            <option value="">Tất cả chuyên khoa</option>
            ${activeSpecs
              .map(
                (s) =>
                  `<option value="${escapeHtml(s.id)}" ${state.specialtyId === s.id ? "selected" : ""}>${escapeHtml(s.name)}</option>`
              )
              .join("")}
          </select>
        </div>

        <div class="form-field">
          <label for="f-doc-name">Tên bác sĩ</label>
          <input id="f-doc-name" type="text" placeholder="Nhập tên bác sĩ..." value="${escapeHtml(state.doctorKeyword)}" />
        </div>

        <div class="form-field">
          <label for="f-date">Ngày khám</label>
          <input id="f-date" type="date" min="${tomorrow}" value="${escapeHtml(state.date)}" required />
        </div>

        <button class="btn-primary search-submit-btn" type="submit">${icon("search", "icon-sm")}<span>Tìm bác sĩ</span></button>
      </form>

      <div class="result-toolbar">
        <span>${state.searched ? `Tìm thấy ${items.length} bác sĩ` : `${items.length} bác sĩ đang hoạt động`}</span>
        <div class="sort-control">
          <label for="sort-doctors">Sắp xếp:</label>
          <select id="sort-doctors">
            <option value="price" ${state.sortBy === "price" ? "selected" : ""}>Giá khám thấp nhất</option>
            <option value="time" ${state.sortBy === "time" ? "selected" : ""}>Giờ khám sớm nhất</option>
          </select>
        </div>
      </div>

      <div class="doctor-list">${listHtml}</div>
    `;

    main.querySelector("#search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.specialtyId = main.querySelector("#f-spec").value;
      state.doctorKeyword = main.querySelector("#f-doc-name").value;
      state.date = main.querySelector("#f-date").value || tomorrow;
      state.searched = true;
      render();
    });

    main.querySelector("#f-date").addEventListener("change", (e) => {
      state.date = e.target.value || tomorrow;
      render();
    });

    main.querySelector("#sort-doctors").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      render();
    });

    main.querySelectorAll(".time-button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedDoctorId = btn.dataset.doc;
        state.selectedTime = btn.dataset.time;
        state.selectedRoom = btn.dataset.room;
        render();
      });
    });

    main.querySelectorAll("button[data-quick-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const docId = btn.dataset.quickDoc;
        const freshSlots = getAvailableSlots(loadDB(), docId, state.date, null);
        if (freshSlots.length === 0) {
          showToast("Bác sĩ vừa hết khung giờ trống trong ngày này.", "warning");
          render();
          return;
        }
        state.selectedDoctorId = docId;
        state.selectedTime = freshSlots[0].time;
        state.selectedRoom = freshSlots[0].room;
        render();
      });
    });
  }

  function renderConfirmView(db) {
    const doctor = db.doctors.find((d) => d.id === state.selectedDoctorId);
    if (!doctor) {
      state.selectedDoctorId = null;
      renderSearchView(db);
      return;
    }
    const specName = getSpecialtyName(db, doctor.specialtyId);

    main.innerHTML = `
      <div class="page-heading">
        <button type="button" class="back-button" id="btn-back-search">${icon("arrowLeft", "icon-sm")}<span>Quay lại danh sách bác sĩ</span></button>
        <h1>Xác nhận đặt lịch khám</h1>
        <p>Vui lòng kiểm tra thông tin trước khi xác nhận</p>
      </div>

      <div class="confirm-layout">
        <section class="card confirm-summary-card">
          <div class="selected-doctor-info">
            <div class="avatar large">${escapeHtml(doctor.initials || getInitials(doctor.name))}</div>
            <div>
              <h2>${escapeHtml(doctor.name)}</h2>
              <p>${escapeHtml(specName)} · ${escapeHtml(doctor.title)}</p>
              <strong>${formatCurrency(doctor.price)}</strong>
            </div>
          </div>

          <div style="padding-top:16px;">
            <h3>Thông tin lịch khám</h3>
            <div class="appointment-detail"><span>Ngày khám</span><strong>${formatDate(state.date)}</strong></div>
            <div class="appointment-detail"><span>Khung giờ</span><strong>${escapeHtml(state.selectedTime)}</strong></div>
            <div class="appointment-detail"><span>Phòng khám</span><strong>${escapeHtml(state.selectedRoom)}</strong></div>
            <div class="appointment-detail"><span>Chuyên khoa</span><strong>${escapeHtml(specName)}</strong></div>
            <div class="appointment-detail total-price"><span>Phí khám dự kiến</span><strong>${formatCurrency(doctor.price)}</strong></div>
          </div>

          <div class="notice" style="margin-top:18px;margin-bottom:0;">
            ${icon("info", "icon-sm")}
            <div class="notice-content">Vui lòng đến trước giờ khám khoảng 15 phút để làm thủ tục tiếp nhận.</div>
          </div>
        </section>

        <form class="card" id="confirm-booking-form">
          <h2>Thông tin bệnh nhân</h2>

          <div class="form-field">
            <label for="b-name">Họ và tên</label>
            <input id="b-name" type="text" required value="${escapeHtml(state.fullName)}" placeholder="Nhập họ và tên" />
          </div>

          <div class="form-field">
            <label for="b-phone">Số điện thoại</label>
            <input id="b-phone" type="tel" required maxlength="10" value="${escapeHtml(state.phone)}" placeholder="0xxxxxxxxx" />
          </div>

          <div class="form-field">
            <label for="b-symptoms">Mô tả triệu chứng</label>
            <textarea id="b-symptoms" rows="4" placeholder="Mô tả triệu chứng hoặc lý do khám...">${escapeHtml(state.symptoms)}</textarea>
          </div>

          <div class="notice warning">
            ${icon("alertTriangle", "icon-sm")}
            <div class="notice-content">
              Lịch hẹn sau khi đặt sẽ chuyển sang trạng thái <strong>Chờ xác nhận</strong> và hiển thị ngay tại phân hệ Quản trị viên.
            </div>
          </div>

          <button class="btn-primary" style="width:100%;padding:12px;" type="submit">Xác nhận đặt lịch</button>
          <p class="muted" style="text-align:center;margin:12px 0 0;">
            Dữ liệu được lưu trữ trực tiếp trong trình duyệt và đồng bộ với các vai trò khác.
          </p>
        </form>
      </div>
    `;

    main.querySelector("#btn-back-search").addEventListener("click", () => {
      state.selectedDoctorId = null;
      state.selectedTime = "";
      state.selectedRoom = "";
      render();
    });

    main.querySelector("#confirm-booking-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fullName = main.querySelector("#b-name").value.trim();
      const phone = main.querySelector("#b-phone").value.trim();
      const symptoms = main.querySelector("#b-symptoms").value.trim() || "Khám theo yêu cầu";

      if (!fullName || !phone) {
        showToast("Vui lòng nhập đầy đủ họ tên và số điện thoại.", "error");
        return;
      }
      if (!/^0\d{9}$/.test(phone)) {
        showToast("Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.", "error");
        return;
      }

      const freshDB = loadDB();
      const check = checkSlot(freshDB, doctor.id, state.date, state.selectedTime, null, true);
      if (check.error) {
        showToast(`Không thể đặt lịch: ${check.error}`, "error", 5500);
        state.selectedDoctorId = null;
        render();
        return;
      }

      const newId = nextId("PK", freshDB.appointments, 4);
      const patientId = account.linkedId || "BN001";
      freshDB.appointments.push({
        id: newId,
        patientId,
        patient: fullName,
        phone,
        symptoms,
        specialtyId: doctor.specialtyId,
        doctorId: doctor.id,
        date: state.date,
        time: state.selectedTime,
        room: check.room || state.selectedRoom,
        status: "ChoXacNhan",
        note: "",
        cancelReason: "",
        record: null,
      });
      saveDB(freshDB);

      showToast(
        `Đặt lịch thành công! Mã ${newId} · ${doctor.name} · ${formatDate(state.date)} lúc ${state.selectedTime}.`,
        "success",
        6000
      );

      state.followUp = null;
      state.selectedDoctorId = null;
      state.selectedTime = "";
      state.selectedRoom = "";
      state.symptoms = "";
      render();
    });
  }

  function render() {
    const db = loadDB();
    if (state.selectedDoctorId) renderConfirmView(db);
    else renderSearchView(db);
  }

  onExternalChange(() => render());
  render();
})();
