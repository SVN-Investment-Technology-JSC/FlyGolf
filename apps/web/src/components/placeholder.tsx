/** Trang giữ chỗ: tên màn, đầu việc sẽ làm và các nội dung chính. Bỏ khi làm màn thật. */
export function Placeholder({ title, task, items }: { title: string; task: string; items: string[] }) {
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="space-y-2 rounded-card border border-line bg-card p-6">
        <p className="text-sm font-semibold text-primary">{task}</p>
        <ul className="list-disc space-y-1 pl-5">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
