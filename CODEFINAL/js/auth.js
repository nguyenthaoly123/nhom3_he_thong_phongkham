/*
 * js/auth.js
 * Xu ly dang nhap theo 3 vai tro (Benh nhan, Bac si, Quan tri vien),
 * dang ky tai khoan benh nhan va khoi phuc mat khau bang du lieu localStorage.
 */

(function () {
  const { loadDB, saveDB, resetDB, setSession, getCurrentAccount, getHomePageForRole, nextId } = window.ClinicStore;
  const { escapeHtml, showToast, openModal } = window.ClinicUI;

  const ROLE_OPTIONS = [
    { key: "Bệnh nhân", label: "Bệnh nhân" },
    { key: "Bác sĩ", label: "Bác sĩ" },
    { key: "Quản trị viên", label: "Quản trị" },
  ];

  const DEMO_ACCOUNTS = [
    { role: "Bệnh nhân", label: "Bệnh nhân (Mai)", user: "mai.tran", pass: "123456" },
    { role: "Bác sĩ", label: "Bác sĩ (BS. An)", user: "bs.an", pass: "123456" },
    { role: "Quản trị viên", label: "Quản trị viên", user: "admin", pass: "admin123" },
  ];

  let selectedRole = "Bệnh nhân";
  let mode = "login"; // login | register

  // Neu da dang nhap hop le thi vao thang man hinh dung vai tro
  const existing = getCurrentAccount();
  if (existing) {
    window.location.href = getHomePageForRole(existing.role, true);
    return;
  }

  function renderDemoPanel() {
    const grid = document.getElementById("demo-accounts-grid");
    grid.innerHTML = DEMO_ACCOUNTS.map(
      (acc, idx) => `
      <button type="button" class="demo-acc-btn" data-demo-idx="${idx}">
        <strong>${escapeHtml(acc.label)}</strong>
        <span>${escapeHtml(acc.user)} / ${escapeHtml(acc.pass)}</span>
      </button>
    `
    ).join("");

    grid.querySelectorAll("button[data-demo-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const acc = DEMO_ACCOUNTS[Number(btn.dataset.demoIdx)];
        mode = "login";
        selectedRole = acc.role;
        renderAuthCard();
        document.getElementById("login-identifier").value = acc.user;
        document.getElementById("login-password").value = acc.pass;
      });
    });
  }

  function openForgotPasswordModal() {
    openModal(
      `
      <h2>Khôi phục mật khẩu</h2>
      <p class="muted" style="margin-top:-8px;margin-bottom:14px;">
        Nhập email, số điện thoại hoặc tên đăng nhập để đặt lại mật khẩu mới.
      </p>
      <form id="forgot-form">
        <div class="form-field">
          <label for="fg-identifier">Email / Số điện thoại / Tên đăng nhập</label>
          <input id="fg-identifier" type="text" required placeholder="VD: mai.tran@gmail.com" />
        </div>
        <div class="form-field">
          <label for="fg-new-pass">Mật khẩu mới</label>
          <input id="fg-new-pass" type="password" minlength="6" required placeholder="Tối thiểu 6 ký tự" />
        </div>
        <div class="form-field">
          <label for="fg-confirm-pass">Xác nhận mật khẩu mới</label>
          <input id="fg-confirm-pass" type="password" minlength="6" required />
        </div>
        <div id="fg-error" class="error-text"></div>
        <div class="modal-actions">
          <button type="button" class="btn-ghost" id="fg-cancel">Hủy</button>
          <button type="submit" class="btn-primary">Đặt lại mật khẩu</button>
        </div>
      </form>
      `,
      (root, close) => {
        root.querySelector("#fg-cancel").addEventListener("click", close);
        root.querySelector("#forgot-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const identifier = root.querySelector("#fg-identifier").value.trim().toLowerCase();
          const newPass = root.querySelector("#fg-new-pass").value;
          const confirmPass = root.querySelector("#fg-confirm-pass").value;
          const errBox = root.querySelector("#fg-error");

          if (newPass !== confirmPass) {
            errBox.textContent = "Mật khẩu xác nhận không khớp.";
            return;
          }

          const db = loadDB();
          const acc = db.accounts.find(
            (a) =>
              a.username.toLowerCase() === identifier ||
              a.email.toLowerCase() === identifier ||
              (a.phone || "") === identifier
          );
          if (!acc) {
            errBox.textContent = "Không tìm thấy tài khoản khớp với thông tin đã nhập.";
            return;
          }
          if (!acc.active) {
            errBox.textContent = "Tài khoản đang bị khóa, vui lòng liên hệ quản trị viên.";
            return;
          }

          acc.password = newPass;
          saveDB(db);
          close();
          showToast(`Đã đặt lại mật khẩu cho tài khoản ${acc.username}.`, "success");
        });
      }
    );
  }

  function renderLogin() {
    const card = document.getElementById("auth-card");
    card.innerHTML = `
      <h2>Phòng khám An Tâm</h2>
      <p class="auth-subtitle">Đăng nhập để tiếp tục sử dụng hệ thống</p>

      <form id="login-form">
        <div class="form-field">
          <label>Bạn là</label>
          <div class="role-options">
            ${ROLE_OPTIONS.map(
              (r) =>
                `<button type="button" data-role="${escapeHtml(r.key)}" class="${selectedRole === r.key ? "active" : ""}">${escapeHtml(r.label)}</button>`
            ).join("")}
          </div>
        </div>

        <div class="form-field">
          <label for="login-identifier">Email / Số điện thoại / Tên đăng nhập</label>
          <input id="login-identifier" type="text" required placeholder="Nhập thông tin đăng nhập" />
        </div>

        <div class="form-field">
          <label for="login-password">Mật khẩu</label>
          <input id="login-password" type="password" required placeholder="Nhập mật khẩu" />
        </div>

        <div id="login-error" class="error-text" style="margin-bottom:8px;"></div>

        <button type="submit" class="btn-primary auth-submit">Đăng nhập</button>
      </form>

      <div class="auth-links">
        <button type="button" class="auth-link-btn" id="btn-forgot">Quên mật khẩu?</button>
        ${
          selectedRole === "Bệnh nhân"
            ? `<button type="button" class="auth-link-btn" id="btn-go-register">Đăng ký tài khoản bệnh nhân</button>`
            : `<span class="muted">Tài khoản nội bộ do quản trị viên cấp</span>`
        }
      </div>
    `;

    card.querySelectorAll("button[data-role]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedRole = btn.dataset.role;
        renderLogin();
      });
    });

    card.querySelector("#btn-forgot").addEventListener("click", openForgotPasswordModal);

    const regBtn = card.querySelector("#btn-go-register");
    if (regBtn) {
      regBtn.addEventListener("click", () => {
        mode = "register";
        renderAuthCard();
      });
    }

    card.querySelector("#login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const identifier = card.querySelector("#login-identifier").value.trim().toLowerCase();
      const password = card.querySelector("#login-password").value;
      const errBox = card.querySelector("#login-error");
      errBox.textContent = "";

      const db = loadDB();
      const acc = db.accounts.find(
        (a) =>
          a.role === selectedRole &&
          (a.username.toLowerCase() === identifier ||
            a.email.toLowerCase() === identifier ||
            (a.phone || "") === identifier)
      );

      if (!acc || acc.password !== password) {
        errBox.textContent = "Sai vai trò, thông tin đăng nhập hoặc mật khẩu.";
        return;
      }
      if (!acc.active) {
        errBox.textContent = "Tài khoản của bạn đang bị khóa. Vui lòng liên hệ phòng khám.";
        return;
      }

      setSession(acc);
      window.location.href = getHomePageForRole(acc.role, true);
    });
  }

  function renderRegister() {
    const card = document.getElementById("auth-card");
    card.innerHTML = `
      <h2>Đăng ký tài khoản bệnh nhân</h2>
      <p class="auth-subtitle">Tài khoản bác sĩ do quản trị viên tạo</p>

      <form id="register-form">
        <div class="form-field">
          <label for="reg-name">Họ và tên</label>
          <input id="reg-name" type="text" required placeholder="VD: Nguyễn Văn Minh" />
        </div>

        <div class="grid-2">
          <div class="form-field">
            <label for="reg-phone">Số điện thoại</label>
            <input id="reg-phone" type="tel" required maxlength="10" placeholder="0xxxxxxxxx" />
          </div>
          <div class="form-field">
            <label for="reg-email">Email</label>
            <input id="reg-email" type="email" required placeholder="email@gmail.com" />
          </div>
        </div>

        <div class="form-field">
          <label for="reg-username">Tên đăng nhập (không bắt buộc)</label>
          <input id="reg-username" type="text" placeholder="Để trống sẽ lấy phần trước @ của email" />
        </div>

        <div class="form-field">
          <label for="reg-password">Mật khẩu</label>
          <input id="reg-password" type="password" required minlength="6" placeholder="Tối thiểu 6 ký tự" />
        </div>

        <div class="form-field">
          <label for="reg-confirm">Xác nhận mật khẩu</label>
          <input id="reg-confirm" type="password" required minlength="6" />
        </div>

        <div id="reg-error" class="error-text" style="margin-bottom:8px;"></div>

        <button type="submit" class="btn-primary auth-submit">Đăng ký</button>
      </form>

      <p class="switch-page">
        Đã có tài khoản?
        <button type="button" class="auth-link-btn" id="btn-go-login">Đăng nhập</button>
      </p>
    `;

    card.querySelector("#btn-go-login").addEventListener("click", () => {
      mode = "login";
      selectedRole = "Bệnh nhân";
      renderAuthCard();
    });

    card.querySelector("#register-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fullName = card.querySelector("#reg-name").value.trim();
      const phone = card.querySelector("#reg-phone").value.trim();
      const email = card.querySelector("#reg-email").value.trim().toLowerCase();
      const customUser = card.querySelector("#reg-username").value.trim();
      const password = card.querySelector("#reg-password").value;
      const confirm = card.querySelector("#reg-confirm").value;
      const errBox = card.querySelector("#reg-error");
      errBox.textContent = "";

      if (!/^0\d{9}$/.test(phone)) {
        errBox.textContent = "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.";
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        errBox.textContent = "Email không đúng định dạng.";
        return;
      }
      if (password !== confirm) {
        errBox.textContent = "Mật khẩu xác nhận không khớp.";
        return;
      }

      const username = (customUser || email.split("@")[0]).toLowerCase();
      const db = loadDB();

      if (db.accounts.some((a) => a.email.toLowerCase() === email)) {
        errBox.textContent = "Email này đã được đăng ký.";
        return;
      }
      if (db.accounts.some((a) => a.phone === phone)) {
        errBox.textContent = "Số điện thoại này đã được đăng ký.";
        return;
      }
      if (db.accounts.some((a) => a.username.toLowerCase() === username)) {
        errBox.textContent = "Tên đăng nhập đã tồn tại, vui lòng nhập tên khác.";
        return;
      }

      const patientId = nextId("BN", db.patients, 3);
      db.patients.push({ id: patientId, fullName, phone, email });
      db.accounts.push({
        id: nextId("TK", db.accounts, 2),
        fullName,
        username,
        email,
        phone,
        password,
        role: "Bệnh nhân",
        linkedId: patientId,
        active: true,
      });
      saveDB(db);

      showToast("Đăng ký thành công! Bạn có thể đăng nhập ngay.", "success");
      mode = "login";
      selectedRole = "Bệnh nhân";
      renderAuthCard();
      document.getElementById("login-identifier").value = username;
    });
  }

  function renderAuthCard() {
    if (mode === "register") renderRegister();
    else renderLogin();
  }

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    if (!window.confirm("Khôi phục toàn bộ dữ liệu mẫu? Mọi thay đổi hiện tại sẽ bị ghi đè.")) return;
    resetDB();
    showToast("Đã khôi phục dữ liệu mẫu ban đầu.", "success");
  });

  renderAuthCard();
  renderDemoPanel();
})();
