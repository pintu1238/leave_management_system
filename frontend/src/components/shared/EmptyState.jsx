export default function EmptyState({ message = 'No records found.' }) {
  return (
    <div className="text-center py-16 text-slate-400 border-2 border-dashed rounded-xl">
      <div className="text-4xl mb-2">📭</div>
      <p>{message}</p>
    </div>
  );
}
