interface PageSkeletonProps {
  variant?: "two-col" | "stack";
  rows?: number;
}

export function PageSkeleton({
  variant = "stack",
  rows = 8,
}: PageSkeletonProps) {
  return (
    <main className="container" aria-busy="true" aria-label="Se încarcă conținutul">
      <div className="page-head">
        <div style={{ display: "grid", gap: "8px", flex: "1 1 240px", minWidth: 0 }}>
          <span className="skeleton-bar" style={{ height: "28px", width: "min(340px, 82%)" }} />
          <span className="skeleton-bar" style={{ height: "16px", width: "min(460px, 95%)" }} />
        </div>
        <span className="skeleton-bar" style={{ height: "28px", width: "160px" }} />
      </div>

      {variant === "two-col" ? (
        <div className="main-grid">
          <div className="panel">
            <div className="panel-header">
              <span className="skeleton-bar" style={{ height: "22px", width: "180px" }} />
              <span className="skeleton-bar" style={{ height: "24px", width: "110px" }} />
            </div>
            <div style={{ padding: "var(--space-4)", display: "grid", gap: "12px" }}>
              {Array.from({ length: rows }).map((_, i) => (
                <span
                  key={i}
                  className="skeleton-bar"
                  style={{ height: "28px", width: "100%" }}
                />
              ))}
            </div>
          </div>

          <div className="side-stack">
            <div className="panel">
              <div className="panel-header">
                <span className="skeleton-bar" style={{ height: "20px", width: "120px" }} />
                <span className="skeleton-bar" style={{ height: "16px", width: "90px" }} />
              </div>
              <div style={{ padding: "var(--space-4)", display: "grid", gap: "12px" }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className="skeleton-bar"
                    style={{ height: "54px", width: "100%" }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "var(--space-5)" }}>
          <div className="panel">
            <div className="panel-header">
              <span className="skeleton-bar" style={{ height: "22px", width: "220px" }} />
              <span className="skeleton-bar" style={{ height: "22px", width: "100px" }} />
            </div>
            <div style={{ padding: "var(--space-4)", display: "grid", gap: "12px" }}>
              {Array.from({ length: rows }).map((_, i) => (
                <span
                  key={i}
                  className="skeleton-bar"
                  style={{ height: "32px", width: "100%" }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
