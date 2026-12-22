# Phòng khám An Tâm – Hệ thống đặt lịch khám bệnh cho phòng khám tư nhân

Đồ án môn Công nghệ phần mềm (Nhóm 3): ứng dụng web mô phỏng quy trình của một phòng khám tư, từ lúc bệnh nhân đặt lịch, bác sĩ thăm khám và kê đơn, đến khi quản trị viên điều phối và quản lý danh mục.

## Chức năng

### Bệnh nhân
- Đăng ký, đăng nhập, đặt lại mật khẩu
- Tìm bác sĩ theo chuyên khoa, tên, ngày khám và chọn khung giờ trống
- Đặt lịch, đổi lịch, hủy lịch (trước giờ khám ít nhất 24 giờ; lịch ở trạng thái “Cần điều phối” không bị giới hạn này)
- Xem lịch sử khám, tải phiếu khám và đơn thuốc dạng PDF, đặt lịch tái khám

### Bác sĩ
- Xem lịch khám hôm nay và các lịch hẹn sắp tới
- Đăng ký báo bận (trước ít nhất 24 giờ)
- Quản lý danh sách chờ
- Khám bệnh: xem lịch sử y tế, ghi nhận thăm khám, chỉ định cận lâm sàng, kết luận và kê đơn (tự trừ tồn kho thuốc)

### Quản trị viên
- Trang tổng quan: số lịch hẹn, tỷ lệ xác nhận/hoàn tất, thuốc sắp hết
- Xác nhận và điều phối lịch hẹn
- Quản lý chuyên khoa, thuốc, hồ sơ và lịch làm việc của bác sĩ
- Quản lý tài khoản và phân quyền theo vai trò

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Giao diện và xử lý | HTML, CSS, JavaScript thuần |
| Lưu dữ liệu khi chạy demo | `localStorage` của trình duyệt |
| Thiết kế cơ sở dữ liệu | Microsoft SQL Server |
| Xuất PDF | html2pdf.js |


## Cấu trúc thư mục

```
├── CODEFINAL/
│   ├── index.html      # Trang đăng nhập
│   ├── pages/          # Trang của bệnh nhân, bác sĩ, quản trị
│   ├── js/             # Xử lý nghiệp vụ và dữ liệu mẫu
│   └── css/            # Giao diện
└── database/
    ├── schema.sql      # Tạo database PhongKhamAnTam
    └── du_lieu.sql     # Thêm dữ liệu mẫu
```

## Hướng dẫn chạy

### Ứng dụng web

1. Tải mã nguồn: bấm **Code → Download ZIP** trên GitHub rồi giải nén (hoặc dùng `git clone`).
2. Mở file `CODEFINAL/index.html` bằng Chrome hoặc Edge. Bạn cũng có thể dùng extension **Live Server** của VS Code.
3. Đăng nhập bằng một tài khoản mẫu.

Không cần cài đặt thêm thư viện. Cần có Internet để tải phông chữ và thư viện xuất PDF.

### Tài khoản mẫu

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Bệnh nhân | `mai.tran` | `123456` |
| Bác sĩ | `bs.an` | `123456` |
| Quản trị viên | `admin` | `admin123` |

Chọn đúng vai trò trước khi đăng nhập. Để đưa dữ liệu về ban đầu, bấm **Khôi phục dữ liệu mẫu** ở trang đăng nhập.

### Cơ sở dữ liệu (tùy chọn)

1. Mở SQL Server Management Studio.
2. Chạy `database/schema.sql` **một lần**.
3. Chạy tiếp `database/du_lieu.sql`.

Database gồm 11 bảng: quản trị viên, chuyên khoa, bác sĩ, lịch làm việc, bệnh nhân, ca khám, bệnh án, chỉ định cận lâm sàng, thuốc, đơn thuốc và chi tiết đơn thuốc.

## Hạn chế và hướng phát triển

- Xây dựng backend (API) để kết nối giao diện với SQL Server
- Mã hóa mật khẩu và xác thực phía máy chủ
- Xác minh danh tính (OTP/email) khi đặt lại mật khẩu
- Đồng bộ dữ liệu giữa nhiều thiết bị
