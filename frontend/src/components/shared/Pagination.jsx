export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4 text-sm">
      <button disabled={page <= 1} onClick={() => onPageChange(page - 1)}
        className="px-3 py-1.5 border rounded-lg bg-white disabled:opacity-40 hover:bg-slate-50">
        ← Prev
      </button>
      <span className="text-slate-500">Page {page} of {totalPages}</span>
      <button disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}
        className="px-3 py-1.5 border rounded-lg bg-white disabled:opacity-40 hover:bg-slate-50">
        Next →
      </button>
    </div>
  );
}
