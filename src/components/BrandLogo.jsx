import React, { useRef, useState } from 'react';
import { ChevronDown, Upload, RotateCcw } from 'lucide-react';

export function CorelysticDefaultMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <circle cx="16" cy="16" r="15" fill="#0E8A6D" />
      <path
        d="M16 6.5C14.6 6.5 13.5 7.6 13.5 9V13.5H9C7.6 13.5 6.5 14.6 6.5 16C6.5 17.4 7.6 18.5 9 18.5H13.5V23C13.5 24.4 14.6 25.5 16 25.5C17.4 25.5 18.5 24.4 18.5 23V18.5H23C24.4 18.5 25.5 17.4 25.5 16C25.5 14.6 24.4 13.5 23 13.5H18.5V9C18.5 7.6 17.4 6.5 16 6.5Z"
        fill="#FFFFFF"
      />
      <circle cx="16" cy="16" r="3.2" fill="#0E8A6D" />
    </svg>
  );
}

export function BrandLogoDropzone({
  brand,
  onUpdateBrand,
  canCustomize = true,
  collapsed = false,
  compact = true
}) {
  const inputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please drop an image file (PNG, SVG, JPG, or WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Logo must be under 2 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateBrand({
        ...brand,
        logoDataUrl: reader.result
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (!canCustomize) return;
    const file = e.dataTransfer?.files?.[0];
    handleFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (canCustomize) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  if (compact) {
    return (
      <div
        className={`brand-dropzone ${isDragOver ? 'brand-dropzone--dragover' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => {
          if (canCustomize) inputRef.current?.click();
        }}
        title={
          canCustomize
            ? 'Drag & drop a logo image here, or click to upload'
            : brand.name || 'Corelystic'
        }
        role={canCustomize ? 'button' : undefined}
        tabIndex={canCustomize ? 0 : undefined}
        onKeyDown={(e) => {
          if (canCustomize && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        aria-label={canCustomize ? 'Upload or drag and drop store logo' : brand.name}
      >
        {brand.logoDataUrl ? (
          <img
            src={brand.logoDataUrl}
            alt={`${brand.name} logo`}
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              objectFit: 'contain',
              flexShrink: 0,
              backgroundColor: '#F8FAFC'
            }}
          />
        ) : (
          <CorelysticDefaultMark size={28} />
        )}

        {!collapsed && (
          <>
            <span className="brand-dropzone__name">{brand.name || 'Corelystic'}</span>
            <ChevronDown size={14} color="#64748B" style={{ flexShrink: 0 }} />
          </>
        )}

        {canCustomize && (
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        )}
      </div>
    );
  }

  // Full studio dropzone for Settings page
  return (
    <div>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => canCustomize && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (canCustomize && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        style={{
          border: `2px dashed ${isDragOver ? 'var(--emerald)' : 'var(--border-strong)'}`,
          backgroundColor: isDragOver ? 'var(--emerald-soft)' : '#F8FAFC',
          borderRadius: 14,
          padding: 22,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          cursor: canCustomize ? 'pointer' : 'not-allowed',
          transition: 'all 0.15s ease'
        }}
      >
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 14,
            background: '#FFFFFF',
            border: '1px solid var(--border-default)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            overflow: 'hidden'
          }}
        >
          {brand.logoDataUrl ? (
            <img
              src={brand.logoDataUrl}
              alt="Custom brand logo"
              style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 4 }}
            />
          ) : (
            <CorelysticDefaultMark size={38} />
          )}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text-primary)' }}>
            Drag &amp; Drop Brand Logo Here
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
            Drop a PNG, SVG, JPG, or WebP file (max 2 MB) or click to browse. Updates the sidebar header immediately.
          </div>
          {error && (
            <div style={{ fontSize: 11.5, color: '#DC2626', fontWeight: 600, marginTop: 6 }}>
              {error}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <span className="btn-outline" style={{ pointerEvents: 'none' }}>
            <Upload size={14} /> Upload
          </span>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>

      {brand.logoDataUrl && canCustomize && (
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-outline"
            onClick={() => onUpdateBrand({ ...brand, logoDataUrl: null })}
          >
            <RotateCcw size={13} /> Reset to Corelystic Default Logo
          </button>
        </div>
      )}
    </div>
  );
}
