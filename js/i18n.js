(function () {
  'use strict';

  const KEY = 'unispace_language';
  const viToEn = {
    'Đổi theme': 'Change theme', 'Mở UniBot': 'Open UniBot', 'Tài khoản demo': 'Demo account', 'Menu': 'Menu',
    'Contact': 'Contact', 'Liên hệ': 'Contact', 'LIÊN HỆ': 'CONTACT', 'Các cách liên hệ': 'Ways to contact me', 'Gọi điện': 'Call', 'Sao chép SĐT': 'Copy phone number',
    'Liên hệ cá nhân': 'Personal contact', 'Mình luôn sẵn sàng kết nối và trao đổi với bạn.': 'I’m always happy to connect and chat with you.',
    'Hotline': 'Hotline', 'Email': 'Email', 'Lương Thị Mai Linh': 'Lương Thị Mai Linh',
    'Gọi cho mình': 'Call me', 'Gửi email': 'Send email', 'Facebook': 'Facebook',
    'Sao chép số điện thoại': 'Copy phone number', 'Đã sao chép số điện thoại.': 'Phone number copied.',
    'UniSpace — Your Student Life, Organized 🎓': 'UniSpace — Your Student Life, Organized 🎓',
    'Đồ án Thiết kế Web • Dữ liệu demo giả lập • Lưu trữ bằng localStorage': 'Web Design project • Fictional demo data • Stored in localStorage',
    'Home': 'Home', 'Smart Expense': 'Smart Expense', 'Smart Schedule': 'Smart Schedule',
    'Good morning, Student A! ☀️': 'Good morning, Student A! ☀️',
    'Good afternoon, Student A! 🌤️': 'Good afternoon, Student A! 🌤️',
    'Good evening, Student A! 🌆': 'Good evening, Student A! 🌆',
    'Good night, Student A! 🌙': 'Good night, Student A! 🌙',
    'Financial Overview': 'Financial Overview', 'Study Overview': 'Study Overview', 'Upcoming Events': 'Upcoming Events',
    'Chi tiết →': 'Details →', 'Mở Schedule →': 'Open Schedule →', '📅 Truy cập nhanh Schedule': '📅 Open Schedule',
    'Tổng số dư hiện tại': 'Current balance', 'Thu tháng này': 'Income this month', 'Chi tháng này': 'Expenses this month',
    'Ngân sách còn lại': 'Budget remaining', '🎯 Ngân sách tháng này': '🎯 Monthly budget',
    'Môn học tiếp theo': 'Next class', 'Lịch học hôm nay': "Today's schedule", 'Việc cần làm & Deadline': 'Tasks & deadlines',
    'Tiến độ học tập': 'Study progress', 'Deadline sắp tới': 'Upcoming deadlines', 'Hôm nay': 'Today',
    'Hôm nay không có lịch học. Nghỉ ngơi hoặc ôn bài nhẹ nhàng nhé!': 'No classes today. Take a break or do a little review!',
    'Không còn việc nào. Tuyệt vời! 🎉': 'No tasks left. Great job! 🎉',
    'Chưa có việc nào hoàn thành gần đây.': 'No recently completed tasks.',
    'Vừa hoàn thành gần đây': 'Recently completed', 'Đã xong': 'Done', 'Còn lại': 'Remaining', 'hoàn thành': 'complete',
    'Đã hoàn thành': 'Completed', 'Còn': 'Due in', 'Quá hạn': 'Overdue', 'Hôm nay': 'Today', 'Cả ngày': 'All day',
    'sự kiện': 'events', 'Giao dịch gần đây': 'Recent transactions', 'Chưa có giao dịch nào': 'No transactions yet',
    'Hãy thêm giao dịch đầu tiên của bạn!': 'Add your first transaction!', 'Chi tiêu nhiều nhất:': 'Top spending category:',
    'Tháng này bạn chưa chi tiêu cho danh mục nào.': 'No spending recorded this month.',
    'Thưởng': 'Bonus',
    'Không có ngân sách': 'No budget set', 'Đã dùng': 'Used',     'Note Manager': 'Notes', 'Thêm ghi chú': 'Add note',
    'Smart Calculator': 'Smart Calculator', 'Mẹo: bấm': 'Tip: press', 'để nhân nhanh': 'to quickly multiply by',
    'Ngày hôm nay trống trải': 'Your day is clear', 'Thêm lịch trình mới để ngày thêm ý nghĩa!': 'Add an event to make the day meaningful!',
    'Chưa có sự kiện sắp tới': 'No upcoming events', 'Tạo lịch trình mới trong Smart Schedule nhé!': 'Create an event in Smart Schedule!',
    'Đã hoàn thành công việc': 'Tasks completed', 'Không có deadline nào. Tuyệt vời! 🎉': 'No upcoming deadlines. Great! 🎉',
    'Thêm giao dịch': 'Add transaction', 'Sửa giao dịch': 'Edit transaction', 'Lưu giao dịch': 'Save transaction',
    'Tên giao dịch': 'Transaction name', 'Số tiền': 'Amount', 'Loại giao dịch': 'Transaction type', 'Danh mục': 'Category',
    'Ngày giao dịch': 'Date', 'Ghi chú': 'Note', 'Ví / tài khoản': 'Wallet / account', 'Thu nhập': 'Income', 'Chi tiêu': 'Expense',
    'Tất cả': 'All', 'Tìm kiếm': 'Search', 'Tìm giao dịch...': 'Search transactions...', 'Lọc': 'Filter',
    'Ngân sách': 'Budgets', 'Danh mục': 'Categories', 'Chia tiền nhóm': 'Group expenses', 'Báo cáo': 'Reports',
    'Thêm ngân sách': 'Add budget', 'Thêm danh mục': 'Add category', 'Thêm giao dịch mới': 'Add transaction',
    'Tổng thu': 'Total income', 'Tổng chi': 'Total expenses', 'Số giao dịch': 'Transactions',
    'Tháng này': 'This month', 'Tháng trước': 'Last month', '7 ngày qua': 'Last 7 days', '30 ngày qua': 'Last 30 days',
    '90 ngày qua': 'Last 90 days', 'Thu & Chi theo tháng': 'Income & expenses by month', 'Dòng tiền theo thời gian': 'Cash flow over time',
    'Tạo sự kiện': 'Create event', 'Chỉnh sửa sự kiện': 'Edit event', 'Tên sự kiện': 'Event title', 'Địa điểm': 'Location',
    'Mô tả': 'Description', 'Ngày': 'Date', 'Giờ bắt đầu': 'Start time', 'Giờ kết thúc': 'End time', 'Nhắc nhở': 'Reminder',
    'Lịch học': 'Class', 'Bài tập': 'Assignment', 'Thi cử': 'Exam', 'Cá nhân': 'Personal', 'Khác': 'Other',
    'Ngày': 'Day', 'Tuần': 'Week', 'Tháng': 'Month', 'Agenda': 'Agenda', 'Hôm nay': 'Today',
    'Công việc': 'Tasks', 'Thêm công việc': 'Add task', 'Tên công việc': 'Task name', 'Deadline': 'Deadline',
    'Mức ưu tiên': 'Priority', 'Thấp': 'Low', 'Trung bình': 'Medium', 'Cao': 'High', 'Gắn với môn học': 'Subject',
    'Lưu': 'Save', 'Lưu công việc': 'Save task', 'Hủy': 'Cancel', 'Xóa': 'Delete', 'Sửa': 'Edit', 'Đóng': 'Close',
    'Xác nhận': 'Confirm', 'Tải xuống': 'Download', 'Nhập Excel': 'Import Excel', 'Xuất Excel': 'Export Excel',
    'Xem trước dữ liệu Import': 'Import preview', 'Xác nhận Import': 'Confirm import', 'Chọn một file Excel': 'Select an Excel file',
    'Chào mừng trở lại!': 'Welcome back!', 'Xin chào!': 'Hello!', 'Bạn có thể chỉnh sửa trước khi lưu.': 'You can edit this before saving.',
    'Có thắc mắc hay góp ý về UniSpace?': 'Questions or feedback about UniSpace?',
    'Số điện thoại': 'Phone number', 'Thành viên nhóm thực hiện UniSpace': 'UniSpace project contributor',
    'Thông tin liên hệ cá nhân': 'Personal contact information', 'UniSpace được xây dựng bằng HTML, CSS và JavaScript thuần.': 'UniSpace is built with HTML, CSS, and vanilla JavaScript.',
    'Quản lý thu chi thông minh — tiêu tiền có kế hoạch, sống chill không lo.': 'Smart money management — plan your spending and enjoy life worry-free.',
    'Lịch học, deadline, công việc — tất cả trong một nơi. Kéo thả để đổi giờ, bấm vào ô trống để tạo sự kiện.': 'Classes, deadlines, and tasks — all in one place. Drag to reschedule or click an empty slot to add an event.',
    'Nhập Excel': 'Import Excel', 'Xuất Excel': 'Export Excel', 'Thêm giao dịch': 'Add transaction',
    'Tổng số dư': 'Total balance', 'Tổng thu nhập': 'Total income', 'Tổng chi tiêu': 'Total expenses',
    'Giao dịch': 'Transactions', 'Ngân sách theo tháng': 'Monthly budgets', 'Quản lý danh mục': 'Manage categories',
    'Chia tiền nhóm': 'Group expenses', 'Báo cáo': 'Reports', 'Tất cả loại': 'All types', 'Tất cả danh mục': 'All categories',
    'Mọi thời gian': 'Any time', 'Năm nay': 'This year', 'Chi tiêu theo danh mục': 'Expenses by category',
    'Thu & Chi theo tháng': 'Income & expenses by month', 'Dòng tiền theo thời gian': 'Cash flow over time',
    'Chi tiết nhóm': 'Group details', 'Thành viên': 'Members', 'Bảng đối soát công nợ': 'Balance settlement',
    'Gợi ý thanh toán tối ưu': 'Suggested settlements', 'Các khoản chi chung': 'Shared expenses', 'Thêm': 'Add',
    'Tạo nhóm mới': 'Create a group', 'Thêm khoản chi chung': 'Add shared expense', 'Xóa nhóm': 'Delete group',
    'Loại sự kiện': 'Event types', 'Task Manager': 'Task Manager', 'Trước': 'Previous', 'Sau': 'Next',
    'Tạo sự kiện': 'Create event', 'Tên sự kiện': 'Event title', 'Loại sự kiện': 'Event type',
    'Bắt đầu': 'Start', 'Kết thúc': 'End', 'Nhắc nhở trước': 'Remind me', 'Không nhắc': 'No reminder',
    'Không lặp lại': 'Does not repeat', 'Hằng ngày': 'Daily', 'Hằng tuần': 'Weekly', 'Hằng tháng': 'Monthly',
    'Hằng năm': 'Yearly', 'Tùy chỉnh ngày trong tuần': 'Custom weekdays', 'Chọn các thứ lặp lại': 'Repeat on weekdays',
    'Sự kiện lặp sẽ được tạo sẵn cho 12 tuần tới để hiển thị trên lịch.': 'Recurring events are generated for the next 12 weeks.',
    'Chi tiết sự kiện': 'Event details', 'Sao chép': 'Duplicate', 'Chỉnh sửa': 'Edit', 'Xóa sự kiện': 'Delete event',
    'Tên giao dịch': 'Transaction name', 'Loại giao dịch': 'Transaction type', 'Ví / Tài khoản': 'Wallet / Account',
    'Ví tiền mặt': 'Cash wallet', 'Ví': 'Wallet', '👛 Ví': '👛 Wallet',
    'Ví & số dư': 'Wallets & balances', 'Tên ví': 'Wallet name',
    'Thêm ví': 'Add wallet', 'Ví mặc định': 'Default wallet', 'Đặt làm mặc định': 'Set as default',
    'Số dư': 'Balance', 'Ví dụ: Tiền mặt, MBbank...': 'e.g. Cash, MBbank...',
    'Vui lòng nhập tên ví.': 'Enter a wallet name.', 'Ví này đã tồn tại.': 'This wallet already exists.',
    'Đã thêm ví.': 'Wallet added.', 'Đã cập nhật ví mặc định.': 'Default wallet updated.',
    'Ghi chú thêm (không bắt buộc)': 'Optional note', 'Ghi chú': 'Notes',
    'Tags (cách nhau bằng dấu phẩy)': 'Tags (comma-separated)', 'VD: bạn bè, học tập': 'e.g. friends, study',
    'Chi tiết giao dịch': 'Transaction details', 'Tháng': 'Month', 'Số tiền (₫)': 'Amount (₫)',
    'Màu sự kiện': 'Event color', 'Thêm ghi chú': 'Add a note', 'Tiêu đề': 'Title', 'Nội dung': 'Content',
    'Màu giấy nhớ': 'Note color', 'Viết điều bạn muốn ghi nhớ...': 'Write something to remember...',
    'Mức ưu tiên': 'Priority', 'Gắn với môn học': 'Subject', 'Thấp': 'Low', 'Trung bình': 'Medium', 'Cao': 'High',
    'Xem trước dữ liệu Import': 'Import data preview', 'Xác nhận Import': 'Confirm import', 'Import': 'Import',
    'Số tiền': 'Amount', 'Ngày': 'Date', 'Danh mục': 'Category', 'Địa điểm': 'Location', 'Mô tả': 'Description',
    'Lặp lại': 'Repeat', 'Lịch học': 'Class', 'Bài tập': 'Assignment', 'Thi cử': 'Exam', 'Làm thêm': 'Part-time work',
    'Giải trí': 'Leisure', 'Sự kiện nhóm': 'Group event', 'Cá nhân': 'Personal', 'Khác': 'Other',
    'Ăn uống': 'Food & drink', 'Học tập': 'Study', 'Sinh hoạt phí': 'Living expenses', 'Đi lại': 'Transport',
    'Hoàn thành': 'Complete', 'Chưa hoàn thành': 'Incomplete', 'Tạo nhanh': 'Quick add', 'Lưu sự kiện': 'Save event',
    'Lưu giao dịch': 'Save transaction', 'Lưu công việc': 'Save task', 'Lưu ghi chú': 'Save note',
    'Vui lòng nhập tiêu đề ghi chú!': 'Please enter a note title!', 'Vui lòng điền đủ thông tin lịch trình!': 'Please complete all event details!',
    'Đã xóa ghi chú.': 'Note deleted.', 'Đã cập nhật ghi chú!': 'Note updated!', 'Yay! Đã thêm ghi chú mới.': 'Note added!',
    'Lịch trình': 'Schedule', 'Chi tiêu tháng này': 'Expenses this month', 'Thu nhập tháng này': 'Income this month',
    'Tháng này chưa có giao dịch nào.': 'No transactions this month.', 'Chưa có ngân sách nào.': 'No budgets yet.',
    'Chưa có danh mục nào.': 'No categories yet.', 'Không có sự kiện nào.': 'No events.', 'Chưa có công việc nào.': 'No tasks yet.',
    'Bạn có thể nhập tiếng Việt hoặc tiếng Anh trong UniBot.': 'You can message UniBot in Vietnamese or English.',
    'UniSpace — Trang chủ | Your Student Life, Organized': 'UniSpace — Dashboard | Your Student Life, Organized',
    'UniSpace — Liên hệ | Contact': 'UniSpace — Personal Contact',
    'UniSpace — Smart Expense | Quản lý thu chi': 'UniSpace — Smart Expense | Money management',
    'UniSpace — Smart Schedule | Quản lý lịch trình': 'UniSpace — Smart Schedule | Calendar',
    '💳 Smart Expense': '💳 Smart Expense', '📅 Smart Schedule': '📅 Smart Schedule',
    'Quản lý thu chi thông minh — tiêu tiền có kế hoạch, sống chill không lo.': 'Smart money management — plan your spending and enjoy life worry-free.',
    'Lịch học, deadline, công việc — tất cả trong một nơi. Kéo thả để đổi giờ, bấm vào ô trống để tạo sự kiện.': 'Classes, deadlines, and tasks — all in one place. Drag to reschedule or click an empty slot to create an event.',
    'Mở rộng': 'Expand', 'Số dư hiện tại': 'Current balance', 'Tổng số dư hiện tại': 'Current balance',
    'Số giao dịch': 'Transactions', 'Tổng giao dịch': 'Total transactions', 'Số dư': 'Balance',
    'Tạo nhóm mới': 'Create group', 'Thêm khoản chi': 'Add expense', 'Chia đều': 'Split equally',
    'Người trả': 'Paid by', 'Người tham gia': 'Participants', 'Số tiền mỗi người': 'Amount per person',
    'Chưa thanh toán': 'Unpaid', 'Đã thanh toán': 'Paid', 'Đối soát': 'Settlement',
    'Thêm sự kiện': 'Add event', 'Lưu thay đổi': 'Save changes', 'Tạo task': 'Create task',
    'Cả ngày': 'All day', 'Ngày mai': 'Tomorrow', 'Tuần này': 'This week', 'Tháng này': 'This month',
    'Không có dữ liệu': 'No data available', 'Không tìm thấy kết quả': 'No results found', 'Không có kết quả phù hợp': 'No matching results',
    'Số tiền còn lại': 'Remaining amount', 'Đã chi': 'Spent', 'Còn ngân sách': 'Budget left',
    'Môn học': 'Subject', 'Sự kiện': 'Event', 'Công việc': 'Task', 'Ghi chú': 'Note',
    'Bạn đã hoàn thành nhiệm vụ. 🎉': 'Task completed. 🎉', 'Đã hoàn thành nhiệm vụ! 🎉': 'Task completed! 🎉',
    'Thêm lịch trình mới': 'Add an event', 'Quản lý danh mục': 'Manage categories',
    'Không có giao dịch nào': 'No transactions found', 'Chưa có giao dịch nào': 'No transactions yet',
    'Danh sách giao dịch': 'Transaction list', 'Lịch của tôi': 'My schedule', 'Lịch học hôm nay': "Today's classes",
    'Tuần trước': 'Last week', 'Tuần sau': 'Next week', 'Tháng trước': 'Last month', 'Tháng sau': 'Next month',
    'Học tập': 'Study', 'Ăn uống': 'Food & drink', 'Di chuyển': 'Transport', 'Giải trí': 'Entertainment',
    'Sức khỏe': 'Health', 'Mua sắm': 'Shopping', 'Hóa đơn': 'Bills', 'Thu nhập khác': 'Other income',
    'Không có danh mục': 'No category', 'Cập nhật': 'Update', 'Tạo mới': 'Create', 'Chọn file': 'Choose file',
    'Chọn tháng': 'Select month', 'Chọn danh mục': 'Select category', 'Chọn loại': 'Select type', 'Chọn ngày': 'Select date',
    'Nhập tên': 'Enter a name', 'Nhập số tiền': 'Enter an amount', 'Nhập ghi chú': 'Enter a note',
    'Kéo thả sự kiện để đổi thời gian.': 'Drag and drop events to reschedule.',
    'Giữ Ctrl và kéo ngày này sang ngày khác để sao chép lịch cả ngày': 'Hold Ctrl and drag this date to another day to copy its schedule.',
    'Giữ Ctrl rồi kéo tiêu đề ngày sang ngày khác để sao chép toàn bộ lịch trong ngày (kèm giờ, màu, nhắc nhở, địa điểm, mô tả và công việc).': 'Hold Ctrl and drag a day heading to another date to copy the full day schedule, including times, colors, reminders, locations, descriptions, and tasks.',
    'Không có lịch hôm nay': 'No events today', 'Lịch trình hôm nay': "Today's schedule", 'Sự kiện sắp tới': 'Upcoming events',
    'Đang tải...': 'Loading...', 'Đã lưu thành công!': 'Saved successfully!', 'Đã xóa thành công!': 'Deleted successfully!',
    'Lưu thành công': 'Saved successfully', 'Thao tác thành công': 'Action completed successfully',
    'Quản lý ngân sách': 'Manage budgets', 'Ngân sách tháng': 'Monthly budget', 'Chi tiêu theo tháng': 'Monthly expenses',
    'Tổng thu nhập tháng này': 'Income this month', 'Tổng chi tiêu tháng này': 'Expenses this month',
    'Xem tất cả': 'View all', 'Xem chi tiết': 'View details', 'Thêm mới': 'Add new', 'Quay lại': 'Back'
  };

  const homeTranslations = [
    ['Trang chủ', 'Home'], ['Quản lý chi tiêu', 'Smart Expense'], ['Lịch trình thông minh', 'Smart Schedule'],
    ['Bộ sưu tập giao diện', 'Theme Gallery'], ['Đặt lại dữ liệu demo', 'Reset Demo Data'],
    ['🎨 Bộ sưu tập giao diện', '🎨 Theme Gallery'], ['↺ Đặt lại dữ liệu demo', '↺ Reset Demo Data'],
    ['Thêm giao dịch', 'Add Transaction'], ['Thêm lịch', 'Add Schedule'], ['Thêm công việc', 'Add Task'],
    ['Thêm ghi chú', 'Add Note'], ['Chi tiêu nhóm', 'Group Expense'], ['Mở máy tính', 'Open Calculator'],
    ['+ Thêm ghi chú', '+ Add Note'],
    ['🏠 Trang chủ', '🏠 Home'], ['💳 Quản lý chi tiêu', '💳 Smart Expense'],
    ['📅 Lịch trình thông minh', '📅 Smart Schedule'], ['📞 Liên hệ', '📞 Contact'],
    ['🎨 Bộ sưu tập giao diện', '🎨 Theme Gallery'], ['↺ Đặt lại dữ liệu demo', '↺ Reset Demo Data'],
    ['Tổng quan tài chính', 'Financial Overview'], ['Tổng quan học tập', 'Study Overview'],
    ['Sự kiện sắp tới', 'Upcoming Events'], ['Năng suất', 'Productivity'],
    ['Quản lý ghi chú', 'Note Manager'], ['Máy tính thông minh', 'Smart Calculator'],
    ['Chia tiền nhanh', 'Quick split'], ['buổi học hôm nay', 'classes today'],
    ['việc cần làm', 'tasks to do'], ['Số dư:', 'Balance:'],
    ['Xem tất cả →', 'View all →'], ['Mở Schedule →', 'Open Schedule →'],
    ['Đăng nhập demo', 'Demo sign-in'], ['Đổi tên / đăng nhập', 'Change name / sign in'],
    ['CHÀO MỪNG ĐẾN UNISPACE', 'WELCOME TO UNISPACE'], ['Đăng nhập', 'Sign in'],
    ['Đây là phiên demo. Mật khẩu chỉ dùng để xác nhận biểu mẫu, không được gửi đi hoặc lưu lại.', 'This is a demo session. Your password is only used to validate the form and is never sent or stored.'],
    ['Tên của bạn', 'Your name'], ['Mật khẩu', 'Password'], ['Nhập tên hiển thị', 'Enter a display name'],
    ['Nhập mật khẩu', 'Enter a password'], ['Tiếp tục', 'Continue'],
    ['Chưa có địa điểm', 'No location specified'],
    ['Tận hưởng ngày nghỉ hoặc ôn bài nhẹ nhàng nhé!', 'Enjoy your day off or do a little review!'],
    ['Cố lên, từng bước nhỏ mỗi ngày!', 'Keep going—small steps every day!'],
    ['Yay! Bạn đã hoàn thành tất cả nhiệm vụ. Xuất sắc!', 'You completed every task. Excellent work!'],
    ['Đừng quên nghỉ ngơi để nạp lại năng lượng.', 'Remember to rest and recharge.'],
    ['Bấm "Thêm ghi chú" để ghi lại ý tưởng của bạn.', 'Click "Add Note" to save an idea.'],
    ['Xóa ghi chú này?', 'Delete this note?'], ['Chỉnh sửa ghi chú', 'Edit note'],
    ['Chưa đặt ngân sách', 'No budget set'],
    ['Hôm nay không có lịch học. Nghỉ ngơi hoặc ôn bài nhẹ nhàng nhé!', 'No classes today. Take a break or do a little review!'],
    ['Không còn việc nào. Tuyệt vời! 🎉', 'Nothing left to do. Great job! 🎉'],
    ['Một chút kỷ luật, một chút chill!', 'A little discipline, a little downtime!'],
    ['Deadline đang đến gần, cố lên nhé!', 'Deadlines are coming up. Keep going!'],
    ['Vui lòng nhập tiêu đề ghi chú!', 'Please enter a note title!'],
    ['Yay! Đã thêm khoản thu mới.', 'Income added!'],
    ['Đã thêm giao dịch chi tiêu.', 'Expense added.'],
    ['Vui lòng điền đủ tên, số tiền và ngày!', 'Please enter a name, amount, and date.'],
    ['Vui lòng nhập tên công việc và deadline!', 'Please enter a task name and deadline.'],
    ['Yay! Bạn đã thêm một nhiệm vụ mới.', 'Task added!'],
    ['Máy tính đã sẵn sàng! Bấm k để nhân 1.000.', 'Calculator ready! Press k to multiply by 1,000.'],
    ['VD: Ăn trưa, Mua sách...', 'e.g. Lunch, books...'],
    ['VD: Môn ABC, Họp nhóm...', 'e.g. Subject ABC, group meeting...'],
    ['VD: Phòng B2-305', 'e.g. Room B2-305'],
    ['VD: Ôn thi Môn ABC', 'e.g. Study for Subject ABC'],
    ['VD: Web Design', 'e.g. Web Design'],
    ['Lỗi', 'Error'],
    ['Vui lòng nhập tên và mật khẩu để tiếp tục.', 'Enter your name and password to continue.'],
    ['Không thể lưu tên trong trình duyệt. Vui lòng kiểm tra cài đặt lưu trữ.', 'Could not save your name in this browser. Please check your browser storage settings.'],
    ['Vui lòng nhập câu nói trước khi gửi.', 'Please enter a quote before submitting.'],
    ['Không thể lưu câu nói trong trình duyệt. Hãy kiểm tra bộ nhớ trình duyệt rồi thử lại.', 'Could not save your quote in this browser. Check the browser storage settings and try again.'],
    ['Không thể tải câu nói đã lưu trong trình duyệt.', 'Saved quotes could not be loaded from this browser.'],
    ['Đã thêm câu nói của bạn!', 'Your quote was added!'],
    ['Thứ 2', 'Mon'], ['Thứ 3', 'Tue'], ['Thứ 4', 'Wed'], ['Thứ 5', 'Thu'],
    ['Thứ 6', 'Fri'], ['Thứ 7', 'Sat'], ['Chủ nhật', 'Sun'],
    ['Thg 1', 'Jan'], ['Thg 2', 'Feb'], ['Thg 3', 'Mar'], ['Thg 4', 'Apr'],
    ['Thg 5', 'May'], ['Thg 6', 'Jun'], ['Thg 7', 'Jul'], ['Thg 8', 'Aug'],
    ['Thg 9', 'Sep'], ['Thg 10', 'Oct'], ['Thg 11', 'Nov'], ['Thg 12', 'Dec'],
    ['để nhân nhanh 1.000 — ví dụ', 'to quickly multiply by 1,000 — for example'],
    ['Máy tính', 'Calculator'],
    ['✍️ Chia sẻ câu nói', '✍️ Share a quote'], ['Chia sẻ câu nói', 'Share a quote'],
    ['Câu nói của bạn', 'Your quote'], ['Viết câu nói truyền cảm hứng...', 'Write an inspiring quote...'],
    ['Câu nói sẽ được lưu trên trình duyệt này và hiển thị trong lời chào.', 'Your quote will be saved in this browser and shown in the welcome message.'],
    ['Gửi câu nói', 'Submit quote'], ['Số dư:', 'Balance:'],
    ['Mở lịch học', 'Open your schedule'], ['Mở danh sách công việc', 'Open your task list'],
    ['Mở quản lý chi tiêu', 'Open expense management'], ['Đóng', 'Close'],
    ['Hủy', 'Cancel']
  ];
  homeTranslations.forEach(([vietnamese, english]) => {
    viToEn[vietnamese] = english;
  });

  const enToVi = Object.fromEntries(Object.entries(viToEn).map(([vi, en]) => [en, vi]));
  homeTranslations.forEach(([vietnamese, english]) => {
    enToVi[english] = vietnamese;
  });
  Object.assign(enToVi, {
    Home: 'Trang chủ', 'Smart Expense': 'Quản lý chi tiêu', 'Smart Schedule': 'Lịch trình thông minh',
    'Financial Overview': 'Tổng quan tài chính', 'Study Overview': 'Tổng quan học tập',
    'Upcoming Events': 'Sự kiện sắp tới', Productivity: 'Năng suất',
    'Note Manager': 'Quản lý ghi chú', 'Smart Calculator': 'Máy tính thông minh',
    'Add Transaction': 'Thêm giao dịch', 'Add Schedule': 'Thêm lịch',
    'Add Task': 'Thêm công việc', 'Add Note': 'Thêm ghi chú',
    'Group Expense': 'Chi tiêu nhóm', 'Open Calculator': 'Mở máy tính',
    'Theme Gallery': 'Bộ sưu tập giao diện', 'Reset Demo Data': 'Đặt lại dữ liệu demo',
    'Details →': 'Chi tiết →', 'Open Schedule →': 'Mở Schedule →',
    'Today': 'Hôm nay', 'Quick split': 'Chia tiền nhanh',
    'Change name / sign in': 'Đổi tên / đăng nhập', 'Demo sign-in': 'Đăng nhập demo',
    'Sign in': 'Đăng nhập', 'Your name': 'Tên của bạn', Password: 'Mật khẩu',
    'Enter a display name': 'Nhập tên hiển thị', 'Enter a password': 'Nhập mật khẩu',
    Continue: 'Tiếp tục', 'View all →': 'Xem tất cả →'
  });
  let lang = localStorage.getItem(KEY) || 'vi';
  let applying = false;

  function translateValue(value, target) {
    const trimmed = value.trim();
    if (!trimmed) return value;
    const dict = target === 'en' ? viToEn : enToVi;
    let translated = dict[trimmed];
    if (!translated && target === 'en') {
      const dynamicTranslations = [
        [/^(\d+) sự kiện$/, '$1 events'],
        [/^Đã dùng (.+)$/, 'Used $1'],
        [/^Đã hoàn thành (\d+)\/(\d+) công việc$/, '$1 of $2 tasks completed'],
        [/^Còn (\d+) ngày$/, '$1 days left']
      ];
      const rule = dynamicTranslations.find(([pattern]) => pattern.test(trimmed));
      if (trimmed === '1 sự kiện') translated = '1 event';
      else if (rule) translated = trimmed.replace(rule[0], rule[1]);
      else if (trimmed.startsWith('Hôm nay • ')) translated = trimmed.replace('Hôm nay • ', 'Today • ');
      else if (trimmed.startsWith('Ngày mai • ')) translated = trimmed.replace('Ngày mai • ', 'Tomorrow • ');
      else if (/^Thứ [2-7] • /.test(trimmed)) translated = trimmed.replace(/^Thứ ([2-7]) • /, (_, day) => ({ 2: 'Mon', 3: 'Tue', 4: 'Wed', 5: 'Thu', 6: 'Fri', 7: 'Sat' })[day] + ' • ');
      else if (trimmed.startsWith('Chủ nhật • ')) translated = trimmed.replace('Chủ nhật • ', 'Sun • ');
      else if (trimmed.includes('Cả ngày')) translated = trimmed.replace('Cả ngày', 'All day');
    } else if (!translated && target === 'vi') {
      const dynamicTranslations = [
        [/^(\d+) events$/, '$1 sự kiện'],
        [/^Used (.+)$/, 'Đã dùng $1'],
        [/^(\d+) of (\d+) tasks completed$/, 'Đã hoàn thành $1/$2 công việc'],
        [/^(\d+) days left$/, 'Còn $1 ngày']
      ];
      const rule = dynamicTranslations.find(([pattern]) => pattern.test(trimmed));
      if (trimmed === '1 event') translated = '1 sự kiện';
      else if (rule) translated = trimmed.replace(rule[0], rule[1]);
      else if (trimmed.startsWith('Today • ')) translated = trimmed.replace('Today • ', 'Hôm nay • ');
      else if (trimmed.startsWith('Tomorrow • ')) translated = trimmed.replace('Tomorrow • ', 'Ngày mai • ');
      else if (/^(Mon|Tue|Wed|Thu|Fri|Sat) • /.test(trimmed)) translated = trimmed.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat) • /, (_, day) => ({ Mon: 'Thứ 2', Tue: 'Thứ 3', Wed: 'Thứ 4', Thu: 'Thứ 5', Fri: 'Thứ 6', Sat: 'Thứ 7' })[day] + ' • ');
      else if (trimmed.startsWith('Sun • ')) translated = trimmed.replace('Sun • ', 'Chủ nhật • ');
      else if (trimmed.includes('All day')) translated = trimmed.replace('All day', 'Cả ngày');
    }
    if (!translated) return value;
    return value.replace(trimmed, translated);
  }

  function translateNode(node) {
    if (!node || applying) return;
    applying = true;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
      acceptNode: function (textNode) {
        if (!textNode.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = textNode.parentElement;
        if (parent && /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/i.test(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (parent && parent.closest('[data-i18n-ignore]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(n => { n.nodeValue = translateValue(n.nodeValue, lang); });

    const elements = node.nodeType === 1 ? [node, ...node.querySelectorAll('*')] : [];
    elements.forEach(el => {
      ['placeholder', 'title', 'aria-label'].forEach(attr => {
        if (el.hasAttribute(attr)) el.setAttribute(attr, translateValue(el.getAttribute(attr), lang));
      });
    });
    applying = false;
  }

  function setLanguage(next, persist) {
    lang = next === 'en' ? 'en' : 'vi';
    document.documentElement.lang = lang;
    if (persist !== false) localStorage.setItem(KEY, lang);
    document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
      btn.textContent = lang === 'vi' ? 'EN' : 'VI';
      btn.title = lang === 'vi' ? 'Switch to English' : 'Chuyển sang tiếng Việt';
      btn.setAttribute('aria-label', btn.title);
    });
    translateNode(document.documentElement);
    document.dispatchEvent(new CustomEvent('unispace:languagechange', { detail: { language: lang } }));
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-lang-toggle]').forEach(btn => btn.addEventListener('click', () => setLanguage(lang === 'vi' ? 'en' : 'vi')));

    // Dịch nội dung được render động (Dashboard, Expense, Schedule, UniBot...)
    const observer = new MutationObserver(records => {
      if (applying || lang !== 'en') return;
      records.forEach(record => {
        record.addedNodes.forEach(node => {
          if (node.nodeType === Node.TEXT_NODE) node.nodeValue = translateValue(node.nodeValue, lang);
          else if (node.nodeType === Node.ELEMENT_NODE) translateNode(node);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setLanguage(lang, false);

    // Sao chép số liên hệ dùng chung ở footer
    document.addEventListener('click', function (event) {
      const btn = event.target.closest('[data-copy-phone]');
      if (!btn) return;
      const phone = '0378119474';
      const done = () => window.toast ? toast(lang === 'en' ? 'Phone number copied.' : 'Đã sao chép số điện thoại.') : null;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(phone).then(done).catch(() => copyFallback(phone, done));
      else copyFallback(phone, done);
    });
  });

  function copyFallback(text, done) {
    const input = document.createElement('textarea'); input.value = text;
    input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input); input.select();
    try { document.execCommand('copy'); done(); } catch (e) { if (window.toast) toast(text); }
    input.remove();
  }
})();
