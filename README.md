# UniSpace — Student Hub
Dự án website UniSpace gồm đúng 4 trang chính, chạy trực tiếp bằng VS Code Live Server
trang web chỉ mang tính tham khảo, là bài tập thực hành của môn web design

Có thể mở trực tiếp `index.html` trong trình duyệt, nhưng Live Server được khuyến nghị để các chức năng hoạt động ổn định.
## Các trang
- `index.html` — Dashboard
- `expense.html` — Smart Expense, quản lý ví và số dư
- `schedule.html` — Smart Schedule
- `lien_he.html` — Contact
## Cấu trúc
- `css/` — CSS dùng chung, theme, responsive và CSS riêng từng trang.
- `js/` — localStorage, theme, Dashboard, Expense, Schedule, UniBot, Excel và Contact.
- `assets/images/`, `assets/icons/` — thư mục tài nguyên dự án.

## Lưu ý
- Dữ liệu ứng dụng được lưu trong localStorage của trình duyệt. Nút **Reset Demo Data** trong menu avatar có thể khôi phục dữ liệu demo.
- Trong Smart Expense, tab **Ví** cho phép thêm ví, xem số dư theo các giao dịch và chọn ví mặc định.
- Chart.js và SheetJS được tải từ CDN; cần Internet để sử dụng thư viện biểu đồ và Excel đầy đủ. Các chức năng chính khác chạy bằng HTML, CSS và JavaScript thuần.

## Ngôn ngữ & liên hệ
- Dùng nút **EN / VI** ở thanh điều hướng để đổi ngôn ngữ; lựa chọn được lưu trên trình duyệt.
- **Contact / Liên hệ** trên navbar mở trang `lien_he.html`.
- Trang `lien_he.html` chỉ hiển thị thông tin liên hệ cá nhân: Lương Thị Mai Linh và số điện thoại.
- **Sao chép lịch:** trong Smart Schedule, giữ `Ctrl` và kéo tiêu đề/ô của ngày nguồn sang ngày đích để sao chép toàn bộ sự kiện và công việc trong ngày. Các thiết lập sự kiện (giờ, loại, màu, nhắc nhở, địa điểm, mô tả, cả ngày/chuỗi lặp) được giữ lại; task được tạo bản mới ở trạng thái chưa hoàn thành. Có thể giữ `Ctrl` khi kéo một sự kiện để sao chép riêng sự kiện đó sang ngày khác.
