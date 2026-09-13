import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, hasMore, onPageChange, disabled = false }) {
  return (
    <div className="pagination">
      <button
        type="button"
        className="pagination__button"
        onClick={() => onPageChange(page - 1)}
        disabled={disabled || page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
        Prev
      </button>
      <span className="pagination__status">Page {page}</span>
      <button
        type="button"
        className="pagination__button"
        onClick={() => onPageChange(page + 1)}
        disabled={disabled || !hasMore}
        aria-label="Next page"
      >
        Next
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
