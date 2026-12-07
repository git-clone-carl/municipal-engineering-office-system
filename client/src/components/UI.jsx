import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Home,
  Handshake,
  Building,
  Folder,
  Money,
  Calculator,
  Clock,
  Briefcase,
  Lock,
  ToggleLeft,
  Bell,
  Calendar,
  Upload,
  Download,
  Receipt as JiggReceipt,
  Eye,
  Feather,
  Eraser,
  Saved,
  Door,
  Glasses,
  Megaphone,
  Windmill,
  Key,
  Send,
  Bookmark,
  Trophy,
  Confetti,
  Phone,
  Mail,
  Map as JiggMap,
} from 'jiggicons-react';

export const JIGGICON_MAP = {
  dashboard: Home,
  clients: Handshake,
  permits: Building,
  archive: Folder,
  payments: Money,
  reports: Calculator,
  audit: Clock,
  users: Briefcase,
  shield: Lock,
  settings: ToggleLeft,
  bell: Bell,
  calendar: Calendar,
  upload: Upload,
  download: Download,
  file: JiggReceipt,
  print: JiggReceipt,
  view: Eye,
  edit: Feather,
  delete: Eraser,
  check: Saved,
  logout: Door,
  search: Glasses,
  warn: Megaphone,
  refresh: Windmill,
  key: Key,
  send: Send,
  bookmark: Bookmark,
  approved: Trophy,
  released: Confetti,
  phone: Phone,
  mail: Mail,
  map: JiggMap,
};

const SOUND_STORAGE_KEY = 'meo_jiggicon_sound';
const soundListeners = new Set();

export function getIconSoundEnabled() {
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setIconSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    /* ignore */
  }
  soundListeners.forEach((fn) => fn(enabled));
}

export function useIconSound() {
  const [enabled, setEnabled] = useState(getIconSoundEnabled);
  useEffect(() => {
    soundListeners.add(setEnabled);
    return () => soundListeners.delete(setEnabled);
  }, []);
  return [enabled, setIconSoundEnabled];
}

export function Icon({ name, size = 18, variant = 'duotone' }) {
  const JiggComp = JIGGICON_MAP[name];
  if (JiggComp) {
    return (
      <JiggComp
        size={size}
        variant={variant}
        animate="hover"
        sound={false}
        data-jiggicon={name}
        className="jiggicon-svg"
        style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }}
      />
    );
  }

  const icons = {
    search: <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" fill="currentColor" />,
    menu: <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" fill="currentColor" />,
    plus: <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor" />,
    close: <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor" />,
    warn: <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="currentColor" />,
    zoomIn: <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zM9.5 14C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zm-1-5h2v2h2v-2h-2V7h-2v2H6.5v2h2v-2z" fill="currentColor" />,
    zoomOut: <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zM9.5 14C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zM7 9h5v2H7z" fill="currentColor" />,
    fullscreen: <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" fill="currentColor" />,
    refresh: <path d="M17.65 6.35A7.958 7.958 0 0012 4a8 8 0 108 8h-2a6 6 0 11-1.76-4.24L13 11h7V4l-2.35 2.35z" fill="currentColor" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="ui-svg-icon" style={{ flexShrink: 0 }}>
      {icons[name]}
    </svg>
  );
}

/**
 * Custom Floating Rounded Select Component
 * Replaces native 0px square OS dropdown popups with a floating rounded pill popover
 */
