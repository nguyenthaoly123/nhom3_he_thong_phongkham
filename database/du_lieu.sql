USE PhongKhamAnTam;
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @HomNay DATE = CAST(GETDATE() AS DATE);

INSERT INTO QUAN_TRI_VIEN (MaQTV, HoTen, Email, VaiTro) VALUES
  ('QTV01', N'Quản trị viên hệ thống', 'admin@antam.vn', N'Quản trị viên');

INSERT INTO CHUYEN_KHOA (MaCK, MaQTV, TenCK, MoTa) VALUES
  ('CK01', 'QTV01', N'Nội tổng quát', N'Khám và điều trị bệnh nội khoa thông thường'),
  ('CK02', 'QTV01', N'Da liễu', N'Các bệnh về da, tóc, móng'),
  ('CK03', 'QTV01', N'Tim mạch', N'Tầm soát và điều trị bệnh tim mạch'),
  ('CK04', 'QTV01', N'Nhi khoa', N'Khám bệnh cho trẻ em');

INSERT INTO BAC_SI (MaBS, MaCK, HoTen, HocVi, GiaKham) VALUES
  ('BS001', 'CK01', N'BS. Nguyễn Văn An', N'Thạc sĩ', 300000),
  ('BS002', 'CK01', N'BS. Trần Thị Bình', N'Bác sĩ', 250000),
  ('BS003', 'CK02', N'BS. Lê Minh Châu', N'Bác sĩ', 200000),
  ('BS004', 'CK03', N'BS. Phạm Quốc Huy', N'Tiến sĩ', 350000),
  ('BS005', 'CK02', N'BS. Võ Văn Dũng', N'Bác sĩ', 220000);

INSERT INTO LICH_LAM_VIEC (MaLich, MaBS, NgayTruc, CaTruc, PhongKham) VALUES
  ('LV01', 'BS001', DATEADD(DAY, 0, @HomNay), 'morning', 'P101'),
  ('LV02', 'BS002', DATEADD(DAY, 0, @HomNay), 'morning', 'P102'),
  ('LV03', 'BS004', DATEADD(DAY, 0, @HomNay), 'morning', 'P201'),
  ('LV04', 'BS001', DATEADD(DAY, 0, @HomNay), 'afternoon', 'P101'),
  ('LV05', 'BS003', DATEADD(DAY, 0, @HomNay), 'afternoon', 'P102'),
  ('LV06', 'BS001', DATEADD(DAY, 1, @HomNay), 'morning', 'P101'),
  ('LV07', 'BS002', DATEADD(DAY, 1, @HomNay), 'morning', 'P102'),
  ('LV08', 'BS004', DATEADD(DAY, 1, @HomNay), 'morning', 'P201'),
  ('LV09', 'BS003', DATEADD(DAY, 1, @HomNay), 'afternoon', 'P101'),
  ('LV10', 'BS002', DATEADD(DAY, 1, @HomNay), 'afternoon', 'P102'),
  ('LV11', 'BS004', DATEADD(DAY, 1, @HomNay), 'afternoon', 'P201'),
  ('LV12', 'BS001', DATEADD(DAY, 2, @HomNay), 'morning', 'P101'),
  ('LV13', 'BS002', DATEADD(DAY, 2, @HomNay), 'morning', 'P102'),
  ('LV14', 'BS004', DATEADD(DAY, 2, @HomNay), 'morning', 'P201'),
  ('LV15', 'BS001', DATEADD(DAY, 2, @HomNay), 'afternoon', 'P101'),
  ('LV16', 'BS003', DATEADD(DAY, 2, @HomNay), 'afternoon', 'P102'),
  ('LV17', 'BS001', DATEADD(DAY, 3, @HomNay), 'morning', 'P101'),
  ('LV18', 'BS002', DATEADD(DAY, 3, @HomNay), 'morning', 'P102'),
  ('LV19', 'BS004', DATEADD(DAY, 3, @HomNay), 'morning', 'P201'),
  ('LV20', 'BS003', DATEADD(DAY, 3, @HomNay), 'afternoon', 'P101'),
  ('LV21', 'BS002', DATEADD(DAY, 3, @HomNay), 'afternoon', 'P102'),
  ('LV22', 'BS004', DATEADD(DAY, 3, @HomNay), 'afternoon', 'P201'),
  ('LV23', 'BS001', DATEADD(DAY, 4, @HomNay), 'morning', 'P101'),
  ('LV24', 'BS002', DATEADD(DAY, 4, @HomNay), 'morning', 'P102'),
  ('LV25', 'BS004', DATEADD(DAY, 4, @HomNay), 'morning', 'P201'),
  ('LV26', 'BS001', DATEADD(DAY, 4, @HomNay), 'afternoon', 'P101'),
  ('LV27', 'BS003', DATEADD(DAY, 4, @HomNay), 'afternoon', 'P102'),
  ('LV28', 'BS001', DATEADD(DAY, 5, @HomNay), 'morning', 'P101'),
  ('LV29', 'BS002', DATEADD(DAY, 5, @HomNay), 'morning', 'P102'),
  ('LV30', 'BS004', DATEADD(DAY, 5, @HomNay), 'morning', 'P201'),
  ('LV31', 'BS003', DATEADD(DAY, 5, @HomNay), 'afternoon', 'P101'),
  ('LV32', 'BS002', DATEADD(DAY, 5, @HomNay), 'afternoon', 'P102'),
  ('LV33', 'BS004', DATEADD(DAY, 5, @HomNay), 'afternoon', 'P201'),
  ('LV34', 'BS001', DATEADD(DAY, 6, @HomNay), 'morning', 'P101'),
  ('LV35', 'BS002', DATEADD(DAY, 6, @HomNay), 'morning', 'P102'),
  ('LV36', 'BS004', DATEADD(DAY, 6, @HomNay), 'morning', 'P201'),
  ('LV37', 'BS001', DATEADD(DAY, 6, @HomNay), 'afternoon', 'P101'),
  ('LV38', 'BS003', DATEADD(DAY, 6, @HomNay), 'afternoon', 'P102'),
  ('LV39', 'BS001', DATEADD(DAY, 7, @HomNay), 'morning', 'P101'),
  ('LV40', 'BS002', DATEADD(DAY, 7, @HomNay), 'morning', 'P102'),
  ('LV41', 'BS004', DATEADD(DAY, 7, @HomNay), 'morning', 'P201'),
  ('LV42', 'BS003', DATEADD(DAY, 7, @HomNay), 'afternoon', 'P101'),
  ('LV43', 'BS002', DATEADD(DAY, 7, @HomNay), 'afternoon', 'P102'),
  ('LV44', 'BS004', DATEADD(DAY, 7, @HomNay), 'afternoon', 'P201');

