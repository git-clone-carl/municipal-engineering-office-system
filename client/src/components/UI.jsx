import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

export function Icon({ name, size = 18 }) {
  const icons = {
    dashboard: <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" fill="currentColor" />,
    clients: <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" fill="currentColor" />,
    permits: <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" fill="currentColor" />,
    payments: <path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z" fill="currentColor" />,
    reports: <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" fill="currentColor" />,
    audit: <path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" fill="currentColor" />,
    users: <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor" />,
    settings: <path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" fill="currentColor" />,
    shield: <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" fill="currentColor" />,
    search: <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" fill="currentColor" />,
    bell: <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" fill="currentColor" />,
    menu: <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" fill="currentColor" />,
    plus: <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor" />,
    close: <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor" />,
    edit: <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill="currentColor" />,
    delete: <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor" />,
    view: <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" fill="currentColor" />,
    print: <path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z" fill="currentColor" />,
    calendar: <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2zm-7 5h5v5h-5z" fill="currentColor" />,
    upload: <path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z" fill="currentColor" />,
    download: <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" fill="currentColor" />,
    file: <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" fill="currentColor" />,
    check: <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor" />,
    warn: <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="currentColor" />,
    zoomIn: <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zM9.5 14C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zm-1-5h2v2h2v-2h-2V7h-2v2H6.5v2h2v-2z" fill="currentColor" />,
    zoomOut: <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zM9.5 14C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zM7 9h5v2H7z" fill="currentColor" />,
    fullscreen: <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" fill="currentColor" />,
    refresh: <path d="M17.65 6.35A7.958 7.958 0 0012 4a8 8 0 108 8h-2a6 6 0 11-1.76-4.24L13 11h7V4l-2.35 2.35z" fill="currentColor" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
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
                  {isSelected && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  )}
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
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal ${large ? 'modal-lg' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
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
