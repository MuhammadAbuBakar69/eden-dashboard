import React from 'react';
import { GripVertical, ArrowUp, ArrowDown, Eye, EyeOff } from 'lucide-react';

export default function DraggableSection({
  sectionId,
  label,
  hint,
  ariaLabel,
  customizeMode,
  isHidden,
  isDropTarget,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onMoveUp,
  onMoveDown,
  onToggleVisibility,
  children
}) {
  return (
    <section
      aria-label={ariaLabel}
      draggable={customizeMode}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`widget-shell ${customizeMode ? 'widget-shell--customizing' : ''} ${
        isDropTarget ? 'widget-shell--drop-target' : ''
      }`}
      style={{ opacity: isHidden ? 0.45 : 1 }}
    >
      {customizeMode && (
        <div className="drag-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="drag-handle" title={`Drag ${label} to reorder`}>
              <GripVertical size={13} /> {label}
            </span>
            {hint && <span>{hint}</span>}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '3px 7px', fontSize: 11 }}
              onClick={onMoveUp}
              aria-label={`Move ${label} up`}
            >
              <ArrowUp size={12} />
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '3px 7px', fontSize: 11 }}
              onClick={onMoveDown}
              aria-label={`Move ${label} down`}
            >
              <ArrowDown size={12} />
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '3px 8px', fontSize: 11 }}
              onClick={onToggleVisibility}
              data-section={sectionId}
            >
              {isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
              {isHidden ? 'Show' : 'Hide'}
            </button>
          </div>
        </div>
      )}

      {children}
    </section>
  );
}
