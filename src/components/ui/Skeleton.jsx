import {Card} from './Card.jsx';

export function TableSkeleton({rows = 4, columns = 5}) {
  return (
    <div className="p-4 sm:p-6 space-y-3" aria-busy="true" aria-label="Loading table data">
      {Array.from({length: rows}).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="grid gap-4 items-center py-2.5 border-b border-[#2D3B4D] last:border-b-0 animate-pulse"
          style={{gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`}}
        >
          {Array.from({length: columns}).map((__, colIdx) => (
            <div
              key={colIdx}
              className={`h-4 rounded bg-[#25364A] ${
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
      className="grid grid-cols-1 md:grid-cols-2 gap-6"
      aria-busy="true"
      aria-label="Loading cards"
    >
      {Array.from({length: count}).map((_, idx) => (
        <Card key={idx} padding="md" className="animate-pulse space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-32 rounded bg-[#25364A]" />
            <div className="h-3.5 w-20 rounded bg-[#25364A]" />
          </div>
          <div className="h-6 w-3/4 rounded bg-[#25364A]" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="h-4 w-full rounded bg-[#172231]" />
            <div className="h-4 w-full rounded bg-[#172231]" />
            <div className="h-4 w-5/6 rounded bg-[#172231] col-span-2" />
          </div>
          <div className="pt-4 border-t border-[#2D3B4D] flex items-center justify-between">
            <div className="h-6 w-28 rounded bg-[#25364A]" />
            <div className="h-9 w-28 rounded-lg bg-[#25364A]" />
          </div>
        </Card>
      ))}
    </div>
  );
}
