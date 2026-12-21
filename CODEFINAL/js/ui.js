/*
 * js/ui.js
 * Tien ich giao dien dung chung cho tat ca cac trang.
 */

(function () {
  const ICONS = {
    cross: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
    alertTriangle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.29 3.86-8.4 14.55A1 1 0 0 0 2.75 20h18.5a1 1 0 0 0 .86-1.59L13.71 3.86a1 1 0 0 0-1.72 0z"/><path d="M12 9v4M12 17h.01"/></svg>`,
    xCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>`,
    fileText: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>`,
    grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
    stethoscope: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`,
    layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/></svg>`,
    pill: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z"/><path d="m8.5 8.5 7 7"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    clipboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/></svg>`,
    activity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    userCheck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/></svg>`,
  };

  function icon(name, cls = "") {
    const svg = ICONS[name];
    if (!svg) return "";
    return `<span class="icon ${cls}" aria-hidden="true">${svg}</span>`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message, type = "info", duration = 4200) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const iconName =
      type === "success"
        ? "checkCircle"
        : type === "error"
        ? "xCircle"
        : type === "warning"
        ? "alertTriangle"
        : "info";

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon" aria-hidden="true">${ICONS[iconName] || ICONS.info}</span>
      <span class="toast-msg">${escapeHtml(message)}</span>
      <button type="button">Đóng</button>
    `;
    const closeBtn = toast.querySelector("button");
    const remove = () => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    };
    closeBtn.addEventListener("click", remove);
    root.appendChild(toast);
    if (duration > 0) setTimeout(remove, duration);
  }

  function openModal(html, onBind) {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.innerHTML = `<div class="modal-box">${html}</div>`;
    root.classList.remove("hidden");
    const onOverlayClick = (e) => {
      if (e.target === root) closeModal();
    };
    root.onclick = onOverlayClick;
    if (typeof onBind === "function") onBind(root, closeModal);
  }

  function closeModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.classList.add("hidden");
    root.innerHTML = "";
    root.onclick = null;
  }

  function resolveNavIcon(item) {
    if (item.icon) return item.icon;
    const label = (item.label || "").toLowerCase();
    if (label.includes("tổng quan")) return "grid";
    if (label.includes("tìm bác sĩ")) return "search";
    if (label.includes("lịch sử")) return "fileText";
    if (label.includes("lịch biểu")) return "calendar";
    if (label.includes("lịch hẹn")) return "calendar";
    if (label.includes("chuyên khoa")) return "layers";
    if (label.includes("thuốc")) return "pill";
    if (label.includes("danh sách chờ")) return "clipboard";
    if (label.includes("khám bệnh")) return "stethoscope";
    if (label.includes("bác sĩ")) return "userCheck";
    if (label.includes("tài khoản")) return "users";
    if (label.includes("phân quyền")) return "shield";
    return "";
  }

  function renderHeader({ account, roleLabel, navItems, onNavClick }) {
    const header = document.getElementById("app-header");
    if (!header) return;

    const navHtml = navItems
      .map((item) => {
        const ic = resolveNavIcon(item);
        const iconHtml = ic ? icon(ic, "icon-sm") : "";
        if (item.href) {
          return `<a href="${escapeHtml(item.href)}" class="nav-link ${item.active ? "active" : ""}">${iconHtml}<span>${escapeHtml(item.label)}</span></a>`;
        }
        return `<button type="button" class="nav-link ${item.active ? "active" : ""}" data-nav="${escapeHtml(item.key)}" ${item.disabled ? "disabled" : ""}>${iconHtml}<span>${escapeHtml(item.label)}</span></button>`;
      })
      .join("");

    const initials = window.ClinicStore.getInitials(account.fullName);

    header.innerHTML = `
      <div class="app-logo">
        <div class="brand-mark" aria-hidden="true">${ICONS.cross}</div>
        <div class="brand-text">
          <span class="brand-name">Phòng khám An Tâm</span>
          ${roleLabel ? `<span class="app-logo-badge">${escapeHtml(roleLabel)}</span>` : ""}
        </div>
      </div>
      <nav class="app-nav" aria-label="Điều hướng chính">
        <div class="nav-links">${navHtml}</div>
        <div class="nav-account">
          <button type="button" class="nav-link logout-btn" id="btn-logout">
            ${icon("logout", "icon-sm")}<span>Đăng xuất</span>
          </button>
          <div class="user-chip" title="${escapeHtml(account.fullName)} (${escapeHtml(account.role)})">
            <div class="user-chip-info">
              <span class="user-chip-name">${escapeHtml(account.fullName)}</span>
              <span class="user-chip-role">${escapeHtml(account.role)}</span>
            </div>
            <div class="avatar user-avatar">${escapeHtml(initials)}</div>
          </div>
        </div>
      </nav>
    `;

    header.querySelectorAll("button[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (typeof onNavClick === "function") onNavClick(btn.dataset.nav);
      });
    });

    const logoutBtn = header.querySelector("#btn-logout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        window.ClinicStore.clearSession();
        window.location.href = "../index.html";
      });
    }
  }

  async function exportElementToPdf(elementId, filename, triggerBtn) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const oldHtml = triggerBtn ? triggerBtn.innerHTML : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Đang tạo PDF...";
    }

    try {
      if (typeof window.html2pdf === "function") {
        await window
          .html2pdf()
          .set({
            margin: 10,
            filename,
            image: { type: "jpeg", quality: 0.98 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              ignoreElements: (node) => node.classList && node.classList.contains("no-pdf"),
            },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          })
          .from(el)
          .save();
        showToast("Đã xuất tệp PDF thành công.", "success");
      } else {
        showToast("Không tải được thư viện html2pdf (đang ngoại tuyến). Đang mở hộp thoại in để lưu PDF.", "warning", 5000);
        window.print();
      }
    } catch (err) {
      console.error("Lỗi tạo PDF:", err);
      showToast("Xuất PDF trực tiếp gặp lỗi. Đang chuyển sang chế độ in để lưu PDF.", "warning", 5000);
      window.print();
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.innerHTML = oldHtml;
      }
    }
  }

  window.ClinicUI = {
    ICONS,
    icon,
    escapeHtml,
    showToast,
    openModal,
    closeModal,
    renderHeader,
    exportElementToPdf,
  };
})();