export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select option',
  style,
  className = '',
  searchable = false,
  searchPlaceholder = 'Search...',
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [pos, setPos] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        containerRef.current && !containerRef.current.contains(event.target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(event.target))
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) {
      setSearchTerm('');
      return;
    }
    if (searchable) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
    const handleScroll = (event) => {
      if (dropdownRef.current && dropdownRef.current.contains(event.target)) return;
      setOpen(false);
    };
    const handleResize = () => setOpen(false);
    document.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [open, searchable]);

  const handleToggle = () => {
    const next = !open;
    if (next && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const extraSearch = searchable ? 48 : 0;
      const estHeight = Math.min(300, 12 + extraSearch + Math.max(options.length, 1) * 36);
      const up = window.innerHeight - rect.bottom < estHeight + 6 && rect.top > estHeight + 6;
      const width = Math.max(rect.width, 190);
      const left = Math.min(rect.left, window.innerWidth - width - 8);
      setOpenUp(up);
      setPos(up
        ? { bottom: window.innerHeight - rect.top + 6, left, width }
        : { top: rect.bottom + 6, left, width }
      );
    }
    setOpen(next);
  };

  const selectedOption = options.find((o) => String(o.value) === String(value));
  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  const trimmedQuery = searchTerm.trim().toLowerCase();
  const filteredOptions = searchable && trimmedQuery
    ? options.filter((opt) => {
        const haystack = `${opt.label || ''} ${opt.searchText || ''}`.toLowerCase();
        return haystack.includes(trimmedQuery);
      })
    : options;

  return (
    <div className={`custom-select-wrap ${className}`} ref={containerRef} style={{ position: 'relative', display: 'inline-block', ...style }}>
      <div
        className="custom-select-trigger"
        onClick={handleToggle}
        tabIndex={0}
      >
        <span className="custom-select-value">{displayLabel}</span>
        <svg className={`custom-select-arrow ${open ? 'open' : ''}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </div>

      {open && createPortal(
        <div
          ref={dropdownRef}
          className={`custom-select-dropdown ${openUp ? 'open-up' : ''} ${searchable ? 'searchable' : ''}`}
          style={pos ? { position: 'fixed', zIndex: 9999, top: 'auto', bottom: 'auto', ...pos } : { zIndex: 9999 }}
        >
          {searchable && (
            <div className="custom-select-search" onMouseDown={(e) => e.stopPropagation()}>
              <Icon name="search" size={14} />
              <input
                ref={searchInputRef}
                type="text"
                className="custom-select-search-input"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpen(false);
                }}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="custom-select-search-clear"
                  onClick={() => {
                    setSearchTerm('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  &times;
                </button>
              )}
            </div>
          )}
          <div className="custom-select-options">
            {filteredOptions.length === 0 ? (
              <div className="custom-select-empty">No matching results.</div>
            ) : filteredOptions.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <div
                  key={String(opt.value)}
                  className={`custom-select-option ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Icon name="check" size={14} />}
                </div>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

/**
 * Custom Floating Rounded Date Picker Component
 * Replaces native OS 0px square datepicker popup with a floating rounded Gumaca theme calendar
 */
export function CustomDatePicker({ value, onChange, placeholder = 'Select date', style, className = '' }) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [pos, setPos] = useState(null);
  const containerRef = useRef(null);

  const initialDate = value ? new Date(value) : new Date();
  const [viewYear, setViewYear] = useState(isNaN(initialDate.getFullYear()) ? new Date().getFullYear() : initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(isNaN(initialDate.getMonth()) ? new Date().getMonth() : initialDate.getMonth());

  useEffect(() => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    if (next && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const up = window.innerHeight - rect.bottom < 340;
      const left = Math.min(rect.left, window.innerWidth - 280 - 8);
      setOpenUp(up);
      setPos(up
        ? { bottom: window.innerHeight - rect.top + 6, left }
        : { top: rect.bottom + 6, left }
      );
    }
    setOpen(next);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const handlePrevMonth = (e) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day) => {
    const m = String(viewMonth + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    const formatted = `${viewYear}-${m}-${d}`;
    onChange(formatted);
    setOpen(false);
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const displayString = value ? formatDate(value) : placeholder;

  return (
    <div className={`custom-datepicker-wrap ${className}`} ref={containerRef} style={{ position: 'relative', display: 'inline-block', ...style }}>
      <div 
        className="custom-datepicker-trigger" 
        onClick={handleToggle}
        tabIndex={0}
      >
        <Icon name="calendar" size={16} />
        <span className="custom-datepicker-value">{displayString}</span>
      </div>

      {open && (
        <div className={`custom-datepicker-popover ${openUp ? 'open-up' : ''}`} style={pos ? { position: 'fixed', ...pos } : undefined}>
          <div className="calendar-header">
            <button type="button" className="cal-nav-btn" onClick={handlePrevMonth}>&lsaquo;</button>
            <span className="cal-title">{monthNames[viewMonth]} {viewYear}</span>
            <button type="button" className="cal-nav-btn" onClick={handleNextMonth}>&rsaquo;</button>
          </div>

          <div className="calendar-weekdays">
            <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
          </div>

          <div className="calendar-days">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <span key={`empty-${i}`} className="cal-day empty" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const m = String(viewMonth + 1).padStart(2, '0');
              const dStr = String(day).padStart(2, '0');
              const currentIso = `${viewYear}-${m}-${dStr}`;
              const isSelected = value === currentIso;
              const isToday = new Date().toISOString().split('T')[0] === currentIso;

              return (
                <button
                  key={day}
                  type="button"
                  className={`cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                  onClick={() => handleSelectDay(day)}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="calendar-footer">
            <button type="button" className="cal-footer-btn" onClick={() => { onChange(''); setOpen(false); }}>Clear</button>
            <button type="button" className="cal-footer-btn primary" onClick={() => { 
              const todayIso = new Date().toISOString().split('T')[0];
              onChange(todayIso);
              setOpen(false);
            }}>Today</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, large }) {
  if (!open) return null;
  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal ${large ? 'modal-lg' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Pagination({ page, limit, total, onPageChange }) {
  const totalPages = Math.ceil(total / limit) || 1;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="pagination">
      <span>Showing {from} to {to} of {total} entries</span>
      <div className="pagination-btns">
        <button disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Prev</button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
          const p = i + 1;
          return <button key={p} className={p === page ? 'active' : ''} onClick={() => onPageChange(p)}>{p}</button>;
        })}
        <button disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function formatCurrency(n) {
  return `₱ ${Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

export function parseServerDate(d) {
  if (!d) return null;
  if (d instanceof Date) return d;
  const s = String(d).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)) {
    return new Date(`${s.replace(' ', 'T')}Z`);
  }
  return new Date(s);
}

export function formatDate(d) {
  const dt = parseServerDate(d);
  if (!dt || Number.isNaN(dt.getTime())) return '-';
  return dt.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(d) {
  const dt = parseServerDate(d);
  if (!dt || Number.isNaN(dt.getTime())) return '-';
  return dt.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function timeAgo(d) {
  const dt = parseServerDate(d);
  if (!dt || Number.isNaN(dt.getTime())) return '-';
  const diff = Date.now() - dt.getTime();
  if (diff < 60000) return 'Just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} min${mins > 1 ? 's' : ''} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
  return formatDate(d);
}

import { PERMIT_TYPES } from '../constants/permits';

export { PERMIT_TYPES };

export const ROLE_LABELS = {
  admin: 'System Administrator',
  municipal_engineer: 'Municipal Engineer',
  engineering_staff: 'Staff',
  viewer: 'Client',
};

export const STATUS_LABELS = {
  submitted: 'Submitted',
  for_review: 'For Review',
  for_payment: 'For Payment',
  for_approval: 'For Approval',
  approved: 'Approved',
  paid: 'Paid',
  released: 'Released',
  rejected: 'Rejected',
};

export const DOCUMENT_STATUS_LABELS = {
  pending_review: 'Pending Review',
  accepted: 'Accepted',
  rejected: 'Rejected',
  requires_resubmission: 'Requires Resubmission',
};

export function formatFileSize(bytes) {
  const size = Number(bytes || 0);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildFormalHeaderHtml({ office, title, subtitle = '' }) {
  const logoUrl = `${window.location.origin}/gumacalogo.png`;
  const officeName = escapeHtml(office?.office_name || 'Municipal Engineering Office');
  const address = office?.address ? `<div class="hdr-sub">${escapeHtml(office.address)}</div>` : '';
  const contact = office?.contact_number ? `<div class="hdr-sub">Tel: ${escapeHtml(office.contact_number)}</div>` : '';
  return `
    <div class="formal-header">
      <div class="formal-logo-banner">
        <img src="${logoUrl}" alt="Municipality of Gumaca Logo" class="formal-logo" />
      </div>
      <div class="hdr-office">${officeName}</div>
      ${address}
      ${contact}
      <div class="hdr-doc-title">${escapeHtml(title)}</div>
      ${subtitle ? `<div class="hdr-doc-sub">${escapeHtml(subtitle)}</div>` : ''}
    </div>
  `;
}

/**
 * Prints a standalone formal HTML document in a hidden iframe so the website UI
 * (sidebar, modals, scrollbars, shadows) never leaks into or clips the PDF.
 */
export function printDocumentHtml({ title = 'Document', bodyHtml, pageSize = 'A4 portrait' }) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: ${pageSize}; margin: 12mm; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111827;
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      font-size: 11.5px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .formal-doc { width: 100%; max-width: 100%; margin: 0 auto; }
    .formal-header {
      text-align: center;
      padding-bottom: 10px;
      margin-bottom: 14px;
      border-bottom: 2px solid #7f1d1d;
    }
    .formal-logo-banner {
      background: #7f1d1d;
      padding: 10px 16px;
      border-radius: 6px;
      margin-bottom: 10px;
      display: flex;
      justify-content: center;
      align-items: center;
    }
    .formal-logo {
      display: block;
      margin: 0 auto;
      max-height: 58px;
      width: auto;
      object-fit: contain;
    }
    .hdr-office { font-size: 15px; font-weight: 800; color: #7f1d1d; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
    .hdr-sub { font-size: 10px; color: #4b5563; }
    .hdr-doc-title {
      margin-top: 10px;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #111827;
    }
    .hdr-doc-sub { font-size: 10.5px; color: #4b5563; margin-top: 2px; }

    /* Receipt & Permit formal blocks */
    .receipt-box {
      border: 1.5px solid #374151;
      padding: 16px 20px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 8px 0;
      margin-bottom: 10px;
      border-top: 1px dashed #9ca3af;
      border-bottom: 1px dashed #9ca3af;
    }
    .meta-label { display: block; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; color: #6b7280; }
    .meta-val { font-size: 12.5px; font-weight: 700; color: #111827; }
    .kv-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    .kv-table td { padding: 5px 4px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
    .kv-table td.kv-key { width: 34%; font-weight: 600; color: #374151; }
    .kv-table td.kv-val { color: #111827; }
    .amount-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 12px 0;
      padding: 10px 14px;
      border: 2px solid #7f1d1d;
      background: #fef2f2;
    }
    .amount-box span { font-size: 11px; font-weight: 800; letter-spacing: 1px; color: #7f1d1d; }
    .amount-box strong { font-size: 18px; font-weight: 800; color: #7f1d1d; }

    /* Report formal tables */
    .section-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: #7f1d1d;
      margin: 14px 0 6px;
      padding-bottom: 3px;
      border-bottom: 1px solid #d1d5db;
    }
    table.data-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10.5px; }
    table.data-table th, table.data-table td {
      border: 1px solid #9ca3af;
      padding: 5px 7px;
      text-align: left;
    }
    table.data-table th {
      background: #f3f4f6;
      font-weight: 700;
      color: #111827;
      text-transform: uppercase;
      font-size: 9.5px;
      letter-spacing: 0.3px;
    }
    table.data-table tr { page-break-inside: avoid; break-inside: avoid; }
    table.data-table td.num, table.data-table th.num { text-align: right; }
    table.data-table tr.total-row td { font-weight: 700; background: #f9fafb; }

    .qr-wrap { text-align: center; margin: 14px 0; }
    .qr-wrap img { width: 110px; height: 110px; }
    .signatory-grid {
      display: flex;
      justify-content: space-between;
      gap: 32px;
      margin-top: 24px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sig-block { flex: 1; text-align: center; }
    .sig-block.left { text-align: left; }
    .sig-line {
      margin-top: 28px;
      border-top: 1px solid #111827;
      padding-top: 4px;
      font-weight: 700;
      font-size: 11px;
    }
    .sig-role { font-size: 10px; color: #4b5563; }
    .doc-note {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      font-size: 9.5px;
      color: #6b7280;
    }
  </style>
</head>
<body>
  <div class="formal-doc">${bodyHtml}</div>
</body>
</html>`);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  };

  const images = Array.from(doc.images || []);
  if (images.length === 0) {
    setTimeout(triggerPrint, 50);
    return;
  }

  let settled = false;
  const finishOnce = () => {
    if (settled) return;
    settled = true;
    setTimeout(triggerPrint, 60);
  };

  let remaining = images.length;
  const onAssetDone = () => {
    remaining -= 1;
    if (remaining <= 0) finishOnce();
  };

  images.forEach((img) => {
    if (img.complete) {
      onAssetDone();
    } else {
      img.addEventListener('load', onAssetDone, { once: true });
      img.addEventListener('error', onAssetDone, { once: true });
    }
  });
  setTimeout(finishOnce, 1200);
}

/** Browser-native printing with a receipt-only print layout (see index.css). */
export function printElement() {
  document.body.classList.add('print-receipt');
  const cleanup = () => {
    document.body.classList.remove('print-receipt');
    window.removeEventListener('afterprint', cleanup);
    window.removeEventListener('focus', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.addEventListener('focus', cleanup);
  window.print();
}
