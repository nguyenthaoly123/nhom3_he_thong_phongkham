/*
 * js/admin.js
 * Phan he Quan tri vien.
 * Quan ly lich hen, chuyen khoa, danh muc thuoc, ho so va lich truc bac si,
 * tai khoan va ma tran phan quyen (RBAC) luu trong localStorage.
 */

(function () {
  const {
    loadDB, saveDB, requireAuth, todayStr, addDaysStr, formatDate, formatCurrency,
    getSpecialtyName, getDoctorById, getDoctorName, getInitials,
    checkSlot, isWithinShift, hasPermission, nextId, onExternalChange,
  } = window.ClinicStore;
  const {
    SHIFTS, ROOMS, TIME_SLOTS, STATUS_TEXT,
    ACCOUNT_ROLES, PERMISSION_ROLES, PERMISSION_FEATURES, PERMISSION_ACTIONS,
  } = window.ClinicData;
  const { escapeHtml, showToast, renderHeader, icon } = window.ClinicUI;

  const account = requireAuth(["Quản trị viên"]);
  if (!account) return;

  const main = document.getElementById("app-main");

  let view = "overview";
  let apptFilter = "all";
  let dispatchId = null;

  let spEditingId = null;
  let drugEditingId = null;
  let drugSearch = "";
  let drugLowOnly = false;

  let docTab = "profile"; // profile | schedule
  let docEditingId = null;

  let accEditingId = null;
  let permRole = PERMISSION_ROLES[1]; // Mac dinh xem Bac si
  let permDraft = null;

  function can(db, feature, action) {
    return hasPermission(db, account.role, feature, action);
  }

  function cloneRolePerm(roleObj) {
    const out = {};
    PERMISSION_FEATURES.forEach((f) => {
      out[f] = { ...(roleObj[f] || { view: false, add: false, edit: false, delete: false, approve: false }) };
    });
    return out;
  }

  function updateHeader(db) {
    const navDef = [
      { key: "overview", label: "Tổng quan", show: true },
      { key: "appointments", label: "Lịch hẹn", show: can(db, "Lịch hẹn", "view") },
      { key: "specialties", label: "Chuyên khoa", show: can(db, "Chuyên khoa", "view") },
      { key: "drugs", label: "Thuốc", show: can(db, "Danh mục thuốc", "view") },
      { key: "doctors", label: "Bác sĩ", show: can(db, "Hồ sơ bác sĩ", "view") },
      { key: "accounts", label: "Tài khoản", show: can(db, "Tài khoản", "view") },
      { key: "permissions", label: "Phân quyền", show: can(db, "Phân quyền", "view") },
    ];
    const visible = navDef.filter((n) => n.show);
    if (!visible.some((n) => n.key === view)) view = "overview";

    renderHeader({
      account,
      roleLabel: "Quản trị",
      navItems: visible.map((n) => ({ key: n.key, label: n.label, active: view === n.key })),
      onNavClick: (key) => {
        view = key;
        if (key === "appointments") apptFilter = "all";
        if (key === "drugs") drugLowOnly = false;
        if (key === "permissions") permDraft = null;
        render();
      },
    });
  }

  /* ---------- TONG QUAN ---------- */
  function renderOverview(db) {
    const total = db.appointments.length;
    const pending = db.appointments.filter((a) => a.status === "ChoXacNhan").length;
    const needDispatch = db.appointments.filter((a) => a.status === "CanDieuPhoi").length;
    const confirmedOrDone = db.appointments.filter((a) => ["DaXacNhan", "DangKham", "HoanThanh"].includes(a.status)).length;
    const rate = total > 0 ? Math.round((confirmedOrDone / total) * 100) : 0;
    const activeDoctors = db.doctors.filter((d) => d.active).length;
    const lowStock = db.drugs.filter((d) => d.active && d.stock <= 10);

    const stats = [
      { label: "Tổng lịch hẹn", value: total, target: "appointments", filter: "all", perm: "Lịch hẹn", tone: "blue", ic: "calendar" },
      { label: "Chờ xác nhận", value: pending, target: "appointments", filter: "ChoXacNhan", perm: "Lịch hẹn", tone: "amber", ic: "clock" },
      { label: "Cần điều phối", value: needDispatch, target: "appointments", filter: "CanDieuPhoi", perm: "Lịch hẹn", tone: "rose", ic: "alertTriangle" },
      { label: "Tỷ lệ xác nhận / hoàn tất", value: `${rate}%`, target: "appointments", filter: "DaXacNhan", perm: "Lịch hẹn", tone: "emerald", ic: "checkCircle" },
      { label: "Bác sĩ đang hoạt động", value: activeDoctors, target: "doctors", perm: "Hồ sơ bác sĩ", tone: "teal", ic: "userCheck" },
      { label: "Thuốc sắp hết", value: lowStock.length, target: "drugs", lowOnly: true, perm: "Danh mục thuốc", tone: "orange", ic: "pill" },
    ];

    main.innerHTML = `
      <div class="page-heading">
        <h1>Tổng quan</h1>
        <p>Ngày ${formatDate(todayStr())} · Vai trò: ${escapeHtml(account.role)} · Bấm vào từng ô để xem chi tiết</p>
      </div>

      <div class="stat-grid">
        ${stats
          .map(
            (st, i) => `
            <button type="button" class="stat-card" data-stat-idx="${i}" ${can(db, st.perm, "view") ? "" : "disabled"}>
              <div class="stat-card-top">
                <span>${escapeHtml(st.label)}</span>
                <div class="stat-icon tone-${st.tone}" aria-hidden="true">${icon(st.ic)}</div>
              </div>
              <strong>${escapeHtml(st.value)}</strong>
              <em>${can(db, st.perm, "view") ? "Xem chi tiết →" : "Không có quyền xem"}</em>
            </button>`
          )
          .join("")}
      </div>

      ${
        lowStock.length > 0
          ? `<div class="notice warning">
              ${icon("alertTriangle", "icon-sm")}
              <div class="notice-content">
                <strong>Cảnh báo thuốc sắp hết hàng (từ 10 đơn vị trở xuống):</strong>
                ${lowStock.map((d) => `${escapeHtml(d.name)} (còn ${d.stock} ${escapeHtml(d.unit)})`).join(", ")}
              </div>
            </div>`
          : ""
      }
    `;

    main.querySelectorAll("button[data-stat-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = stats[Number(btn.dataset.statIdx)];
        if (!can(db, st.perm, "view")) return;
        view = st.target;
        if (st.filter) apptFilter = st.filter;
        drugLowOnly = Boolean(st.lowOnly);
        render();
      });
    });
  }

  /* ---------- LICH HEN ---------- */
  function renderAppointments(db) {
    const allowApprove = can(db, "Lịch hẹn", "approve");
    const allowEdit = can(db, "Lịch hẹn", "edit");
    const allowDelete = can(db, "Lịch hẹn", "delete");

    const filtered = db.appointments
      .filter((a) => apptFilter === "all" || a.status === apptFilter)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const tabsHtml = [["all", "Tất cả"], ...Object.entries(STATUS_TEXT)]
      .map(
        ([k, label]) =>
          `<button type="button" class="tab-btn ${apptFilter === k ? "active" : ""}" data-af="${escapeHtml(k)}">${escapeHtml(label)}</button>`
      )
      .join("");

    const rowsHtml =
      filtered.length === 0
        ? `<tr><td colspan="6">Không có lịch hẹn nào trong mục này.</td></tr>`
        : filtered
            .map((a) => {
              const showConfirm = allowApprove && a.status === "ChoXacNhan";
              const showDispatch = allowEdit && ["ChoXacNhan", "CanDieuPhoi", "DaXacNhan"].includes(a.status);
              const showCancel = allowDelete && !["DaHuy", "HoanThanh", "DangKham"].includes(a.status);
              return `
              <tr>
                <td><span class="code-badge">${escapeHtml(a.id)}</span></td>
                <td>
                  <strong>${escapeHtml(a.patient)}</strong><br />
                  <span class="muted">${escapeHtml(a.phone)}</span><br />
                  <span class="muted">${escapeHtml(a.symptoms)}</span>
                </td>
                <td>
                  ${escapeHtml(getSpecialtyName(db, a.specialtyId))}<br />
                  <span class="muted">${escapeHtml(getDoctorName(db, a.doctorId))}</span>
                </td>
                <td>
                  ${formatDate(a.date)}<br />
                  <span class="muted">${escapeHtml(a.time)} · Phòng ${escapeHtml(a.room || "-")}</span>
                </td>
                <td>
                  <span class="tag ${escapeHtml(a.status)}">${escapeHtml(STATUS_TEXT[a.status] || a.status)}</span>
                  ${a.note ? `<div class="error-text">${escapeHtml(a.note)}</div>` : ""}
                </td>
                <td>
                  <div class="actions-group">
                    ${showConfirm ? `<button type="button" class="btn-primary btn-sm" data-confirm="${escapeHtml(a.id)}">Xác nhận</button>` : ""}
                    ${showDispatch ? `<button type="button" class="btn-secondary btn-sm" data-dispatch="${escapeHtml(a.id)}">Điều phối</button>` : ""}
                    ${showCancel ? `<button type="button" class="btn-danger btn-sm" data-cancel="${escapeHtml(a.id)}">Hủy</button>` : ""}
                  </div>
                </td>
              </tr>`;
            })
            .join("");

    const dispatchAppt = db.appointments.find((a) => a.id === dispatchId);
    let dispatchCardHtml = "";
    if (dispatchAppt && allowEdit) {
      const sameSpecDoctors = db.doctors.filter(
        (d) => d.active && d.specialtyId === dispatchAppt.specialtyId
      );
      dispatchCardHtml = `
        <form class="card card-dispatch" id="dispatch-form">
          <h2>Điều phối lịch ${escapeHtml(dispatchAppt.id)}</h2>
          <p class="muted" style="margin-top:-6px;margin-bottom:14px;">
            Bệnh nhân ${escapeHtml(dispatchAppt.patient)} · Chuyên khoa ${escapeHtml(getSpecialtyName(db, dispatchAppt.specialtyId))}. Chỉ hiện bác sĩ cùng chuyên khoa đang hoạt động.
          </p>
          <div class="form-row-flex">
            <div class="form-field">
              <label for="d-doc">Bác sĩ</label>
              <select id="d-doc" required>
                <option value="">-- Chọn bác sĩ --</option>
                ${sameSpecDoctors
                  .map(
                    (d) =>
                      `<option value="${escapeHtml(d.id)}" ${d.id === dispatchAppt.doctorId ? "selected" : ""}>${escapeHtml(d.name)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="d-date">Ngày khám</label>
              <input id="d-date" type="date" min="${todayStr()}" value="${escapeHtml(dispatchAppt.date)}" required />
            </div>
            <div class="form-field">
              <label for="d-time">Giờ khám</label>
              <select id="d-time">
                ${TIME_SLOTS.map(
                  (t) => `<option value="${t}" ${t === dispatchAppt.time ? "selected" : ""}>${t}</option>`
                ).join("")}
              </select>
            </div>
          </div>
          <div class="actions-group">
            <button type="submit" class="btn-primary">Xác nhận điều phối</button>
            <button type="button" class="btn-ghost" id="btn-close-dispatch">Đóng</button>
          </div>
        </form>
      `;
    }

    main.innerHTML = `
      <div class="page-heading">
        <h1>Lịch hẹn trực tuyến</h1>
        <p>Tiếp nhận, kiểm tra trùng lịch, xác nhận và điều phối các lịch khám từ bệnh nhân</p>
      </div>
      <div class="tabs">${tabsHtml}</div>
      ${dispatchCardHtml}
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Mã</th><th>Bệnh nhân</th><th>Chuyên khoa / Bác sĩ</th><th>Thời gian / Phòng</th><th>Trạng thái</th><th>Thao tác</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    main.querySelectorAll("button[data-af]").forEach((btn) => {
      btn.addEventListener("click", () => {
        apptFilter = btn.dataset.af;
        render();
      });
    });

    main.querySelectorAll("button[data-confirm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.confirm;
        const freshDB = loadDB();
        const a = freshDB.appointments.find((x) => x.id === id);
        if (!a) return;
        const res = checkSlot(freshDB, a.doctorId, a.date, a.time, a.id, false);
        if (res.error) {
          a.status = "CanDieuPhoi";
          a.note = res.error;
          saveDB(freshDB);
          showToast(`Không thể xác nhận: ${res.error} Đã chuyển sang Cần điều phối.`, "warning", 5500);
        } else {
          a.status = "DaXacNhan";
          a.room = res.room;
          a.note = "";
          saveDB(freshDB);
          showToast(`Đã xác nhận lịch hẹn ${a.id} (Phòng ${res.room}).`, "success");
        }
        render();
      });
    });

    main.querySelectorAll("button[data-dispatch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dispatchId = btn.dataset.dispatch;
        render();
      });
    });

    main.querySelectorAll("button[data-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.cancel;
        const freshDB = loadDB();
        const a = freshDB.appointments.find((x) => x.id === id);
        if (!a) return;
        if (!window.confirm(`Hủy lịch hẹn ${a.id} của ${a.patient}?`)) return;
        a.status = "DaHuy";
        a.note = `Phòng khám hủy bởi ${account.fullName}.`;
        saveDB(freshDB);
        showToast(`Đã hủy lịch hẹn ${a.id}.`, "info");
        render();
      });
    });

    const closeBtn = main.querySelector("#btn-close-dispatch");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        dispatchId = null;
        render();
      });
    }

    const dForm = main.querySelector("#dispatch-form");
    if (dForm) {
      dForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const dDoctor = main.querySelector("#d-doc").value;
        const dDate = main.querySelector("#d-date").value;
        const dTime = main.querySelector("#d-time").value;
        const freshDB = loadDB();
        const res = checkSlot(freshDB, dDoctor, dDate, dTime, dispatchId, false);
        if (res.error) {
          showToast(`Không thể điều phối: ${res.error}`, "error", 5000);
          return;
        }
        const target = freshDB.appointments.find((x) => x.id === dispatchId);
        if (target) {
          target.doctorId = dDoctor;
          target.date = dDate;
          target.time = dTime;
          target.room = res.room;
          target.status = "DaXacNhan";
          target.note = "";
          saveDB(freshDB);
          showToast(`Điều phối lịch ${target.id} thành công (Phòng ${res.room}).`, "success");
        }
        dispatchId = null;
        render();
      });
    }
  }

  /* ---------- CHUYEN KHOA ---------- */
  function renderSpecialties(db) {
    const allowAdd = can(db, "Chuyên khoa", "add");
    const allowEdit = can(db, "Chuyên khoa", "edit");
    const allowDelete = can(db, "Chuyên khoa", "delete");
    const editing = db.specialties.find((s) => s.id === spEditingId);

    const formHtml =
      (editing && allowEdit) || (!editing && allowAdd)
        ? `
        <form class="card ${editing ? "card-form-editing" : ""}" id="sp-form">
          <h2>${editing ? `Sửa chuyên khoa ${escapeHtml(editing.id)}` : "Thêm chuyên khoa"}</h2>
          <div class="form-row-flex">
            <div class="form-field">
              <label for="sp-name">Tên chuyên khoa</label>
              <input id="sp-name" type="text" required value="${escapeHtml(editing?.name || "")}" />
            </div>
            <div class="form-field grow">
              <label for="sp-desc">Mô tả</label>
              <input id="sp-desc" type="text" required value="${escapeHtml(editing?.description || "")}" />
            </div>
          </div>
          <div class="actions-group">
            <button type="submit" class="btn-primary">${editing ? "Lưu thay đổi" : "Thêm chuyên khoa"}</button>
            ${editing ? `<button type="button" class="btn-ghost" id="sp-cancel-edit">Hủy sửa</button>` : ""}
          </div>
        </form>`
        : "";

    main.innerHTML = `
      <div class="page-heading">
        <h1>Quản lý chuyên khoa</h1>
        <p>Chuyên khoa cố định không thể ngừng hoạt động hoặc xóa</p>
      </div>
      ${formHtml}
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã</th><th>Tên chuyên khoa</th><th>Mô tả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${db.specialties
                .map(
                  (s) => `
                  <tr>
                    <td><span class="code-badge">${escapeHtml(s.id)}</span></td>
                    <td><strong>${escapeHtml(s.name)}</strong></td>
                    <td>${escapeHtml(s.description)}</td>
                    <td>
                      <span class="tag ${s.active ? "Active" : "Inactive"}">${s.active ? "Hoạt động" : "Ngừng hoạt động"}</span>
                      ${s.fixed ? `<div class="muted">Khoa cố định</div>` : ""}
                    </td>
                    <td>
                      <div class="actions-group">
                        ${allowEdit ? `<button type="button" class="btn-secondary btn-sm" data-sp-edit="${escapeHtml(s.id)}">Sửa</button>` : ""}
                        ${allowEdit ? `<button type="button" class="btn-secondary btn-sm" data-sp-toggle="${escapeHtml(s.id)}" ${s.fixed ? "disabled" : ""}>${s.active ? "Ngừng" : "Kích hoạt"}</button>` : ""}
                        ${allowDelete ? `<button type="button" class="btn-danger btn-sm" data-sp-del="${escapeHtml(s.id)}" ${s.fixed ? "disabled" : ""}>Xóa</button>` : ""}
                      </div>
                    </td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const cancelEdit = main.querySelector("#sp-cancel-edit");
    if (cancelEdit) {
      cancelEdit.addEventListener("click", () => {
        spEditingId = null;
        render();
      });
    }

    const spForm = main.querySelector("#sp-form");
    if (spForm) {
      spForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = main.querySelector("#sp-name").value.trim();
        const description = main.querySelector("#sp-desc").value.trim();
        const freshDB = loadDB();
        const dup = freshDB.specialties.some(
          (s) => s.id !== spEditingId && s.name.toLowerCase() === name.toLowerCase()
        );
        if (dup) {
          showToast("Tên chuyên khoa đã tồn tại.", "error");
          return;
        }
        if (spEditingId) {
          const t = freshDB.specialties.find((s) => s.id === spEditingId);
          if (t) {
            t.name = name;
            t.description = description;
          }
          showToast("Đã cập nhật chuyên khoa.", "success");
        } else {
          freshDB.specialties.push({
            id: nextId("CK", freshDB.specialties, 2),
            name,
            description,
            active: true,
            fixed: false,
          });
          showToast("Đã thêm chuyên khoa mới.", "success");
        }
        saveDB(freshDB);
        spEditingId = null;
        render();
      });
    }

    main.querySelectorAll("button[data-sp-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        spEditingId = btn.dataset.spEdit;
        render();
      });
    });

    main.querySelectorAll("button[data-sp-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const freshDB = loadDB();
        const t = freshDB.specialties.find((s) => s.id === btn.dataset.spToggle);
        if (t && !t.fixed) {
          t.active = !t.active;
          saveDB(freshDB);
          render();
        }
      });
    });

    main.querySelectorAll("button[data-sp-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.spDel;
        const freshDB = loadDB();
        const t = freshDB.specialties.find((s) => s.id === id);
        if (!t || t.fixed) return;
        const inUse =
          freshDB.doctors.some((d) => d.specialtyId === id) ||
          freshDB.appointments.some((a) => a.specialtyId === id);
        if (inUse) {
          showToast("Chuyên khoa đang được bác sĩ hoặc lịch hẹn sử dụng nên không thể xóa. Hãy ngừng hoạt động.", "warning", 5000);
          return;
        }
        if (!window.confirm(`Xóa chuyên khoa ${t.name}?`)) return;
        freshDB.specialties = freshDB.specialties.filter((s) => s.id !== id);
        saveDB(freshDB);
        showToast("Đã xóa chuyên khoa.", "info");
        render();
      });
    });
  }

  /* ---------- DANH MUC THUOC ---------- */
  function renderDrugs(db) {
    const allowAdd = can(db, "Danh mục thuốc", "add");
    const allowEdit = can(db, "Danh mục thuốc", "edit");
    const allowDelete = can(db, "Danh mục thuốc", "delete");
    const editing = db.drugs.find((d) => d.id === drugEditingId);

    const kw = drugSearch.trim().toLowerCase();
    const filtered = db.drugs.filter((d) => {
      const matchKw =
        !kw || d.name.toLowerCase().includes(kw) || d.ingredient.toLowerCase().includes(kw);
      const matchLow = !drugLowOnly || (d.active && d.stock <= 10);
      return matchKw && matchLow;
    });

    const formHtml =
      (editing && allowEdit) || (!editing && allowAdd)
        ? `
        <form class="card ${editing ? "card-form-editing" : ""}" id="drug-form">
          <h2>${editing ? `Sửa thuốc ${escapeHtml(editing.id)}` : "Thêm thuốc mới"}</h2>
          <div class="grid-3">
            <div class="form-field"><label for="dr-name">Tên thuốc</label><input id="dr-name" type="text" required value="${escapeHtml(editing?.name || "")}" /></div>
            <div class="form-field"><label for="dr-ing">Hoạt chất</label><input id="dr-ing" type="text" required value="${escapeHtml(editing?.ingredient || "")}" /></div>
            <div class="form-field"><label for="dr-group">Nhóm thuốc</label><input id="dr-group" type="text" required value="${escapeHtml(editing?.group || "")}" /></div>
            <div class="form-field"><label for="dr-unit">Đơn vị</label><input id="dr-unit" type="text" required value="${escapeHtml(editing?.unit || "Viên")}" /></div>
            <div class="form-field"><label for="dr-str">Hàm lượng</label><input id="dr-str" type="text" required placeholder="VD: 500mg" value="${escapeHtml(editing?.strength || "")}" /></div>
            <div class="form-field"><label for="dr-stock">Tồn kho</label><input id="dr-stock" type="number" min="0" required value="${editing ? editing.stock : 0}" /></div>
          </div>
          <div class="actions-group">
            <button type="submit" class="btn-primary">${editing ? "Lưu thay đổi" : "Thêm thuốc"}</button>
            ${editing ? `<button type="button" class="btn-ghost" id="dr-cancel-edit">Hủy sửa</button>` : ""}
          </div>
        </form>`
        : "";

    main.innerHTML = `
      <div class="page-heading">
        <h1>Danh mục thuốc</h1>
        <p>Tồn kho được tự động trừ khi bác sĩ hoàn tất ca khám và kê đơn</p>
      </div>
      ${formHtml}
      <div class="card">
        <div class="adm-filter-bar">
          <div class="form-field">
            <label for="dr-search">Tìm thuốc</label>
            <input id="dr-search" type="text" value="${escapeHtml(drugSearch)}" placeholder="Nhập tên thuốc hoặc hoạt chất..." />
          </div>
        </div>
        <label class="adm-checkbox">
          <input id="dr-low-only" type="checkbox" ${drugLowOnly ? "checked" : ""} />
          Chỉ hiện thuốc sắp hết (tồn kho từ 10 đơn vị trở xuống)
        </label>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã</th><th>Tên thuốc</th><th>Hoạt chất / Nhóm</th><th>Tồn kho</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="6">Không có thuốc nào phù hợp.</td></tr>`
                  : filtered
                      .map(
                        (d) => `
                        <tr>
                          <td><span class="code-badge">${escapeHtml(d.id)}</span></td>
                          <td><strong>${escapeHtml(d.name)}</strong><br /><span class="muted">Hàm lượng ${escapeHtml(d.strength)}</span></td>
                          <td>${escapeHtml(d.ingredient)}<br /><span class="muted">${escapeHtml(d.group)}</span></td>
                          <td><strong>${d.stock}</strong> ${escapeHtml(d.unit)}${d.stock <= 10 ? `<div class="error-text">Sắp hết</div>` : ""}</td>
                          <td><span class="tag ${d.active ? "Active" : "Inactive"}">${d.active ? "Đang dùng" : "Ngừng sử dụng"}</span></td>
                          <td>
                            <div class="actions-group">
                              ${allowEdit ? `<button type="button" class="btn-secondary btn-sm" data-dr-edit="${escapeHtml(d.id)}">Sửa</button>` : ""}
                              ${allowEdit ? `<button type="button" class="btn-secondary btn-sm" data-dr-toggle="${escapeHtml(d.id)}">${d.active ? "Ngừng dùng" : "Dùng lại"}</button>` : ""}
                              ${allowDelete ? `<button type="button" class="btn-danger btn-sm" data-dr-del="${escapeHtml(d.id)}">Xóa</button>` : ""}
                            </div>
                          </td>
                        </tr>`
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    const sInp = main.querySelector("#dr-search");
    sInp.addEventListener("input", () => {
      drugSearch = sInp.value;
      const pos = sInp.selectionStart;
      render();
      const nextInp = main.querySelector("#dr-search");
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(pos, pos);
      }
    });
    main.querySelector("#dr-low-only").addEventListener("change", (e) => {
      drugLowOnly = e.target.checked;
      render();
    });

    const cancelEdit = main.querySelector("#dr-cancel-edit");
    if (cancelEdit) {
      cancelEdit.addEventListener("click", () => {
        drugEditingId = null;
        render();
      });
    }

    const drForm = main.querySelector("#drug-form");
    if (drForm) {
      drForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const data = {
          name: main.querySelector("#dr-name").value.trim(),
          ingredient: main.querySelector("#dr-ing").value.trim(),
          group: main.querySelector("#dr-group").value.trim(),
          unit: main.querySelector("#dr-unit").value.trim(),
          strength: main.querySelector("#dr-str").value.trim(),
          stock: Number(main.querySelector("#dr-stock").value),
        };
        if (data.stock < 0) {
          showToast("Số lượng tồn kho không hợp lệ.", "error");
          return;
        }
        const freshDB = loadDB();
        const dup = freshDB.drugs.some(
          (d) => d.id !== drugEditingId && d.name.toLowerCase() === data.name.toLowerCase()
        );
        if (dup) {
          showToast("Thuốc này đã tồn tại trong danh mục.", "error");
          return;
        }
        if (drugEditingId) {
          const t = freshDB.drugs.find((d) => d.id === drugEditingId);
          if (t) Object.assign(t, data);
          showToast("Đã cập nhật thuốc.", "success");
        } else {
          freshDB.drugs.push({ id: nextId("T", freshDB.drugs, 2), ...data, active: true, used: false });
          showToast("Đã thêm thuốc mới.", "success");
        }
        saveDB(freshDB);
        drugEditingId = null;
        render();
      });
    }

    main.querySelectorAll("button[data-dr-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        drugEditingId = btn.dataset.drEdit;
        render();
      });
    });
    main.querySelectorAll("button[data-dr-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const freshDB = loadDB();
        const t = freshDB.drugs.find((d) => d.id === btn.dataset.drToggle);
        if (t) {
          t.active = !t.active;
          saveDB(freshDB);
          render();
        }
      });
    });
    main.querySelectorAll("button[data-dr-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const freshDB = loadDB();
        const t = freshDB.drugs.find((d) => d.id === btn.dataset.drDel);
        if (!t) return;
        if (t.used) {
          showToast("Thuốc đã được sử dụng trong lịch sử khám nên không thể xóa. Hãy ngừng sử dụng.", "warning", 5000);
          return;
        }
        if (!window.confirm(`Xóa thuốc ${t.name}?`)) return;
        freshDB.drugs = freshDB.drugs.filter((d) => d.id !== t.id);
        saveDB(freshDB);
        showToast("Đã xóa thuốc.", "info");
        render();
      });
    });
  }

  /* ---------- BAC SI & LICH LAM VIEC ---------- */
  function renderDoctors(db) {
    const allowAdd = can(db, "Hồ sơ bác sĩ", "add");
    const allowEdit = can(db, "Hồ sơ bác sĩ", "edit");
    const allowDelete = can(db, "Hồ sơ bác sĩ", "delete");
    const editing = db.doctors.find((d) => d.id === docEditingId);
    const activeSpecs = db.specialties.filter((s) => s.active);

    let tabContent = "";
    if (docTab === "profile") {
      const formHtml =
        (editing && allowEdit) || (!editing && allowAdd)
          ? `
          <form class="card ${editing ? "card-form-editing" : ""}" id="doc-form">
            <h2>${editing ? `Sửa hồ sơ ${escapeHtml(editing.id)}` : "Thêm bác sĩ"}</h2>
            <div class="grid-3">
              <div class="form-field"><label for="dc-name">Họ và tên</label><input id="dc-name" type="text" required value="${escapeHtml(editing?.name || "")}" /></div>
              <div class="form-field">
                <label for="dc-spec">Chuyên khoa</label>
                <select id="dc-spec" required>
                  <option value="">-- Chọn chuyên khoa --</option>
                  ${activeSpecs.map((s) => `<option value="${escapeHtml(s.id)}" ${editing?.specialtyId === s.id ? "selected" : ""}>${escapeHtml(s.name)}</option>`).join("")}
                </select>
              </div>
              <div class="form-field"><label for="dc-title">Chức danh</label><input id="dc-title" type="text" required placeholder="VD: Thạc sĩ" value="${escapeHtml(editing?.title || "")}" /></div>
              <div class="form-field"><label for="dc-exp">Kinh nghiệm (năm)</label><input id="dc-exp" type="number" min="0" required value="${editing ? editing.experience : 0}" /></div>
              <div class="form-field"><label for="dc-deg">Bằng cấp</label><input id="dc-deg" type="text" required value="${escapeHtml(editing?.degree || "")}" /></div>
              <div class="form-field"><label for="dc-price">Giá khám (VNĐ)</label><input id="dc-price" type="number" min="0" step="10000" required value="${editing ? editing.price : 250000}" /></div>
            </div>
            <div class="actions-group">
              <button type="submit" class="btn-primary">${editing ? "Lưu thay đổi" : "Thêm bác sĩ"}</button>
              ${editing ? `<button type="button" class="btn-ghost" id="dc-cancel-edit">Hủy sửa</button>` : ""}
            </div>
          </form>`
          : "";

      tabContent = `
        ${formHtml}
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã</th><th>Bác sĩ</th><th>Chuyên khoa</th><th>Kinh nghiệm</th><th>Giá khám</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${db.doctors
                  .map(
                    (d) => `
                    <tr>
                      <td><span class="code-badge">${escapeHtml(d.id)}</span></td>
                      <td><strong>${escapeHtml(d.name)}</strong><br /><span class="muted">${escapeHtml(d.title)} · ${escapeHtml(d.degree)}</span></td>
                      <td><span class="spec-pill">${escapeHtml(getSpecialtyName(db, d.specialtyId))}</span></td>
                      <td>${d.experience} năm</td>
                      <td><strong>${formatCurrency(d.price)}</strong></td>
                      <td><span class="tag ${d.active ? "Active" : "Inactive"}">${d.active ? "Hoạt động" : "Ngừng hoạt động"}</span></td>
                      <td>
                        <div class="actions-group">
                          ${allowEdit ? `<button type="button" class="btn-secondary btn-sm" data-dc-edit="${escapeHtml(d.id)}">Sửa</button>` : ""}
                          ${allowEdit ? `<button type="button" class="btn-secondary btn-sm" data-dc-toggle="${escapeHtml(d.id)}">${d.active ? "Ngừng" : "Kích hoạt"}</button>` : ""}
                        </div>
                      </td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;
    } else {
      const sortedSchedules = [...db.schedules].sort((a, b) =>
        (a.date + a.shift + a.room).localeCompare(b.date + b.shift + b.room)
      );
      const formHtml = allowAdd
        ? `
        <form class="card" id="sc-form">
          <h2>Thiết lập lịch làm việc</h2>
          <div class="form-row-flex">
            <div class="form-field">
              <label for="sc-doc">Bác sĩ</label>
              <select id="sc-doc" required>
                <option value="">-- Chọn bác sĩ --</option>
                ${db.doctors.filter((d) => d.active).map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="sc-date">Ngày</label>
              <input id="sc-date" type="date" min="${todayStr()}" value="${addDaysStr(1)}" required />
            </div>
            <div class="form-field">
              <label for="sc-shift">Ca làm việc</label>
              <select id="sc-shift">
                ${Object.entries(SHIFTS).map(([k, s]) => `<option value="${k}">${escapeHtml(s.label)}</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="sc-room">Phòng khám</label>
              <select id="sc-room">${ROOMS.map((r) => `<option value="${r}">${r}</option>`).join("")}</select>
            </div>
            <button type="submit" class="btn-primary">Thêm lịch</button>
          </div>
        </form>`
        : "";

      const busyNotice =
        (db.busyList || []).length > 0
          ? `<div class="notice warning">
              ${icon("alertTriangle", "icon-sm")}
              <div class="notice-content"><strong>Lịch bác sĩ đã báo bận:</strong> ${db.busyList
                .map((b) => `${escapeHtml(getDoctorName(db, b.doctorId))} (${formatDate(b.date)} - ${escapeHtml(SHIFTS[b.shift]?.label || b.shift)})`)
                .join(" · ")}</div>
            </div>`
          : "";

      tabContent = `
        ${busyNotice}
        ${formHtml}
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Ngày</th><th>Ca làm việc</th><th>Bác sĩ</th><th>Phòng</th><th></th></tr></thead>
              <tbody>
                ${sortedSchedules
                  .map(
                    (s) => `
                    <tr>
                      <td>${formatDate(s.date)}</td>
                      <td>${escapeHtml(SHIFTS[s.shift]?.label || s.shift)}</td>
                      <td><strong>${escapeHtml(getDoctorName(db, s.doctorId))}</strong></td>
                      <td><span class="code-badge">${escapeHtml(s.room)}</span></td>
                      <td>${allowDelete ? `<button type="button" class="btn-danger btn-sm" data-sc-del="${escapeHtml(s.id)}">Xóa</button>` : ""}</td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;
    }

    main.innerHTML = `
      <div class="page-heading">
        <h1>Quản lý bác sĩ</h1>
        <p>Hồ sơ, giá khám và phân ca làm việc theo phòng</p>
      </div>
      <div class="tabs">
        <button type="button" class="tab-btn ${docTab === "profile" ? "active" : ""}" data-doc-tab="profile">Hồ sơ bác sĩ</button>
        <button type="button" class="tab-btn ${docTab === "schedule" ? "active" : ""}" data-doc-tab="schedule">Lịch làm việc</button>
      </div>
      ${tabContent}
    `;

    main.querySelectorAll("button[data-doc-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        docTab = btn.dataset.docTab;
        render();
      });
    });

    const dcCancel = main.querySelector("#dc-cancel-edit");
    if (dcCancel) {
      dcCancel.addEventListener("click", () => {
        docEditingId = null;
        render();
      });
    }

    const dcForm = main.querySelector("#doc-form");
    if (dcForm) {
      dcForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = main.querySelector("#dc-name").value.trim();
        const data = {
          name,
          initials: getInitials(name),
          specialtyId: main.querySelector("#dc-spec").value,
          title: main.querySelector("#dc-title").value.trim(),
          experience: Number(main.querySelector("#dc-exp").value),
          degree: main.querySelector("#dc-deg").value.trim(),
          price: Number(main.querySelector("#dc-price").value),
        };
        const freshDB = loadDB();
        if (docEditingId) {
          const t = freshDB.doctors.find((d) => d.id === docEditingId);
          if (t) Object.assign(t, data);
          showToast("Đã cập nhật hồ sơ bác sĩ.", "success");
        } else {
          freshDB.doctors.push({ id: nextId("BS", freshDB.doctors, 3), ...data, active: true });
          showToast("Đã thêm bác sĩ mới.", "success");
        }
        saveDB(freshDB);
        docEditingId = null;
        render();
      });
    }

    main.querySelectorAll("button[data-dc-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        docEditingId = btn.dataset.dcEdit;
        render();
      });
    });
    main.querySelectorAll("button[data-dc-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const freshDB = loadDB();
        const t = freshDB.doctors.find((d) => d.id === btn.dataset.dcToggle);
        if (t) {
          t.active = !t.active;
          saveDB(freshDB);
          render();
        }
      });
    });

    const scForm = main.querySelector("#sc-form");
    if (scForm) {
      scForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const doctorId = main.querySelector("#sc-doc").value;
        const date = main.querySelector("#sc-date").value;
        const shift = main.querySelector("#sc-shift").value;
        const room = main.querySelector("#sc-room").value;

        const freshDB = loadDB();
        const doctor = getDoctorById(freshDB, doctorId);
        if (!doctor || !doctor.active) {
          showToast("Bác sĩ không hợp lệ hoặc đang ngừng hoạt động.", "error");
          return;
        }
        if (freshDB.schedules.some((s) => s.doctorId === doctorId && s.date === date && s.shift === shift)) {
          showToast("Bác sĩ đã có lịch làm việc trong ca này.", "error");
          return;
        }
        const sameRoom = freshDB.schedules.find((s) => s.room === room && s.date === date && s.shift === shift);
        if (sameRoom) {
          showToast(`Phòng ${room} đã được ${getDoctorName(freshDB, sameRoom.doctorId)} sử dụng trong ca này.`, "error");
          return;
        }
        freshDB.schedules.push({ id: nextId("LV", freshDB.schedules, 2), doctorId, date, shift, room });
        saveDB(freshDB);
        showToast("Đã thêm lịch làm việc.", "success");
        render();
      });
    }

    main.querySelectorAll("button[data-sc-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.scDel;
        const freshDB = loadDB();
        const sc = freshDB.schedules.find((s) => s.id === id);
        if (!sc) return;
        const busyAppt = freshDB.appointments.some(
          (a) =>
            a.doctorId === sc.doctorId &&
            a.date === sc.date &&
            ["DaXacNhan", "DangKham"].includes(a.status) &&
            isWithinShift(a.time, sc.shift)
        );
        if (busyAppt) {
          showToast("Ca làm việc đã có lịch hẹn xác nhận. Hãy điều phối lịch hẹn trước khi xóa.", "warning", 5000);
          return;
        }
        if (!window.confirm("Xóa ca làm việc này?")) return;
        freshDB.schedules = freshDB.schedules.filter((s) => s.id !== id);
        saveDB(freshDB);
        showToast("Đã xóa lịch làm việc.", "info");
        render();
      });
    });
  }

  /* ---------- TAI KHOAN ---------- */
  function renderAccounts(db) {
    const allowAdd = can(db, "Tài khoản", "add");
    const allowEdit = can(db, "Tài khoản", "edit");
    const editing = db.accounts.find((a) => a.id === accEditingId);

    const formHtml =
      (editing && allowEdit) || (!editing && allowAdd)
        ? `
        <form class="card ${editing ? "card-form-editing" : ""}" id="acc-form">
          <h2>${editing ? `Sửa tài khoản ${escapeHtml(editing.id)}` : "Tạo tài khoản mới"}</h2>
          <div class="grid-2">
            <div class="form-field"><label for="ac-name">Họ và tên</label><input id="ac-name" type="text" required value="${escapeHtml(editing?.fullName || "")}" /></div>
            <div class="form-field"><label for="ac-user">Tên đăng nhập</label><input id="ac-user" type="text" required value="${escapeHtml(editing?.username || "")}" /></div>
            <div class="form-field"><label for="ac-email">Email</label><input id="ac-email" type="email" required value="${escapeHtml(editing?.email || "")}" /></div>
            <div class="form-field"><label for="ac-phone">Số điện thoại</label><input id="ac-phone" type="tel" maxlength="10" value="${escapeHtml(editing?.phone || "")}" placeholder="0xxxxxxxxx" /></div>
            <div class="form-field">
              <label for="ac-role">Vai trò</label>
              <select id="ac-role">${ACCOUNT_ROLES.map((r) => `<option ${editing?.role === r ? "selected" : ""}>${escapeHtml(r)}</option>`).join("")}</select>
            </div>
            ${!editing ? `<div class="form-field"><label for="ac-pass">Mật khẩu khởi tạo</label><input id="ac-pass" type="text" value="123456" /></div>` : ""}
          </div>
          <div class="actions-group">
            <button type="submit" class="btn-primary">${editing ? "Lưu thay đổi" : "Tạo tài khoản"}</button>
            ${editing ? `<button type="button" class="btn-ghost" id="ac-cancel-edit">Hủy sửa</button>` : ""}
          </div>
        </form>`
        : "";

    main.innerHTML = `
      <div class="page-heading">
        <h1>Quản lý tài khoản</h1>
        <p>Tài khoản được khóa hoặc mở khóa, không xóa để giữ lịch sử hoạt động</p>
      </div>
      ${formHtml}
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã</th><th>Họ tên</th><th>Đăng nhập / Email</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${db.accounts
                .map(
                  (a) => `
                  <tr>
                    <td><span class="code-badge">${escapeHtml(a.id)}</span></td>
                    <td><strong>${escapeHtml(a.fullName)}</strong></td>
                    <td>${escapeHtml(a.username)}<br /><span class="muted">${escapeHtml(a.email)}${a.phone ? ` · ${escapeHtml(a.phone)}` : ""}</span></td>
                    <td>${escapeHtml(a.role)}</td>
                    <td><span class="tag ${a.active ? "Active" : "Inactive"}">${a.active ? "Hoạt động" : "Đã khóa"}</span></td>
                    <td>
                      <div class="actions-group">
                        ${allowEdit ? `<button type="button" class="btn-secondary btn-sm" data-ac-edit="${escapeHtml(a.id)}">Sửa</button>` : ""}
                        ${allowEdit ? `<button type="button" class="${a.active ? "btn-danger" : "btn-primary"} btn-sm" data-ac-toggle="${escapeHtml(a.id)}">${a.active ? "Khóa" : "Mở khóa"}</button>` : ""}
                      </div>
                    </td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const cancelEdit = main.querySelector("#ac-cancel-edit");
    if (cancelEdit) {
      cancelEdit.addEventListener("click", () => {
        accEditingId = null;
        render();
      });
    }

    const acForm = main.querySelector("#acc-form");
    if (acForm) {
      acForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fullName = main.querySelector("#ac-name").value.trim();
        const username = main.querySelector("#ac-user").value.trim();
        const email = main.querySelector("#ac-email").value.trim();
        const phone = main.querySelector("#ac-phone").value.trim();
        const role = main.querySelector("#ac-role").value;

        if (!/^\S+@\S+\.\S+$/.test(email)) {
          showToast("Email không đúng định dạng.", "error");
          return;
        }
        const freshDB = loadDB();
        if (freshDB.accounts.some((a) => a.id !== accEditingId && a.username.toLowerCase() === username.toLowerCase())) {
          showToast("Tên đăng nhập đã tồn tại.", "error");
          return;
        }
        if (freshDB.accounts.some((a) => a.id !== accEditingId && a.email.toLowerCase() === email.toLowerCase())) {
          showToast("Email đã được sử dụng.", "error");
          return;
        }

        if (accEditingId) {
          const t = freshDB.accounts.find((a) => a.id === accEditingId);
          if (t) {
            t.fullName = fullName;
            t.username = username;
            t.email = email;
            t.phone = phone;
            t.role = role;
          }
          showToast("Đã cập nhật tài khoản.", "success");
        } else {
          const pass = (main.querySelector("#ac-pass")?.value || "").trim() || "123456";
          freshDB.accounts.push({
            id: nextId("TK", freshDB.accounts, 2),
            fullName,
            username,
            email,
            phone,
            password: pass,
            role,
            linkedId: null,
            active: true,
          });
          showToast(`Đã tạo tài khoản ${username} (mật khẩu: ${pass}).`, "success", 5000);
        }
        saveDB(freshDB);
        accEditingId = null;
        render();
      });
    }

    main.querySelectorAll("button[data-ac-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        accEditingId = btn.dataset.acEdit;
        render();
      });
    });

    main.querySelectorAll("button[data-ac-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const freshDB = loadDB();
        const t = freshDB.accounts.find((a) => a.id === btn.dataset.acToggle);
        if (!t) return;
        if (t.active && t.role === "Quản trị viên") {
          const activeAdmins = freshDB.accounts.filter((a) => a.role === "Quản trị viên" && a.active).length;
          if (activeAdmins <= 1) {
            showToast("Không thể khóa tài khoản quản trị viên cuối cùng.", "error");
            return;
          }
        }
        const action = t.active ? "khóa" : "mở khóa";
        if (!window.confirm(`Bạn có chắc muốn ${action} tài khoản ${t.username}?`)) return;
        t.active = !t.active;
        saveDB(freshDB);
        showToast(`Đã ${action} tài khoản ${t.username}.`, "success");
        render();
      });
    });
  }

  /* ---------- PHAN QUYEN ---------- */
  function renderPermissions(db) {
    if (!permDraft) permDraft = cloneRolePerm(db.permissions[permRole] || {});
    const isAdminRole = permRole === "Quản trị viên";
    const allowEdit = can(db, "Phân quyền", "edit");

    main.innerHTML = `
      <div class="page-heading">
        <h1>Phân quyền truy cập</h1>
        <p>Thay đổi áp dụng ngay lập tức cho các tài khoản thuộc vai trò tương ứng</p>
      </div>
      <div class="card">
        <div class="form-field" style="max-width:260px;">
          <label for="perm-role">Vai trò</label>
          <select id="perm-role">
            ${PERMISSION_ROLES.map((r) => `<option value="${escapeHtml(r)}" ${r === permRole ? "selected" : ""}>${escapeHtml(r)}</option>`).join("")}
          </select>
        </div>

        ${isAdminRole ? `<div class="notice">${icon("info", "icon-sm")}<div class="notice-content">Quản trị viên luôn có toàn quyền, không thể chỉnh sửa.</div></div>` : ""}

        <div class="table-wrap" style="margin-bottom:16px;">
          <table class="data-table perm-table">
            <thead>
              <tr>
                <th>Chức năng</th>
                ${PERMISSION_ACTIONS.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${PERMISSION_FEATURES.map(
                (f) => `
                <tr>
                  <td><strong>${escapeHtml(f)}</strong></td>
                  ${PERMISSION_ACTIONS.map(
                    ([k]) =>
                      `<td><input type="checkbox" data-pf="${escapeHtml(f)}" data-pa="${escapeHtml(k)}" ${permDraft[f]?.[k] ? "checked" : ""} ${isAdminRole || !allowEdit ? "disabled" : ""} /></td>`
                  ).join("")}
                </tr>`
              ).join("")}
            </tbody>
          </table>
        </div>

        ${!isAdminRole && allowEdit ? `<button type="button" class="btn-primary" id="btn-save-perm">Lưu phân quyền</button>` : ""}
      </div>
    `;

    main.querySelector("#perm-role").addEventListener("change", (e) => {
      permRole = e.target.value;
      permDraft = cloneRolePerm(loadDB().permissions[permRole] || {});
      render();
    });

    main.querySelectorAll("input[data-pf]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const f = cb.dataset.pf;
        const a = cb.dataset.pa;
        permDraft[f] = { ...permDraft[f], [a]: cb.checked };
      });
    });

    const saveBtn = main.querySelector("#btn-save-perm");
    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const freshDB = loadDB();
        freshDB.permissions[permRole] = cloneRolePerm(permDraft);
        saveDB(freshDB);
        showToast(`Đã lưu phân quyền cho vai trò ${permRole}.`, "success");
      });
    }
  }

  function render() {
    const db = loadDB();
    updateHeader(db);
    if (view === "appointments") renderAppointments(db);
    else if (view === "specialties") renderSpecialties(db);
    else if (view === "drugs") renderDrugs(db);
    else if (view === "doctors") renderDoctors(db);
    else if (view === "accounts") renderAccounts(db);
    else if (view === "permissions") renderPermissions(db);
    else renderOverview(db);
  }

  onExternalChange(() => render());
  render();
})();