INSERT INTO BENH_NHAN (MaBN, HoTen, SoDienThoai, Email) VALUES
  ('BN001', N'Trần Thị Mai', '0901234567', 'mai.tran@gmail.com'),
  ('BN002', N'Lê Văn Hùng', '0912345678', 'hung.le@gmail.com'),
  ('BN003', N'Phạm Thu Hà', '0987654321', 'ha.pham@gmail.com'),
  ('BN004', N'Nguyễn Văn Nam', '0933445566', 'nam.nguyen@gmail.com');

INSERT INTO CA_KHAM (MaCaKham, MaBN, MaBS, NgayKham, GioKham, TrangThai, LyDoHuy) VALUES
  ('PK0001', 'BN001', 'BS001', DATEADD(DAY, 0, @HomNay), '08:00', 'DaXacNhan', NULL),
  ('PK0002', 'BN002', 'BS001', DATEADD(DAY, 0, @HomNay), '09:00', 'DaXacNhan', NULL),
  ('PK0003', 'BN003', 'BS001', DATEADD(DAY, 0, @HomNay), '14:00', 'DaXacNhan', NULL),
  ('PK0004', 'BN001', 'BS001', DATEADD(DAY, 2, @HomNay), '08:00', 'DaXacNhan', NULL),
  ('PK0005', 'BN002', 'BS001', DATEADD(DAY, 2, @HomNay), '08:00', 'ChoXacNhan', NULL),
  ('PK0006', 'BN003', 'BS003', DATEADD(DAY, 1, @HomNay), '14:00', 'ChoXacNhan', NULL),
  ('PK0007', 'BN004', 'BS004', DATEADD(DAY, 3, @HomNay), '09:00', 'ChoXacNhan', NULL),
  ('PK0008', 'BN001', 'BS002', DATEADD(DAY, 4, @HomNay), '10:00', 'DaXacNhan', NULL),
  ('PK0009', 'BN001', 'BS003', DATEADD(DAY, 5, @HomNay), '15:00', 'DaXacNhan', NULL),
  ('PK0097', 'BN001', 'BS001', DATEADD(DAY, -20, @HomNay), '08:30', 'HoanThanh', NULL),
  ('PK0098', 'BN001', 'BS003', DATEADD(DAY, -45, @HomNay), '09:00', 'HoanThanh', NULL),
  ('PK0099', 'BN002', 'BS001', DATEADD(DAY, -30, @HomNay), '10:00', 'HoanThanh', NULL),
  ('PK0100', 'BN001', 'BS001', DATEADD(DAY, -5, @HomNay), '08:00', 'HoanThanh', NULL);

