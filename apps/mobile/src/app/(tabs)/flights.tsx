import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function FlightsScreen() {
  return (
    <PlaceholderScreen
      title="Flight"
      task="T11 · chiều 14/12 – trưa 16/12"
      items={['Danh sách và lọc (ngày, sân, còn chỗ)', 'Chi tiết Flight', 'Tạo Flight', 'Xin vào, Host duyệt hoặc từ chối, rút']}
    />
  );
}
