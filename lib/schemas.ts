export type Lang = 'vi' | 'en';

export type SchemaDef = {
  key: string;
  title: { vi: string; en: string };
  brandCol: number;
  headers: string[];
};

export const OEM_KEYS = ['OEM_A','OEM_B','OEM_C','OEM_D','OEM_E','OEM_F','OEM_G','OEM_H','OEM_BOM','OEM_TD','OEM_TT'];
export const PT_KEYS  = ['PT_A','PT_B','PT_C','PT_D','PT_E','PT_F','PT_TD','PT_TT'];
export const KH_KEYS  = ['KH_01','KH_02','KH_03'];

export const SCHEMAS: Record<string, SchemaDef> = {
  OEM_A: {
    key: 'OEM_A',
    title: { vi: 'A. Thông tin dự án', en: 'A. Project Information' },
    brandCol: 1,
    headers: [
      'Mã dự án', 'Thương hiệu', 'Khách hàng', 'Tên dự án', 'Loại dự án', 'Người phụ trách',
      'Phòng ban', 'Ngày bắt đầu', 'Ngày dự kiến hoàn thành', 'Trạng thái dự án',
      'Mức độ ưu tiên', 'Liên hệ khách hàng', 'Email / SĐT', 'Địa điểm / Khu vực',
      'Link tài liệu', 'Ghi chú'
    ],
  },
  OEM_B: {
    key: 'OEM_B',
    title: { vi: 'B. Thông tin mã hàng', en: 'B. Part / Item Info' },
    brandCol: 2,
    headers: [
      'Mã hàng', 'Mã dự án', 'Thương hiệu', 'Tên sản phẩm', 'Mã bản vẽ', 'Phiên bản',
      'Vật liệu', 'Xử lý bề mặt', 'ĐVT', 'Số lượng dự kiến', 'Đơn giá gốc',
      'Tiền tệ', 'Tỷ giá', 'Quy đổi VND', 'Quy đổi USD', 'Trạng thái mã hàng',
      'MOQ', 'Lead Time (Ngày)', 'Ghi chú'
    ],
  },
  OEM_C: {
    key: 'OEM_C',
    title: { vi: 'C. Yêu cầu và báo giá (RFQ)', en: 'C. RFQ & Quotation' },
    brandCol: 2,
    headers: [
      'Mã RFQ', 'Mã dự án', 'Thương hiệu', 'Mã hàng', 'Ngày nhận RFQ', 'Hạn báo giá',
      'Ngày gửi báo giá', 'Số lượng báo giá', 'Đơn giá báo', 'Tổng giá trị BG gốc',
      'Tiền tệ báo giá', 'Tỷ giá', 'Quy đổi VND', 'Quy đổi USD',
      'Trạng thái thương lượng', 'Phản hồi khách hàng', 'Ghi chú'
    ],
  },
  OEM_D: {
    key: 'OEM_D',
    title: { vi: 'D. Kỹ thuật và làm mẫu', en: 'D. Engineering & Sampling' },
    brandCol: 2,
    headers: [
      'Mã mẫu', 'Mã dự án', 'Thương hiệu', 'Mã hàng', 'Số lượng mẫu', 'Ngày bắt đầu làm mẫu',
      'Ngày giao mẫu', 'Chi phí làm mẫu gốc', 'Tiền tệ', 'Tỷ giá', 'Quy đổi VND',
      'Quy đổi USD', 'Kết quả kiểm tra', 'Phê duyệt khách hàng', 'Trạng thái khuôn/Jig',
      'Kỹ sư phụ trách', 'Vấn đề kỹ thuật', 'Ghi chú'
    ],
  },
  OEM_E: {
    key: 'OEM_E',
    title: { vi: 'E. Đơn đặt hàng (PO)', en: 'E. Purchase Orders (PO)' },
    brandCol: 2,
    headers: [
      'Số PO', 'Mã dự án', 'Thương hiệu', 'Mã hàng', 'Ngày nhận PO', 'Ngày giao yêu cầu',
      'Số lượng đặt', 'Đơn giá', 'Giá trị PO gốc', 'Tiền tệ', 'Tỷ giá',
      'Quy đổi VND', 'Quy đổi USD', 'Điều khoản thanh toán', 'Trạng thái PO',
      'Số hợp đồng', 'Người duyệt', 'Ghi chú'
    ],
  },
  OEM_F: {
    key: 'OEM_F',
    title: { vi: 'F. Sản xuất và chất lượng', en: 'F. Production & QC' },
    brandCol: 2,
    headers: [
      'Mã lệnh SX', 'Số PO', 'Thương hiệu', 'Mã hàng', 'Số lượng SX', 'Số lượng đạt',
      'Trạng thái SX', 'Trạng thái QC', 'Trạng thái đóng gói', 'Sẵn sàng giao hàng',
      'Ngày hoàn thành dự kiến', 'Phụ trách QC', 'Ghi chú'
    ],
  },
  OEM_G: {
    key: 'OEM_G',
    title: { vi: 'G. Giao hàng', en: 'G. Delivery' },
    brandCol: 2,
    headers: [
      'Mã giao hàng', 'Số PO', 'Thương hiệu', 'Ngày giao hàng', 'Số lượng giao',
      'Phương thức vận chuyển', 'Đơn vị vận chuyển', 'Số vận đơn', 'Số phiếu xuất kho',
      'Trạng thái giao hàng', 'Ghi chú'
    ],
  },
  OEM_H: {
    key: 'OEM_H',
    title: { vi: 'H. Vấn đề và xử lý', en: 'H. Issues & Resolution' },
    brandCol: 2,
    headers: [
      'Mã vấn đề', 'Mã dự án', 'Thương hiệu', 'Phân loại vấn đề', 'Mô tả vấn đề',
      'Ngày phát sinh', 'Hạn xử lý', 'Ngày đóng', 'Số ngày tồn đọng',
      'Người xử lý', 'Hành động khắc phục', 'Cần hỗ trợ BGD',
      'Mức độ ảnh hưởng', 'Nguyên nhân gốc', 'Trạng thái vấn đề'
    ],
  },
  OEM_BOM: {
    key: 'OEM_BOM',
    title: { vi: 'BOM Chi tiết mã hàng (22 cột)', en: 'Detailed BOM (22 cols)' },
    brandCol: -1,
    headers: [
      'STT', 'Mã dòng hàng', 'Nhóm hạng mục', 'Mã hàng', 'Tên hàng', 'Số bản vẽ',
      'Phiên bản', 'Vật liệu', 'Kích thước', 'Sản lượng năm dự kiến', 'Đơn giá mục tiêu',
      'Đơn giá báo', 'Loại tiền', 'Tỷ giá', 'Thành tiền báo giá (VND)',
      'Thành tiền báo giá (USD)', 'Số lượng PO', 'Giá trị PO (VND)', 'Giá trị PO (USD)',
      'Trạng thái', 'Link bản vẽ', 'Ghi chú kỹ thuật'
    ],
  },
  OEM_TD: {
    key: 'OEM_TD',
    title: { vi: '02. Lịch sử trao đổi OEM', en: '02. OEM Communication Log' },
    brandCol: 2,
    headers: [
      'Mã trao đổi', 'Mã dự án', 'Thương hiệu', 'Khách hàng', 'Ngày trao đổi',
      'Kênh liên lạc', 'Loại trao đổi', 'Người liên hệ KH', 'Người phụ trách nội bộ',
      'Nội dung tóm tắt', 'Hành động tiếp theo', 'Hạn hoàn thành', 'Trạng thái',
      'Link tài liệu', 'Ghi chú'
    ],
  },
  OEM_TT: {
    key: 'OEM_TT',
    title: { vi: '03. Thanh toán & Công nợ OEM', en: '03. OEM Payments & AR' },
    brandCol: 3,
    headers: [
      'Mã thanh toán', 'Mã dự án', 'Số PO', 'Thương hiệu', 'Khách hàng', 'Số hóa đơn',
      'Ngày xuất hóa đơn', 'Hạn thanh toán', 'Đợt thanh toán', 'Giá trị HĐ gốc',
      'Tiền tệ gốc', 'Tỷ giá', 'Quy đổi VND', 'Quy đổi USD', 'Đã thanh toán (VND)',
      'Còn phải thu (VND)', 'Trạng thái thanh toán', 'Ghi chú'
    ],
  },
  PT_A: {
    key: 'PT_A',
    title: { vi: 'A. Thông tin khách hàng', en: 'A. Customers' },
    brandCol: 3,
    headers: [
      'Mã KH', 'Tên khách hàng', 'Loại khách hàng', 'Thương hiệu phụ trách',
      'Tỉnh / Quốc gia / Khu vực', 'Địa chỉ chi tiết', 'Người liên hệ', 'Chức vụ',
      'Số điện thoại', 'Email', 'Mã số thuế', 'NV kinh doanh',
      'Nguồn KH', 'Trạng thái KH', 'Ghi chú'
    ],
  },
  PT_B: {
    key: 'PT_B',
    title: { vi: 'B. Danh mục sản phẩm & SKU', en: 'B. Product Catalog & SKU' },
    brandCol: 5,
    headers: [
      'Mã SKU', 'Tên sản phẩm (VI)', 'Tên sản phẩm (EN)', 'Nhóm phụ tùng',
      'Dòng xe tương thích', 'Thương hiệu', 'Đơn vị tính', 'Quy cách đóng gói',
      'Nhà cung cấp', 'Giá vốn (VND)', 'Giá niêm yết (VND)', 'Tỷ giá (VND/USD)',
      'Giá vốn (USD)', 'Giá niêm yết (USD)', 'Tồn kho tối thiểu', 'Trạng thái SP', 'Ghi chú'
    ],
  },
  PT_C: {
    key: 'PT_C',
    title: { vi: 'C. Chính sách giá & bán hàng', en: 'C. Pricing & Sales Policy' },
    brandCol: 3,
    headers: [
      'Mã chính sách', 'Tên chính sách', 'Loại KH áp dụng', 'Thương hiệu áp dụng',
      'Chiết khấu tối đa (%)', 'Sản lượng tối thiểu (MOQ)', 'Hạn mức công nợ (VND)',
      'Thời hạn thanh toán (Ngày)', 'Trạng thái', 'Ghi chú'
    ],
  },
  PT_D: {
    key: 'PT_D',
    title: { vi: 'D. Phát triển thị trường', en: 'D. Market Development' },
    brandCol: 3,
    headers: [
      'Mã hoạt động', 'Ngày thực hiện', 'Tỉnh / Quốc gia / Khu vực', 'Thương hiệu phụ trách',
      'NV phụ trách', 'Loại hoạt động', 'Tên đối tác/Cửa hàng', 'Chi phí dự kiến (VND)',
      'Doanh số kỳ vọng (VND)', 'Tỷ giá (VND/USD)', 'Chi phí dự kiến (USD)',
      'Doanh số kỳ vọng (USD)', 'Kết quả', 'Trạng thái', 'Ghi chú'
    ],
  },
  PT_E: {
    key: 'PT_E',
    title: { vi: 'E. Đơn hàng bán', en: 'E. Sales Orders' },
    brandCol: 11,
    headers: [
      'Mã đơn hàng', 'Mã KH', 'Tên khách hàng', 'Tỉnh / Quốc gia / Khu vực', 'Ngày đặt hàng',
      'Mã SKU', 'Tên sản phẩm', 'Số lượng', 'Đơn giá (VND)', 'Chiết khấu (%)',
      'Thành tiền sau CK (VND)', 'Thương hiệu bán', 'Tỷ giá (VND/USD)', 'Đơn giá (USD)',
      'Thành tiền sau CK (USD)', 'Trạng thái đơn hàng', 'Ghi chú'
    ],
  },
  PT_F: {
    key: 'PT_F',
    title: { vi: 'F. Giao hàng & đổi trả', en: 'F. Delivery & Returns' },
    brandCol: -1,
    headers: [
      'Mã phiếu giao', 'Mã đơn hàng', 'Tên khách hàng', 'Ngày giao hàng',
      'Tên sản phẩm', 'SL đặt hàng', 'SL đã giao', 'SL còn lại', 'SL đổi trả',
      'Lý do đổi trả', 'Đơn vị vận chuyển', 'Trạng thái giao hàng', 'Ghi chú'
    ],
  },
  PT_TD: {
    key: 'PT_TD',
    title: { vi: '02. Lịch sử trao đổi Phụ tùng', en: '02. Parts Communication Log' },
    brandCol: -1,
    headers: [
      'Mã trao đổi', 'Mã KH', 'Tên khách hàng', 'Ngày liên hệ', 'Kênh liên hệ',
      'Loại hoạt động', 'Người phụ trách', 'Người liên hệ phía KH', 'Chủ đề',
      'Nội dung trao đổi', 'Hành động tiếp theo', 'Ngày hẹn tiếp theo', 'Trạng thái', 'Ghi chú'
    ],
  },
  PT_TT: {
    key: 'PT_TT',
    title: { vi: '03. Thanh toán & Công nợ Phụ tùng', en: '03. Parts Payments & AR' },
    brandCol: 4,
    headers: [
      'Mã thanh toán', 'Mã đơn hàng', 'Mã KH', 'Tên khách hàng', 'Thương hiệu bán',
      'Số hóa đơn', 'Ngày xuất HĐ', 'Tổng giá trị HĐ (VND)', 'Tỷ giá (VND/USD)',
      'Tổng giá trị HĐ (USD)', 'Đã thanh toán (USD)', 'Hạn thanh toán', 'Ngày thanh toán',
      'Phương thức TT', 'Đã thanh toán (VND)', 'Trạng thái TT', 'Còn phải thu (VND)',
      'Số ngày quá hạn', 'Ghi chú'
    ],
  },
  KH_01: {
    key: 'KH_01',
    title: { vi: '01. Kế hoạch triển khai (25 cột)', en: '01. Execution Plan (25 cols)' },
    brandCol: 6,
    headers: [
      'Mã KH', 'Cấp kế hoạch', 'Quý', 'Tháng', 'Tuần', 'Ngày thực hiện', 'Thương hiệu',
      'Mảng', 'Giai đoạn', 'Khu vực / Châu lục / Tỉnh', 'KCN / Quốc gia / Địa bàn',
      'Khách hàng tiếp cận', 'Mục tiêu chính', 'Công việc sẽ triển khai',
      'Người phụ trách', 'Hạn hoàn thành', 'Chỉ tiêu KPI', 'Kết quả thực tế',
      '% Hoàn thành', 'Trạng thái', 'Ghi chú', 'Vấn đề / Vướng mắc',
      'Mức độ ưu tiên', 'Cần hỗ trợ', 'Hướng xử lý & Hạn gỡ'
    ],
  },
  KH_02: {
    key: 'KH_02',
    title: { vi: '02. Kế hoạch tài chính (T01–T12)', en: '02. Financial Plan (M01–M12)' },
    brandCol: -1,
    headers: [
      'Tháng', 'Mục tiêu KPI (VND)', 'Doanh thu OEM (VND)', 'Doanh thu Phụ tùng (VND)',
      'Tổng thực tế (VND)', 'Chênh lệch (VND)', 'Đạt KPI (%)', 'Tỷ giá',
      'Mục tiêu (USD)', 'Thực tế (USD)', 'Ghi chú'
    ],
  },
  KH_03: {
    key: 'KH_03',
    title: { vi: '03. Theo dõi ngân sách & chi phí (18 cột)', en: '03. Budget & Expenses (18 cols)' },
    brandCol: 3,
    headers: [
      'Mã CP', 'Ngày', 'Tháng', 'Thương hiệu', 'Phân khúc', 'Hạng mục', 'Diễn giải',
      'Ngân sách duyệt', 'Tạm ứng', 'Thực chi', 'Còn lại', 'Loại tiền', 'Tỷ giá',
      'Quy đổi VND', 'Quy đổi USD', 'Trạng thái', 'Link chứng từ', 'Ghi chú'
    ],
  },
};

