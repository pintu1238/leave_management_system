export default function Alert({ type = 'error', message }) {
  if (!message) return null;
  const cls = type === 'success'
    ? 'bg-green-50 border border-green-200 text-green-700'
    : 'bg-red-50 border border-red-200 text-red-700';
  return <div className={`rounded-lg px-4 py-3 text-sm ${cls}`}>{message}</div>;
}
