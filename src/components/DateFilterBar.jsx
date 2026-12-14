import React from 'react';
import { Calendar, RotateCcw, Info } from 'lucide-react';

const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' }
];

export default function DateFilterBar({
  datePreset,
  startDate,
  endDate,
  onApplyPreset,
  onStartDateChange,
  onEndDateChange,
  availableDateRange,
  filteredCount,
  loading = false
}) {
  const isDateFiltered = Boolean(startDate || endDate);
  const hasRangeInfo = Boolean(availableDateRange?.min && availableDateRange?.max);
  const isEmptyDateRange = isDateFiltered && !loading && filteredCount === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          background: '#FFFFFF',
          border: '1px solid var(--border-subtle)',
          borderRadius: 12,
          padding: '10px 14px',
          boxShadow: 'var(--shadow-card)'
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {DATE_PRESETS.map((p) => {
            const active = datePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onApplyPreset(p.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: active ? '1px solid var(--emerald)' : '1px solid var(--border-default)',
                  background: active ? 'var(--emerald-soft)' : '#FFFFFF',
                  color: active ? 'var(--emerald)' : 'var(--text-secondary)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {p.label}
              </button>
            );
          })}
          {loading && (
            <span style={{ fontSize: 11.5, color: 'var(--emerald)', fontWeight: 600, marginInlineStart: 6 }}>
              Updating...
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {hasRangeInfo && (
            <span
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                fontWeight: 500
              }}
              title="Earliest to latest order timestamp currently in Supabase"
            >
              Synced: {availableDateRange.min} to {availableDateRange.max}
            </span>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#F8FAFC',
              padding: '5px 10px',
              borderRadius: 9,
              border: '1px solid var(--border-default)'
            }}
          >
            <Calendar size={14} color="#64748B" />
            <input
              type="date"
              aria-label="Filter start date"
              value={startDate}
              min={availableDateRange?.min || undefined}
              max={availableDateRange?.max || undefined}
              onChange={(e) => onStartDateChange(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 12,
                color: 'var(--text-primary)',
                outline: 'none'
              }}
            />
            <span style={{ color: '#94A3B8', fontSize: 11.5 }}>to</span>
            <input
              type="date"
              aria-label="Filter end date"
              value={endDate}
              min={availableDateRange?.min || undefined}
              max={availableDateRange?.max || undefined}
              onChange={(e) => onEndDateChange(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 12,
                color: 'var(--text-primary)',
                outline: 'none'
              }}
            />
          </div>

          {isDateFiltered && (
            <button
              type="button"
              className="btn-outline"
              onClick={() => onApplyPreset('all')}
              style={{
                color: '#DC2626',
                borderColor: '#FECACA',
                background: '#FEF2F2',
                padding: '5px 10px',
                fontSize: 12
              }}
            >
              <RotateCcw size={12} /> Clear Date
            </button>
          )}
        </div>
      </div>

      {isEmptyDateRange && hasRangeInfo && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            color: '#92400E',
            borderRadius: 10,
            padding: '9px 14px',
            fontSize: 12.5,
            fontWeight: 500
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Info size={15} />
            <span>
              No orders exist in Supabase for{' '}
              <strong>
                {startDate || '...'} to {endDate || '...'} (PKT)
              </strong>
              . Currently synced records span{' '}
              <strong>
                {availableDateRange.min} to {availableDateRange.max}
              </strong>
              .
            </span>
          </div>
          <button
            type="button"
            className="btn-outline"
            style={{ padding: '4px 10px', fontSize: 11.5, background: '#FFFFFF' }}
            onClick={() => onApplyPreset('all')}
          >
            Show All Synced Orders
          </button>
        </div>
      )}
    </div>
  );
}