export const UI_TEXT = {
  vi: {
    tabs: {
      overview: 'Tổng quan',
      operations: 'Hoạt động kinh doanh',
      plan: 'Kế hoạch & Tài chính',
      stats: 'Thống kê',
      admin: 'Quản trị',
    },
    logout: 'Đăng xuất',
    refresh: 'Làm mới',
    allBrands: 'Tất cả thương hiệu',
    addRow: '+ Thêm dòng',
    search: 'Tìm nhanh...',
    view: 'Xem',
    edit: 'Sửa',
    del: 'Xóa',
    save: 'Lưu dữ liệu',
    cancel: 'Hủy',
    empty: 'Chưa có dữ liệu.',
    oemGroup: 'Mảng Dự án OEM (11 ngăn)',
    ptGroup: 'Mảng Phụ tùng xe máy (8 ngăn)',
    kpiYear: 'KPI mục tiêu năm',
    totalRev: 'Tổng DT & PO',
    oemPo: 'Giá trị PO OEM',
    ptRev: 'Doanh thu Phụ tùng',
    brandTable: 'Phân tách theo Thương hiệu',
    logsTitle: 'Nhật ký thao tác hệ thống (SYS_LOGS)',
    addBrand: '+ Thêm thương hiệu',
    brandName: 'Tên thương hiệu',
    brandCode: 'Mã thương hiệu',
    kpiMonth: 'KPI tháng (VND)',
    status: 'Trạng thái',
    active: 'Hoạt động',
    paused: 'Tạm dừng',
    actions: 'Thao tác',
  },
  en: {
    tabs: {
      overview: 'Overview',
      operations: 'Operations',
      plan: 'Plan & Finance',
      stats: 'Analytics',
      admin: 'Admin',
    },
    logout: 'Sign out',
    refresh: 'Refresh',
    allBrands: 'All Brands',
    addRow: '+ Add Row',
    search: 'Quick search...',
    view: 'View',
    edit: 'Edit',
    del: 'Delete',
    save: 'Save Record',
    cancel: 'Cancel',
    empty: 'No records yet.',
    oemGroup: 'OEM Projects (11 modules)',
    ptGroup: 'Motorcycle Parts (8 modules)',
    kpiYear: 'Annual KPI Target',
    totalRev: 'Total Rev & PO',
    oemPo: 'OEM PO Value',
    ptRev: 'Parts Revenue',
    brandTable: 'Breakdown by Brand',
    logsTitle: 'System Audit Logs (SYS_LOGS)',
    addBrand: '+ Add Brand',
    brandName: 'Brand Name',
    brandCode: 'Brand Code',
    kpiMonth: 'Monthly KPI (VND)',
    status: 'Status',
    active: 'Active',
    paused: 'Paused',
    actions: 'Actions',
  },
} as const;