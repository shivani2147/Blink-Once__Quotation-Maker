import React, { useState, useRef } from 'react';
import {
  ShieldCheck,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Eye,
  EyeOff,
  PhoneCall,
  ListOrdered,
  AlignLeft
} from 'lucide-react';

export const DEFAULT_WEDDING_TERMS = {
  title: 'Payment Terms & Notes',
  items: [
    'BOOKING AMOUNT - 30%',
    'SECOND INSTALLMENT - 30% ON OR BEFORE EVENT',
    '30% BEFORE THE FINAL DAY OF SHOOTING (IN CASH/G-PAY).',
    'FINAL PAYMENT - BALANCE 10% ON VIDEOS & PHOTO DELIVERY'
  ],
  note: 'YOU CAN MAKE THE PAYMENT VIA GPAY / PHONE PAY - 9819616209'
};

export const DEFAULT_CORPORATE_TERMS = {
  title: 'Payment Terms & Notes',
  items: [
    'Booking amount - 30%',
    'Second installment - 30% on or before event',
    '30% before final day of shooting (in cash/G-Pay)',
    'Final payment - balance 10% on photo & video delivery'
  ],
  note: 'You can make the payment via GPay / PhonePe - 9819616209'
};

export const getInitialTerms = (mode) => {
  const base = mode === 'corporate' ? DEFAULT_CORPORATE_TERMS : DEFAULT_WEDDING_TERMS;
  return {
    title: base.title,
    items: [...base.items],
    note: base.note
  };
};

