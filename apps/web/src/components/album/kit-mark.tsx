export function KitMark({ svg, className }: { svg: string; className?: string }) {
  const clean = svg.replace(/<\?xml[^>]*>\s*/i, "");
  return (
    <div className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: clean }} />
  );
}

export function CrawlLine() {
  return (
    <svg className="album-crawl" viewBox="0 0 160 10" aria-hidden="true">
      <path className="mk-process-route" d="M4 5 H156" pathLength="100" />
    </svg>
  );
}
