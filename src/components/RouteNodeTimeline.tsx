import React from 'react';
import { VENDORS_META } from '../data/transportData.ts';
import { DirectionType, VendorCode } from '../types/transport.ts';
import { NodePassengerStat } from '../utils/tripHelpers.ts';
import { PassengerCount } from './PassengerCount.tsx';

interface RouteNodeTimelineProps {
  nodeStats: NodePassengerStat[];
  direction: DirectionType;
  isCancelled?: boolean;
  activeVendor?: VendorCode | null;
  onSelectNode?: (vendor: VendorCode) => void;
  compact?: boolean;
}

export const RouteNodeTimeline: React.FC<RouteNodeTimelineProps> = ({
  nodeStats,
  direction,
  isCancelled = false,
  activeVendor = null,
  onSelectNode,
  compact = false,
}) => {
  const count = nodeStats.length;
  const lineColor = isCancelled
    ? 'bg-slate-600'
    : direction === 'OUTBOUND'
      ? 'bg-emerald-400'
      : 'bg-violet-400';

  const nodeDotBase = isCancelled
    ? 'bg-slate-500 border-slate-300'
    : direction === 'OUTBOUND'
      ? 'bg-emerald-400 border-emerald-200'
      : 'bg-violet-400 border-violet-200';

  // Calculate track inset so horizontal connector begins at center of first column and ends at center of last column
  const halfColPercent = count > 0 ? 50 / count : 0;

  return (
    <div className="w-full select-none">
      <div
        className="relative grid items-center"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {/* Horizontal connecting track centered on node dots */}
        {count > 1 && (
          <div
            aria-hidden="true"
            className={`absolute h-[2px] ${lineColor} transition-colors`}
            style={{
              top: compact ? '23px' : '28px',
              left: `${halfColPercent}%`,
              right: `${halfColPercent}%`,
            }}
          />
        )}

        {nodeStats.map((stat, idx) => {
          const isSelected = activeVendor === stat.vendor;
          const isHub = stat.vendor === 'SEV';
          const vendorInfo = VENDORS_META[stat.vendor];
          const displayLabel =
            stat.vendor === 'DREAM TECH' ? 'DREAM' : stat.vendor;

          return (
            <button
              key={`${stat.vendor}-${idx}`}
              type="button"
              onClick={(e) => {
                if (onSelectNode) {
                  e.stopPropagation();
                  onSelectNode(stat.vendor);
                }
              }}
              title={`${vendorInfo?.fullName ?? stat.vendor}: ${stat.count} hành khách (Nhấn để xem danh sách)`}
              className={`group relative z-10 flex flex-col items-center justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded py-0.5 transition-colors ${
                onSelectNode ? 'cursor-pointer hover:bg-sky-500/10' : 'cursor-default'
              }`}
            >
              {/* 1. Vendor Stop Name */}
              <span
                className={`text-[10px] font-bold tracking-tight leading-none whitespace-nowrap mb-2 ${
                  isSelected
                    ? 'text-sky-300'
                    : isCancelled
                      ? 'text-slate-500'
                      : isHub
                        ? 'text-sky-200'
                        : 'text-slate-200 group-hover:text-white'
                }`}
              >
                {displayLabel}
              </span>

              {/* 2. Node Circle */}
              <span
                className={`relative flex items-center justify-center rounded-full border-2 ring-2 ring-[#09162e] transition-transform duration-150 ${
                  compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
                } ${nodeDotBase} ${
                  isSelected ? 'scale-125 ring-sky-400' : 'group-hover:scale-125'
                }`}
              >
                {stat.count > 0 && !isCancelled && (
                  <span className="w-1 h-1 rounded-full bg-[#061124]" />
                )}
              </span>

              {/* 3. Passenger Count directly underneath the node */}
              <div className="mt-1.5">
                <PassengerCount
                  count={stat.count}
                  direction={direction}
                  isCancelled={isCancelled}
                  isActive={isSelected}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