export default function TermsForm({
  terms,
  setTerms,
  visibility,
  toggleVisibility,
  quotationMode = 'wedding',
  defaultTerms = DEFAULT_WEDDING_TERMS
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'text'
  const itemInputsRef = useRef([]);

  const isVisible = visibility.termsSection !== false;

  const currentTerms = {
    title: terms?.title ?? defaultTerms.title,
    items: Array.isArray(terms?.items) ? terms.items : [...defaultTerms.items],
    note: terms?.note ?? defaultTerms.note
  };

  const updateTitle = (value) => {
    setTerms(prev => ({ ...prev, title: value }));
  };

  const updateNote = (value) => {
    setTerms(prev => ({ ...prev, note: value }));
  };

  const updateItem = (index, value) => {
    setTerms(prev => {
      const nextItems = [...(prev?.items || defaultTerms.items)];
      nextItems[index] = value;
      return { ...prev, items: nextItems };
    });
  };

  const addItem = (afterIndex = null) => {
    setTerms(prev => {
      const currentItems = [...(prev?.items || defaultTerms.items)];
      const insertAt = afterIndex !== null ? afterIndex + 1 : currentItems.length;
      currentItems.splice(insertAt, 0, '');
      return { ...prev, items: currentItems };
    });

    setTimeout(() => {
      const targetIndex = afterIndex !== null ? afterIndex + 1 : currentTerms.items.length;
      if (itemInputsRef.current[targetIndex]) {
        itemInputsRef.current[targetIndex].focus();
      }
    }, 50);
  };

  const removeItem = (index) => {
    if (currentTerms.items.length <= 1) {
      // Don't remove last item, just clear it
      updateItem(0, '');
      return;
    }
    setTerms(prev => {
      const nextItems = (prev?.items || defaultTerms.items).filter((_, idx) => idx !== index);
      return { ...prev, items: nextItems };
    });
  };

  const moveItem = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= currentTerms.items.length) return;

    setTerms(prev => {
      const nextItems = [...(prev?.items || defaultTerms.items)];
      const [moved] = nextItems.splice(index, 1);
      nextItems.splice(targetIndex, 0, moved);
      return { ...prev, items: nextItems };
    });

    setTimeout(() => {
      if (itemInputsRef.current[targetIndex]) {
        itemInputsRef.current[targetIndex].focus();
      }
    }, 50);
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addItem(index);
    } else if (e.key === 'Backspace' && e.target.value === '' && currentTerms.items.length > 1) {
      e.preventDefault();
      removeItem(index);
      const prevIdx = Math.max(0, index - 1);
      setTimeout(() => {
        if (itemInputsRef.current[prevIdx]) {
          itemInputsRef.current[prevIdx].focus();
        }
      }, 50);
    }
  };

  const handlePaste = (e, index) => {
    const text = e.clipboardData.getData('text');
    if (text && text.includes('\n')) {
      e.preventDefault();
      const lines = text
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean)
        .map(l => l.replace(/^(\d+[\.\-\)]\s*|[•\-\*]\s*)/, '')); // Strip leading numbering

      if (lines.length > 0) {
        setTerms(prev => {
          const nextItems = [...(prev?.items || defaultTerms.items)];
          nextItems.splice(index, 1, ...lines);
          return { ...prev, items: nextItems };
        });
      }
    }
  };

  const handlePlainTextChange = (e) => {
    const lines = e.target.value.split('\n');
    setTerms(prev => ({
      ...prev,
      items: lines
    }));
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset Terms & Conditions to default values?')) {
      setTerms({
        title: defaultTerms.title,
        items: [...defaultTerms.items],
        note: defaultTerms.note
      });
    }
  };

  return (
    <div className={`glass-card ${!isVisible ? 'section-hidden' : ''}`}>
      <div className="section-title">
        <div className="section-title-left">
          <ShieldCheck size={20} />
          <span>5. Terms &amp; Conditions</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', gap: '0.3rem' }}
            onClick={handleResetDefaults}
            title="Restore original standard payment terms"
          >
            <RotateCcw size={12} /> Reset Defaults
          </button>
          <button
            type="button"
            className={`vis-toggle-btn ${isVisible ? 'visible' : 'hidden'}`}
            onClick={() => toggleVisibility('termsSection')}
            title={isVisible ? 'Hide Terms & Conditions on document' : 'Show Terms & Conditions on document'}
          >
            {isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
            {isVisible ? 'Terms Visible' : 'Terms Hidden'}
          </button>
        </div>
      </div>

      <div className={isVisible ? '' : 'field-hidden-wrap'}>
        <div className="terms-form-body">
          {/* Section Heading & View Switcher */}
          <div className="terms-header-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label" htmlFor="terms-heading-input">Terms Heading / Title</label>
              <input
                id="terms-heading-input"
                type="text"
                className="form-input"
                value={currentTerms.title}
                onChange={(e) => updateTitle(e.target.value)}
                placeholder="e.g. Payment Terms & Notes"
              />
            </div>

            <div className="terms-view-switcher">
              <span className="terms-view-label">Edit Mode:</span>
              <div className="terms-pill-tabs">
                <button
                  type="button"
                  className={`terms-pill-tab ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                  title="Edit item by item with numbered bullets"
                >
                  <ListOrdered size={13} /> Numbered List
                </button>
                <button
                  type="button"
                  className={`terms-pill-tab ${viewMode === 'text' ? 'active' : ''}`}
                  onClick={() => setViewMode('text')}
                  title="Edit as raw multi-line text"
                >
                  <AlignLeft size={13} /> Multi-line Text
                </button>
              </div>
            </div>
          </div>

          {/* Structured List View */}
          {viewMode === 'list' ? (
            <div className="form-group" style={{ marginTop: '0.75rem' }}>
              <div className="vis-field-row" style={{ marginBottom: '0.4rem' }}>
                <label className="form-label">
                  Conditions &amp; Payment Schedule ({currentTerms.items.length})
                </label>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Press <kbd style={{ padding: '0.1rem 0.35rem', background: 'var(--bg-input)', borderRadius: '4px', border: '1px solid var(--border-color)' }}>Enter</kbd> to add new line
                </span>
              </div>

              <div className="terms-items-list">
                {currentTerms.items.map((item, idx) => (
                  <div key={idx} className="terms-item-row">
                    <span className="terms-num-badge">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <input
                      ref={el => itemInputsRef.current[idx] = el}
                      type="text"
                      className="form-input terms-item-input"
                      value={item}
                      onChange={(e) => updateItem(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, idx)}
                      onPaste={(e) => handlePaste(e, idx)}
                      placeholder={`Condition ${idx + 1} (e.g. BOOKING AMOUNT - 30%)`}
                    />
                    <div className="terms-item-actions">
                      <button
                        type="button"
                        className="terms-icon-btn"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        title="Move condition up"
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="terms-icon-btn"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === currentTerms.items.length - 1}
                        title="Move condition down"
                      >
                        <ChevronDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="terms-icon-btn danger"
                        onClick={() => removeItem(idx)}
                        title="Delete this condition"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '0.6rem' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => addItem()}
                  style={{ gap: '0.35rem' }}
                >
                  <Plus size={14} /> Add Condition
                </button>
              </div>
            </div>
          ) : (
            /* Multi-line Text View */
            <div className="form-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-label" htmlFor="terms-raw-textarea">
                Conditions (One condition per line)
              </label>
              <textarea
                id="terms-raw-textarea"
                className="form-textarea"
                style={{ minHeight: '140px', fontFamily: 'monospace', fontSize: '0.85rem' }}
                value={currentTerms.items.join('\n')}
                onChange={handlePlainTextChange}
                placeholder="Enter each condition on a new line..."
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Each line will be automatically numbered as 01, 02, 03... on the quotation document.
              </span>
            </div>
          )}

          {/* Payment Note / Footer Contact */}
          <div className="form-group" style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-color)' }}>
            <label className="form-label" htmlFor="terms-payment-note">
              Payment Method &amp; Contact Note (Footer)
            </label>
            <div className="terms-note-input-wrap">
              <span className="terms-note-icon">
                <PhoneCall size={14} />
              </span>
              <input
                id="terms-payment-note"
                type="text"
                className="form-input"
                style={{ paddingLeft: '2.4rem' }}
                value={currentTerms.note}
                onChange={(e) => updateNote(e.target.value)}
                placeholder="e.g. YOU CAN MAKE THE PAYMENT VIA GPAY / PHONE PAY - 9819616209"
              />
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Displayed with a phone icon at the bottom of the terms box on the document. Leave blank to hide.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