INSERT INTO BENH_AN (MaBenhAn, MaCaKham, TrieuChung, SinhHieu, ChanDoan, LoiDan) VALUES
  ('BA0097', 'PK0097', N'Đau đầu, mệt mỏi, rát họng', N'Mạch 82; Huyết áp 118/76; Nhiệt độ 37.2°C', N'Viêm họng cấp', N'Uống thuốc đúng liều. Nghỉ ngơi, uống nhiều nước. Nếu sốt cao hoặc triệu chứng kéo dài, hãy quay lại phòng khám.'),
  ('BA0098', 'PK0098', N'Ngứa rải rác ở cẳng tay, nổi mẩn đỏ nhẹ', N'Mạch 78; Huyết áp 120/80; Nhiệt độ 36.7°C', N'Viêm da dị ứng', N'Tránh tiếp xúc với các tác nhân gây dị ứng. Không tự ý sử dụng thuốc ngoài đơn.'),
  ('BA0099', 'PK0099', N'Ợ chua, đau rát vùng thượng vị', N'Mạch 80; Huyết áp 122/80; Nhiệt độ 36.6°C', N'Viêm dạ dày', N'Ăn uống đúng giờ, hạn chế đồ cay nóng và chất kích thích.'),
  ('BA0100', 'PK0100', N'Không có triệu chứng bất thường', N'Mạch 76; Huyết áp 120/80; Nhiệt độ 36.6°C', N'Sức khỏe ổn định', N'Duy trì chế độ ăn uống và sinh hoạt lành mạnh.');

INSERT INTO CHI_DINH_CLS (MaChiDinh, MaBenhAn, TenDichVu, KetQua, TrangThai, DonGia) VALUES
  (1001, 'BA0097', N'Công thức máu', N'Các chỉ số trong giới hạn bình thường', 'DaHoanThanh', 100000),
  (1002, 'BA0097', N'Đo nhiệt độ', N'37.2°C', 'DaHoanThanh', 20000),
  (1003, 'BA0100', N'Đo huyết áp', N'120/80 mmHg', 'DaHoanThanh', 30000);

INSERT INTO THUOC (MaThuoc, MaQTV, TenThuoc, DonViTinh, TonKho) VALUES
  ('T01', 'QTV01', N'Paracetamol 500mg', N'Viên', 200),
  ('T02', 'QTV01', N'Amoxicillin 500mg', N'Viên', 60),
  ('T03', 'QTV01', N'Omeprazol 20mg', N'Viên', 10),
  ('T04', 'QTV01', N'Siro ho Prospan', N'Chai', 15),
  ('T05', 'QTV01', N'Vitamin C 500mg', N'Viên', 120),
  ('T06', 'QTV01', N'Cetirizine 10mg', N'Viên', 45);

INSERT INTO DON_THUOC (MaDonThuoc, MaBenhAn, NgayKe, GhiChu) VALUES
  ('DT0097', 'BA0097', DATEADD(DAY, -20, @HomNay), NULL),
  ('DT0098', 'BA0098', DATEADD(DAY, -45, @HomNay), NULL),
  ('DT0099', 'BA0099', DATEADD(DAY, -30, @HomNay), NULL);

INSERT INTO CT_DON_THUOC (MaDonThuoc, MaThuoc, SoLuong, LieuDung, CachDung) VALUES
  ('DT0097', 'T01', 15, N'1 Viên/lần, 3 lần/ngày, 5 ngày', N'sau ăn'),
  ('DT0097', 'T05', 10, N'1 Viên/lần, 2 lần/ngày, 5 ngày', N'sau ăn sáng/trưa'),
  ('DT0098', 'T06', 7, N'1 Viên/lần, 1 lần/ngày, 7 ngày', N'trước khi ngủ'),
  ('DT0099', 'T03', 14, N'1 Viên/lần, 2 lần/ngày, 7 ngày', N'trước ăn sáng 30 phút');

COMMIT TRANSACTION;
GO
