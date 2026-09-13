export function SkeletonBlock({ className = '' }) {
  return <span className={`skeleton-block ${className}`} aria-hidden="true" />;
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="skeleton-table" aria-hidden="true" role="presentation">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="skeleton-table__row">
          {Array.from({ length: cols }).map((__, colIndex) => (
            <SkeletonBlock key={colIndex} className="skeleton-block--cell" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 4 }) {
  return (
    <div className="kpi-grid" aria-hidden="true" role="presentation">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card kpi">
          <div className="kpi__body">
            <SkeletonBlock className="skeleton-block--label" />
            <SkeletonBlock className="skeleton-block--value" />
            <SkeletonBlock className="skeleton-block--sub" />
          </div>
        </div>
      ))}
    </div>
  );
}
