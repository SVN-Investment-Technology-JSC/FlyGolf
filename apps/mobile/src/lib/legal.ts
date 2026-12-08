// Văn bản điều khoản và chính sách riêng tư TẠM cho T07. PO giao văn bản thật ngày 18/12 (PO-7);
// khi đó thay nội dung và tăng TERMS_VERSION. API ghi phiên bản đã đồng ý vào bảng consents (FR-03).
export const TERMS_VERSION = '1';

export type LegalDocKey = 'terms' | 'privacy';

export const LEGAL_DOCS: Record<LegalDocKey, { title: string; sections: { heading: string; body: string }[] }> = {
  terms: {
    title: 'Điều khoản sử dụng',
    sections: [
      {
        heading: 'Bản tạm',
        body: `Đây là bản tạm (phiên bản ${TERMS_VERSION}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng; khi đó app sẽ hỏi lại bạn.`,
      },
      {
        heading: 'FlyGolf làm gì',
        body: 'FlyGolf giúp golfer tìm sân, tạo hoặc xin vào Flight, và gửi yêu cầu giờ chơi tới sân. Sân tự xác nhận yêu cầu; FlyGolf không giữ chỗ thay sân.',
      },
      {
        heading: 'Không có thanh toán trong app',
        body: 'FlyGolf không thu tiền, không nhận đặt cọc và không hoàn tiền. Giá hiển thị là giá tham khảo, kèm thời điểm cập nhật; giá cuối cùng do sân báo.',
      },
      {
        heading: 'Ứng xử',
        body: 'Bạn chịu trách nhiệm về thông tin mình đăng. Hành vi quấy rối, spam hoặc gian lận có thể bị báo cáo, chặn và khoá tài khoản.',
      },
    ],
  },
  privacy: {
    title: 'Chính sách riêng tư',
    sections: [
      {
        heading: 'Bản tạm',
        body: `Đây là bản tạm (phiên bản ${TERMS_VERSION}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng.`,
      },
      {
        heading: 'Thông tin chúng tôi lưu',
        body: 'Số điện thoại để đăng nhập; tên, ảnh, khu vực và handicap tự khai trong hồ sơ; các Flight và yêu cầu sân bạn tạo. FlyGolf không thu giấy tờ tùy thân.',
      },
      {
        heading: 'Số điện thoại của bạn',
        body: 'Số điện thoại được ẩn. Chỉ thành viên đã được duyệt trong cùng Flight thấy số của bạn, và chỉ khi bạn bật chia sẻ trong mục Hồ sơ.',
      },
      {
        heading: 'Xoá tài khoản',
        body: 'Bạn có thể yêu cầu xoá tài khoản trong mục Hồ sơ. FlyGolf xử lý trong 7 ngày.',
      },
    ],
  },
};

export function isLegalDocKey(v: unknown): v is LegalDocKey {
  return v === 'terms' || v === 'privacy';
}
