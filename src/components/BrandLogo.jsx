import React, { useRef, useState } from 'react';
import { ChevronDown, Upload, RotateCcw } from 'lucide-react';
import edenrobeLogoWide from '../assets/edenrobe-logo-wide.png';

export function EdenrobeDefaultLogo({ collapsed = false, height = 30 }) {
  if (collapsed) {
    return (
      <div
        aria-label="edenrobe"
        style={{
          width: 30,
          height: 30,
          borderRadius: 8,
          background: '#111827',
          color: '#FFFFFF',
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          letterSpacing: '-0.03em'
        }}
      >
        e
      </div>
    );
  }

  return (
    <img
      src={edenrobeLogoWide}
      alt="edenrobe"
      style={{
        height,
        width: 'auto',
        maxWidth: '100%',
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0
      }}
    />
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
            : brand.name || 'edenrobe'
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
          <>
            <img
              src={brand.logoDataUrl}
              alt={`${brand.name} logo`}
              style={{
                width: collapsed ? 28 : 30,
                height: collapsed ? 28 : 30,
                borderRadius: 8,
                objectFit: 'contain',
                flexShrink: 0,
                backgroundColor: '#F8FAFC'
              }}
            />
            {!collapsed && (
              <span className="brand-dropzone__name">{brand.name || 'edenrobe'}</span>
            )}
          </>
        ) : (
          <EdenrobeDefaultLogo collapsed={collapsed} height={30} />
        )}

        {!collapsed && (
          <ChevronDown
            size={14}
            color="#64748B"
            style={{ flexShrink: 0, marginInlineStart: 'auto' }}
          />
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
            minWidth: 110,
            height: 58,
            borderRadius: 14,
            background: '#FFFFFF',
            border: '1px solid var(--border-default)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            padding: '6px 12px',
            overflow: 'hidden'
          }}
        >
          {brand.logoDataUrl ? (
            <img
              src={brand.logoDataUrl}
              alt="Custom brand logo"
              style={{ maxWidth: 130, maxHeight: 44, objectFit: 'contain' }}
            />
          ) : (
            <EdenrobeDefaultLogo height={30} />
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
            <RotateCcw size={13} /> Reset to edenrobe Default Logo
          </button>
        </div>
      )}
    </div>
  );
}
