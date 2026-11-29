import {Card} from './Card.jsx';

export function TableSkeleton({rows = 4, columns = 5}) {
  return (
    <div className="p-4 sm:p-5 space-y-3" aria-busy="true" aria-label="Loading table data">
      {Array.from({length: rows}).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="grid gap-4 items-center py-2.5 border-b border-[#E2E8F0] last:border-b-0 animate-pulse"
          style={{gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`}}
        >
          {Array.from({length: columns}).map((__, colIdx) => (
            <div
              key={colIdx}
              className={`h-4 rounded bg-[#E2E8F0] ${
                colIdx === 0 ? 'w-20' : colIdx === columns - 1 ? 'w-24 ml-auto' : 'w-full'
              }`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({count = 4}) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 gap-4"
      aria-busy="true"
      aria-label="Loading cards"
    >
      {Array.from({length: count}).map((_, idx) => (
        <Card key={idx} padding="md" className="animate-pulse space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-32 rounded bg-[#E2E8F0]" />
            <div className="h-3.5 w-20 rounded bg-[#E2E8F0]" />
          </div>
          <div className="h-6 w-3/4 rounded bg-[#E2E8F0]" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="h-4 w-full rounded bg-[#EEF2F6]" />
            <div className="h-4 w-full rounded bg-[#EEF2F6]" />
            <div className="h-4 w-5/6 rounded bg-[#EEF2F6] col-span-2" />
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
            <div className="h-6 w-28 rounded bg-[#E2E8F0]" />
            <div className="h-9 w-28 rounded-[4px] bg-[#E2E8F0]" />
          </div>
        </Card>
      ))}
    </div>
  );
}
