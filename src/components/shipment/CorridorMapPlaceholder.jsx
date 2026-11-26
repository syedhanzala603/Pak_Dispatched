import {MapPin, Navigation} from 'lucide-react';

const CITY_NODES = {
  Gwadar: {x: 42, y: 245, labelOffsetY: -12},
  Quetta: {x: 135, y: 162, labelOffsetY: -12},
  Karachi: {x: 115, y: 245, labelOffsetY: 20},
  Hyderabad: {x: 185, y: 222, labelOffsetY: 20},
  Sukkur: {x: 268, y: 175, labelOffsetY: -14},
  Multan: {x: 345, y: 132, labelOffsetY: -14},
  Sahiwal: {x: 392, y: 112, labelOffsetY: 20},
  Faisalabad: {x: 412, y: 95, labelOffsetY: -14},
  Lahore: {x: 478, y: 84, labelOffsetY: 20},
  Gujranwala: {x: 472, y: 64, labelOffsetY: -12},
  Sialkot: {x: 506, y: 54, labelOffsetY: -12},
  Rawalpindi: {x: 430, y: 50, labelOffsetY: 18},
  Islamabad: {x: 438, y: 38, labelOffsetY: -12},
  Peshawar: {x: 372, y: 32, labelOffsetY: -12},
};

const BACKBONE_CITY_NAMES = [
  'Karachi',
  'Hyderabad',
  'Sukkur',
  'Multan',
  'Faisalabad',
  'Lahore',
  'Islamabad',
];

export function CorridorMapPlaceholder({
  pickupCity,
  destinationCity,
  corridorLabel,
  currentCheckpoint,
  isDelivered = false,
}) {
  const start = CITY_NODES[pickupCity] || CITY_NODES.Lahore;
  const end = CITY_NODES[destinationCity] || CITY_NODES.Karachi;

  // Compute midpoint for stylized highway curve & active marker
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2 - 18;
  const activePoint = isDelivered
    ? {x: end.x, y: end.y}
    : {
        x: 0.25 * start.x + 0.5 * midX + 0.25 * end.x,
        y: 0.25 * start.y + 0.5 * midY + 0.25 * end.y,
      };

  const backboneCities = BACKBONE_CITY_NAMES.map((name) => [name, CITY_NODES[name]]);

  return (
    <div className="rounded-xl border border-[#2D3B4D] bg-[#1C2A3A] overflow-hidden">
      {/* Map Header Bar */}
      <div className="px-4 py-3 bg-[#172231] border-b border-[#2D3B4D] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F7FA]">
          <Navigation className="h-3.5 w-3.5 text-[#F4B942]" aria-hidden="true" />
          <span>{corridorLabel}</span>
        </div>
        <span className="text-[11px] font-medium text-[#8A99AD]">
          Route Corridor Visualization (Frontend Preview)
        </span>
      </div>

      {/* Stylized SVG Corridor Map (No API keys required) */}
      <div className="relative bg-[#111C2A] p-4 sm:p-6">
        <svg
          viewBox="0 0 580 285"
          role="img"
          aria-label={`Corridor route map from ${pickupCity} to ${destinationCity}`}
          className="w-full h-auto max-h-[300px] block"
        >
          {/* Subtle architectural grid */}
          <defs>
            <pattern
              id="pd-map-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#2D3B4D"
                strokeWidth="0.6"
                opacity="0.5"
              />
            </pattern>
          </defs>
          <rect width="580" height="285" rx="10" fill="#0B111B" />
          <rect width="580" height="285" rx="10" fill="url(#pd-map-grid)" />

          {/* National Highway Backbone */}
          <polyline
            points="115,245 185,222 268,175 345,132 412,95 478,84 438,38"
            fill="none"
            stroke="#2D3B4D"
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />

          {/* Active Shipment Corridor Path */}
          <path
            d={`M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`}
            fill="none"
            stroke="#F4B942"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Secondary City Reference Nodes */}
          {backboneCities.map(([cityName, coords]) => {
            const isOrigin = cityName === pickupCity;
            const isDest = cityName === destinationCity;
            if (isOrigin || isDest) return null;

            return (
              <g key={cityName}>
                <circle cx={coords.x} cy={coords.y} r="3.5" fill="#64748B" />
                <text
                  x={coords.x}
                  y={coords.y + coords.labelOffsetY}
                  textAnchor="middle"
                  fill="#AAB6C5"
                  fontSize="10"
                  fontFamily="Public Sans, sans-serif"
                >
                  {cityName}
                </text>
              </g>
            );
          })}

          {/* Origin Marker */}
          <g>
            <circle cx={start.x} cy={start.y} r="7" fill="#F5F7FA" stroke="#101722" strokeWidth="2.5" />
            <text
              x={start.x}
              y={start.y + start.labelOffsetY}
              textAnchor="middle"
              fill="#F5F7FA"
              fontSize="11.5"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {pickupCity} (Pickup)
            </text>
          </g>

          {/* Destination Marker */}
          <g>
            <circle cx={end.x} cy={end.y} r="7" fill="#F4B942" stroke="#101722" strokeWidth="2.5" />
            <text
              x={end.x}
              y={end.y + end.labelOffsetY}
              textAnchor="middle"
              fill="#F4B942"
              fontSize="11.5"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {destinationCity} (Drop-off)
            </text>
          </g>

          {/* Current Checkpoint / Vehicle Marker */}
          {!isDelivered ? (
            <g>
              <circle cx={activePoint.x} cy={activePoint.y} r="12" fill="#F4B942" opacity="0.24" />
              <circle cx={activePoint.x} cy={activePoint.y} r="6" fill="#F4B942" stroke="#F5F7FA" strokeWidth="2" />
            </g>
          ) : null}
        </svg>

        {/* Bottom Map Caption Strip */}
        <div className="mt-4 pt-3 border-t border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#AAB6C5]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#F4B942] shrink-0" aria-hidden="true" />
            <span>
              Latest Checkpoint:{' '}
              <strong className="text-[#F5F7FA]">{currentCheckpoint}</strong>
            </span>
          </span>
          <span className="font-mono text-[11px] text-[#8A99AD]">
            Simulated Corridor Route · No External GPS
          </span>
        </div>
      </div>
    </div>
  );
}
