import React, { useState } from 'react';
import HeaderForm from './components/HeaderForm';
import QuotationDetailsForm from './components/QuotationDetailsForm';
import ServicesForm from './components/ServicesForm';
import TeamForm from './components/TeamForm';
import QuotationPreview from './components/QuotationPreview';
import WeddingQuotationPreview from './components/WeddingQuotationPreview';
import ProformaInvoicePreview from './components/ProformaInvoicePreview';
import TermsForm, { getInitialTerms, DEFAULT_WEDDING_TERMS, DEFAULT_CORPORATE_TERMS } from './components/TermsForm';
import { downloadQuotationPDF } from './utils/pdfExport';
import defaultLogo from '../Image/_Logo_.png';
import proformaLogo from '../Image/Only logo.png';
import {
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Archive,
  Trash2,
  Printer,
  RotateCcw,
  ShieldCheck,
  Eye,
  EyeOff
} from 'lucide-react';

const QUOTATION_YEAR = new Date().getFullYear();
const FIRST_QUOTATION_NUMBER = 201;

const cacheQuotations = (storageKey, quotations) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(quotations));
  } catch (error) {
    console.error('Failed to cache quotations locally', error);
  }
};

const getNextQuotationRef = () => {
  const nextNumber = Number(localStorage.getItem('quotationNextNumber')) || FIRST_QUOTATION_NUMBER;
  return `QT-${QUOTATION_YEAR}-${nextNumber}`;
};

const FIRST_PROFORMA_NUMBER = 501;
const getNextProformaRef = () => {
  const storedNumber = Number(localStorage.getItem('proformaNextNumber')) || FIRST_PROFORMA_NUMBER;
  const nextNumber = Math.max(storedNumber, FIRST_PROFORMA_NUMBER);
  const paddedNum = String(nextNumber).padStart(3, '0');
  return `PI-${QUOTATION_YEAR}-${paddedNum}`;
};

const updateQuotationSequence = (quoteId) => {
  const match = String(quoteId).match(/^(QT|PI)-\d+-(\d+)$/);
  if (!match) return;
  const isProforma = match[1] === 'PI';
  const currentNumber = Number(match[2]);
  const storageKey = isProforma ? 'proformaNextNumber' : 'quotationNextNumber';
  const firstNumber = isProforma ? FIRST_PROFORMA_NUMBER : FIRST_QUOTATION_NUMBER;
  const nextNumber = Math.max(Number(localStorage.getItem(storageKey)) || firstNumber, firstNumber);
  if (currentNumber >= nextNumber) {
    localStorage.setItem(storageKey, String(currentNumber + 1));
  }
};

const getPdfFilename = (quotationMode, details) => {
  const clientName = details.clientName?.trim() || 'Client';
  const formattedClientName = clientName.replace(/\b\w/g, character => character.toUpperCase());

  if (quotationMode === 'proforma') {
    const invoiceNumber = String(details.quoteId || '').match(/(\d{3})$/)?.[1] || '000';
    return `${invoiceNumber} ${formattedClientName} Invoice`;
  }

  const quotationName = quotationMode === 'wedding' ? 'Booking Receipt' : (details.quoteTitle?.trim() || 'Quotation');
  return `${clientName} ${quotationName}`;
};

export default function App() {
  const getRouteState = () => {
    const path = window.location.pathname;
    if (path.startsWith('/corporate')) {
      return { mode: 'corporate', view: path.endsWith('/saved') ? 'saved' : 'maker' };
    }
    if (path.startsWith('/wedding')) {
      return { mode: 'wedding', view: path.endsWith('/saved') ? 'saved' : 'maker' };
    }
    if (path.startsWith('/proforma')) {
      return { mode: 'proforma', view: path.endsWith('/saved') ? 'saved' : 'maker' };
    }
    return { mode: null, view: 'maker' };
  };

  const initialRoute = getRouteState();
  const getInitialCompany = (mode) => ({
    logoType: 'custom',
    logoPresetId: '',
    logoSvg: '',
    logoUrl: mode === 'proforma' ? proformaLogo : defaultLogo,
    name: 'Blink Once Solutions',
    phone: mode === 'proforma' ? '+91 98196 16020' : '+91 79777 05652',
    email: 'blinkoncedigital@gmail.com',
    address: 'Omkar Indrapuri, Kanyapada, Gokuldham, Goregaon (E), Mumbai - 400063',
    gstNo: '27DCYPS0516J1ZY',
    bankName: 'Union Bank of India',
    accountNo: '721801010050216',
    branch: 'Malad East, Mumbai 400097',
    ifsc: 'UBIN0572187'
  });

  const getInitialDetails = (mode) => ({
    quoteTitle: mode === 'proforma' ? 'Tax Invoice' : 'Booking Receipt',
    paymentTerms: 'Advance Paid',
    quotationRef: 'Special August Offer',
    clientName: '',
    contact: '',
    date: new Date().toISOString().split('T')[0],
    eventName: '',
    eventTiming: '',
    venue: '',
    quoteId: mode === 'proforma' ? getNextProformaRef() : getNextQuotationRef(),
    clientGstNo: '',
    clientState: '',
    clientZipCode: '',
    globalTaxType: 'cgst_sgst'
  });

  // 1. Header (Company Logo, Name, Phone, Email)
  const [company, setCompany] = useState(() => getInitialCompany(initialRoute.mode));

  // 2. Input Fields
  const [details, setDetails] = useState(() => getInitialDetails(initialRoute.mode));

  const getInitialServices = (mode) => {
    if (mode === 'proforma') {
      return [
        { id: 1, name: 'Date :', description: '', quantity: '', rate: 0, tax: 0, discount: 0, date: '', timing: '', team: '' },
        { id: 2, name: '', description: '', quantity: '', rate: 0, tax: 0, discount: 0, date: '', timing: '', team: '' },
        { id: 3, name: 'Venue :', description: '', quantity: '', rate: 0, tax: 0, discount: 0, date: '', timing: '', team: '' },
        { id: 4, name: '', description: '', quantity: '', rate: 0, tax: 0, discount: 0, date: '', timing: '', team: '' },
        { id: 5, name: 'Requirements :', description: '', quantity: '', rate: 0, tax: 0, discount: 0, date: '', timing: '', team: '' }
      ];
    }
    return [
      { id: 1, name: '', description: mode === 'wedding' ? 'Photo, Video, Candid & Cinimatic' : '', quantity: '', rate: 0, tax: 0, discount: 0, date: '', timing: '', team: mode === 'wedding' ? '6 Professionals' : '' }
    ];
  };

  // 3. Services Table — starts with one blank row
  const [services, setServices] = useState(() => getInitialServices(initialRoute.mode));

  // 4. Team Members — starts with one blank member
  const [team, setTeam] = useState([
    { id: 1, name: '', role: '' }
  ]);

  const [servicesMode, setServicesMode] = useState('simple'); // 'detailed' | 'simple'

  // 5. Visibility toggles — each key controls a section/field in the document
  const [visibility, setVisibility] = useState({
    logo: true,
    companyName: true,
    companyPhone: true,
    companyEmail: true,
    companyAddress: true,
    clientEventSection: true,   // Entire Client & Event block
    contact: true,
    invoiceDate: true,
    quoteTitle: true,
    clientName: true,
    clientEmail: true,
    clientAddress: true,
    clientState: true,
    clientZipCode: true,
    clientGstNo: true,
    quoteId: true,
    eventName: true,
    eventTiming: true,
    venue: true,
    taxRow: true,
    teamSection: true,
    termsSection: true,
    paymentTerms: true,
    bankDetails: true,
    priceCol: true,
    colDate: true,
    colEvent: true,
    colTiming: false,
    colServices: true,
    colTeam: true,
    paidAmount: true,
  });

  const toggleVisibility = (key) => {
    setVisibility(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Additional settings
  const [currency, setCurrency] = useState('₹');
  const [theme, setTheme] = useState('navy');
  const [paidAmount, setPaidAmount] = useState('');
  const [packageTotal, setPackageTotal] = useState('');
  const [terms, setTerms] = useState(() => getInitialTerms(initialRoute.mode));

  const [isDone, setIsDone] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeView, setActiveView] = useState(initialRoute.view);
  const [quotationMode, setQuotationMode] = useState(initialRoute.mode);
  const savedStorageKey = quotationMode === 'wedding' ? 'savedWeddingQuotations' : (quotationMode === 'proforma' ? 'savedProformaQuotations' : 'savedCorporateQuotations');
  const [savedQuotations, setSavedQuotations] = useState([]);
  const [storageError, setStorageError] = useState('');
  const [selectedQuotationId, setSelectedQuotationId] = useState(null);
  const [folderPdfs, setFolderPdfs] = useState([]);

  const navigate = (path) => {
    window.history.pushState({}, '', path);
    const route = getRouteState();
    if (route.mode !== quotationMode && route.mode) {
      handleResetForm(true, route.mode);
    }
    setQuotationMode(route.mode);
    setActiveView(route.view);
  };

  React.useEffect(() => {
    const handlePopState = () => {
      const route = getRouteState();
      setQuotationMode(route.mode);
      setActiveView(route.view);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  React.useEffect(() => {
    if (!quotationMode) return;
    fetch(`/api/list-pdfs?category=${encodeURIComponent(quotationMode)}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setFolderPdfs(data.files || []);
        }
      })
      .catch(err => console.error("Error fetching PDFs:", err));
  }, [quotationMode]);

  React.useEffect(() => {
    if (!quotationMode) return;

    let isCurrent = true;
    setSelectedQuotationId(null);
    let cachedQuotations = [];
    let migrationComplete = false;
    try {
      const legacyCorporate = quotationMode === 'corporate' ? localStorage.getItem('savedQuotations') : null;
      cachedQuotations = JSON.parse(localStorage.getItem(savedStorageKey) || legacyCorporate || '[]');
      if (!Array.isArray(cachedQuotations)) cachedQuotations = [];
      migrationComplete = localStorage.getItem(`savedQuotationsMigrated:${quotationMode}`) === 'true';
    } catch (error) {
      console.error('Failed to read cached quotations', error);
    }

    const loadQuotations = async () => {
      try {
        const response = await fetch(`/api/get-quotations-data?category=${encodeURIComponent(quotationMode)}`);
        const result = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.error || `Server returned ${response.status}`);
        }

        let quotations = result.data;
        if (!migrationComplete && cachedQuotations.length > 0) {
          const migrationResponse = await fetch('/api/save-quotations-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: quotationMode, data: cachedQuotations })
          });
          const migrationResult = await migrationResponse.json();
          if (!migrationResponse.ok || !migrationResult.success || !Array.isArray(migrationResult.data)) {
            throw new Error(migrationResult.error || `Server returned ${migrationResponse.status}`);
          }
          quotations = migrationResult.data;
        }

        if (isCurrent) {
          setSavedQuotations(quotations);
          cacheQuotations(savedStorageKey, quotations);
          try {
            localStorage.setItem(`savedQuotationsMigrated:${quotationMode}`, 'true');
          } catch (error) {
            console.error('Failed to record quotation migration status', error);
          }
          setStorageError('');
        }
      } catch (error) {
        console.error('Failed to load quotations from server', error);
        if (isCurrent) {
          setSavedQuotations(cachedQuotations);
          setStorageError('Bills could not be synced with the server. Changes will not be shared across browsers until the connection is restored.');
        }
      }
    };

    loadQuotations();
    return () => { isCurrent = false; };
  }, [quotationMode, savedStorageKey]);

  const saveQuotation = async () => {
    const quotation = {
      id: details.quoteId || `QT-${Date.now()}`,
      savedAt: new Date().toISOString(),
      company, details, services, team, currency, theme, visibility, servicesMode, paidAmount, packageTotal,
      terms,
      quotationMode
    };
    const response = await fetch('/api/save-quotations-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: quotationMode,
        quotation,
        overwrite: selectedQuotationId === quotation.id
      })
    });
    const result = await response.json();
    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error(result.error || `Server returned ${response.status}`);
    }

    updateQuotationSequence(quotation.id);
    setSavedQuotations(result.data);
    cacheQuotations(savedStorageKey, result.data);
    setSelectedQuotationId(quotation.id);
    setStorageError('');
  };

  const deleteExternalPdf = async (filename) => {
    if (!window.confirm('Delete this PDF? This cannot be undone.')) return;
    try {
      const res = await fetch('/api/delete-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: quotationMode, filename })
      });
      if (res.ok) {
        setFolderPdfs(prev => prev.filter(pdf => pdf.name !== filename));
        if (selectedQuotationId === filename) {
          setSelectedQuotationId(null);
        }
      } else {
        alert('Failed to delete file');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting file');
    }
  };

  const loadQuotation = (quotation) => {
    setCompany(quotation.company);
    setDetails({ quoteTitle: 'Booking Receipt', paymentTerms: 'Advance Paid', quotationRef: 'Special August Offer', ...quotation.details });
    setServices(quotation.services);
    setTeam(quotation.team);
    setCurrency(quotation.currency);
    setTheme(quotation.theme);
    setPaidAmount(Number(quotation.paidAmount) > 0 ? Number(quotation.paidAmount) : '');
    setPackageTotal(Number(quotation.packageTotal) > 0 ? Number(quotation.packageTotal) : '');
    setVisibility({ quoteTitle: true, paymentTerms: true, paidAmount: true, ...quotation.visibility });
    setTerms(quotation.terms || quotation.details?.terms || getInitialTerms(quotation.quotationMode || quotationMode));
    setServicesMode(quotation.servicesMode);
    setQuotationMode(quotation.quotationMode || 'corporate');
    setSelectedQuotationId(quotation.id);
    setIsDone(false);
    navigate(`/${quotation.quotationMode || quotationMode}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPreview = (quotation = null) => {
    const previewProps = quotation || { company, details, services, team, currency, theme, visibility, servicesMode, paidAmount, packageTotal, terms };
    if ((quotation?.quotationMode || quotationMode) === 'wedding') return <WeddingQuotationPreview {...previewProps} />;
    if ((quotation?.quotationMode || quotationMode) === 'proforma') return <ProformaInvoicePreview {...previewProps} />;
    return <QuotationPreview {...previewProps} setTheme={quotation ? () => { } : setTheme} />;
  };

  const renderExternalPdfPreview = (extPdf) => {
    const qMode = quotationMode || 'wedding';

    if (qMode === 'wedding') {
      return (
        <div className="wedding-preview-shell">
          <div className="preview-toolbar wedding-toolbar">
            <span>Wedding Quotation Receipt Preview</span>
          </div>
          <div className="wedding-preview-container">
            <div className="wedding-paper" style={{ padding: 0, overflow: 'hidden', height: '1100px' }}>
              <iframe src={`${extPdf.path}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`} style={{ width: '100%', height: '100%', border: 'none' }} title="PDF Preview" scrolling="no" />
            </div>
          </div>
        </div>
      );
    }

    if (qMode === 'proforma') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
          <div className="preview-toolbar" style={{ background: 'var(--bg-card)' }}>
            <span>Proforma Invoice Preview</span>
          </div>
          <div style={{ background: '#f8fafc', padding: '2rem', display: 'flex', justifyContent: 'center' }}>
            <div className="pi-doc" style={{ padding: 0, overflow: 'hidden', height: '1100px', width: '794px' }}>
              <iframe src={`${extPdf.path}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`} style={{ width: '100%', height: '100%', border: 'none' }} title="PDF Preview" scrolling="no" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
        <div className="preview-toolbar" style={{ background: 'var(--bg-card)' }}>
          <span>Corporate Quotation Preview</span>
        </div>
        <div style={{ background: '#f8fafc', padding: '2rem', display: 'flex', justifyContent: 'center' }}>
          <div className="quotation-document" style={{ padding: 0, overflow: 'hidden', height: '1100px', width: '794px' }}>
            <iframe src={`${extPdf.path}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`} style={{ width: '100%', height: '100%', border: 'none' }} title="PDF Preview" scrolling="no" />
          </div>
        </div>
      </div>
    );
  };

  const deleteQuotation = async (quotationId) => {
    if (window.confirm('Are you sure you want to delete this quotation? This action cannot be undone.')) {
      const quotationToDelete = savedQuotations.find(item => item.id === quotationId);

      try {
        const response = await fetch('/api/delete-quotation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: quotationMode, id: quotationId })
        });
        const result = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.error || `Server returned ${response.status}`);
        }

        setSavedQuotations(result.data);
        cacheQuotations(savedStorageKey, result.data);
        setStorageError('');
      } catch (error) {
        console.error('Failed to delete quotation from server', error);
        setStorageError('This bill could not be deleted from the server. Please try again when the connection is restored.');
        return;
      }

      if (selectedQuotationId === quotationId) setSelectedQuotationId(null);

      // Revert the sequence number if deleting the most recently generated quotation/invoice
      const match = String(quotationId).match(/^(QT|PI)-\d+-(\d+)$/);
      if (match) {
        const isProforma = match[1] === 'PI';
        const currentNumber = Number(match[2]);
        const storageKey = isProforma ? 'proformaNextNumber' : 'quotationNextNumber';
        const nextNumber = Number(localStorage.getItem(storageKey));
        if (currentNumber === nextNumber - 1) {
          localStorage.setItem(storageKey, String(currentNumber));
        }
      }

      // Move generated PDF to 'Deleted Files' if it exists
      if (quotationToDelete) {
        const qMode = quotationToDelete.quotationMode || quotationMode;
        const filename = getPdfFilename(qMode, quotationToDelete.details)
          .replace(/[<>:"/\\|?*]+/g, '')
          .replace(/\s+/g, ' ')
          .trim() + '.pdf';

        fetch('/api/delete-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: qMode, filename })
        }).catch(err => console.error('Failed to move deleted PDF', err));
      }
    }
  };

  const handleDoneClick = async () => {
    try {
      await saveQuotation();
      setIsDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Failed to save quotation to server', error);
      setStorageError(`This bill could not be saved to the server: ${error.message}`);
    }
  };

  const handleEditClick = () => setIsDone(false);

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    const filename = getPdfFilename(quotationMode, details)
      .replace(/[<>:"/\\|?*]+/g, '')
      .replace(/\s+/g, ' ')
      .trim() + '.pdf';

    await downloadQuotationPDF('quotation-document', filename, quotationMode);

    setIsDownloading(false);
  };

  const handleResetForm = (skipPrompt = false, targetMode = quotationMode) => {
    if (skipPrompt === true || window.confirm('Clear all fields and start fresh?')) {
      setCompany(getInitialCompany(targetMode));
      setDetails(getInitialDetails(targetMode));
      setServices(getInitialServices(targetMode).map((s, idx) => ({ ...s, id: Date.now() + idx })));
      setTeam([{ id: Date.now(), name: '', role: '' }]);
      setCurrency('₹');
      setPaidAmount('');
      setPackageTotal('');
      setTerms(getInitialTerms(targetMode));
      setServicesMode('detailed');
      setVisibility({
        logo: true, companyName: true, companyPhone: true, companyEmail: true, companyAddress: true,
        clientEventSection: true,
        contact: true, invoiceDate: true,
        quoteTitle: true, clientName: true, clientEmail: true, clientAddress: true, clientState: true, clientZipCode: true, clientGstNo: true, quoteId: true, eventName: true, eventTiming: true,
        venue: true, taxRow: true, teamSection: true,
        termsSection: true, paymentTerms: true, bankDetails: true, priceCol: true,
        colDate: true, colEvent: true, colTiming: false, colServices: true, colTeam: true,
        paidAmount: true
      });
      setIsDone(false);
      return true;
    }
    return false;
  };

  const totalSavedCount = React.useMemo(() => {
    const uniquePdfs = folderPdfs.filter(pdf => {
      return !savedQuotations.some(q => {
        const qMode = q.quotationMode || quotationMode;
        const expected = getPdfFilename(qMode, q.details).replace(/[<>:"/\\|?*]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf';
        return expected === pdf.name;
      });
    });
    return savedQuotations.length + uniquePdfs.length;
  }, [savedQuotations, folderPdfs, quotationMode, details]);

  if (!quotationMode) {
    return (
      <main className="mode-landing">
        <div className="mode-landing-brand">
          <div className="brand-icon"><Building2 size={26} /></div>
          <div>
            <div className="brand-title">Blink Once Quotation Studio</div>
            <div className="brand-subtitle">Choose a document maker to get started</div>
          </div>
        </div>
        <div className="mode-landing-copy">
          <div className="eyebrow">BLINK ONCE DOCUMENT STUDIO</div>
          <h1>What are you creating today?</h1>
          <p>Choose a workspace built for the kind of work you are quoting.</p>
        </div>
        <div className="mode-options">
          <button className="mode-option mode-option-corporate" onClick={() => navigate('/corporate')}>
            <span className="mode-option-icon"><Building2 size={28} /></span>
            <span className="mode-option-content"><strong>Corporate Quotation Maker</strong><small>Executive proposals, services and client quotations</small></span>
            <span className="mode-option-arrow">→</span>
          </button>
          <button className="mode-option mode-option-proforma" onClick={() => navigate('/proforma')}>
            <span className="mode-option-icon"><FileText size={28} /></span>
            <span className="mode-option-content"><strong>Proforma Bill Maker</strong><small>GST-ready bills for products, services and advance payments</small></span>
            <span className="mode-option-arrow">→</span>
          </button>
          <button className="mode-option mode-option-wedding" onClick={() => navigate('/wedding')}>
            <span className="mode-option-icon"><span>♡</span></span>
            <span className="mode-option-content"><strong>Wedding Quotation Receipt Maker</strong><small>Elegant wedding invoices, events and payment receipts</small></span>
            <span className="mode-option-arrow">→</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* Top Application Header */}
      <header className="app-header">
        <div
          className="brand-container"
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer', transition: 'opacity 0.2s' }}
          onMouseOver={(e) => e.currentTarget.style.opacity = '0.8'}
          onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
          title="Return to Home Screen"
        >
          <div className="brand-icon">
            <Building2 size={20} />
          </div>
          <div>
            <div className="brand-title">Blink Once</div>
            <div className="brand-subtitle">
              {quotationMode === 'corporate' ? 'Corporate Quotation Maker' :
               quotationMode === 'proforma' ? 'Proforma Bill Maker' :
               quotationMode === 'wedding' ? 'Wedding Quotation Receipt Maker' : 'Quotation Maker'}
            </div>
          </div>
        </div>

        <nav className="app-nav" aria-label="Application navigation">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => {
              if (handleResetForm(true)) {
                setIsDone(false);
                setSelectedQuotationId(null);
                navigate(`/${quotationMode}`);
              }
            }}
          >
            <FileText size={15} /> {quotationMode === 'proforma' ? 'New Invoice' : 'New Quotation'}
          </button>
          <button className={`btn btn-sm ${activeView === 'saved' ? 'btn-primary' : 'btn-outline'}`} onClick={() => navigate(`/${quotationMode}/saved`)}>
            <Archive size={15} /> {quotationMode === 'proforma' ? 'Saved Invoices' : 'Saved Quotations'}
            <span className="nav-count">{totalSavedCount}</span>
          </button>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {activeView === 'maker' && (isDone ? (
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-outline btn-sm" onClick={handleEditClick}>
                <Edit3 size={15} /> Edit Details
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                <Printer size={15} /> Print
              </button>
              <button
                className="btn btn-success"
                onClick={handleDownloadPDF}
                disabled={isDownloading}
                style={{ padding: '0.6rem 1.25rem', fontSize: '0.9rem' }}
              >
                <Download size={18} />
                {isDownloading ? 'Generating PDF...' : 'Download Quotation (PDF)'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-outline btn-sm" onClick={handleResetForm} title="Reset to demo data">
                <RotateCcw size={14} /> Reset
              </button>
              <button className="btn btn-primary" onClick={handleDoneClick}>
                <CheckCircle2 size={18} /> Done & Generate
              </button>
            </div>
          ))}
        </div>
      </header>

      {storageError && (
        <div role="alert" style={{ background: '#fff1f2', color: '#9f1239', padding: '0.75rem 1.25rem', textAlign: 'center' }}>
          {storageError}
        </div>
      )}

      {/* Main Workspace Layout */}
      {activeView === 'saved' ? (
        <main className="saved-workspace">
          <div className="saved-heading">
            <div>
              <div className="eyebrow"><Archive size={14} /> QUOTATION LIBRARY</div>
              <h1>Saved Quotations</h1>
              <p>Open a quotation to review it or continue editing its details.</p>
            </div>
          </div>
          {savedQuotations.length === 0 && folderPdfs.length === 0 ? (
            <div className="glass-card empty-state"><Archive size={34} /><h2>No saved quotations yet</h2><p>Finalize a quotation to keep it here for later editing.</p></div>
          ) : (
            <div className="saved-layout">
              <div className="saved-list">
                {savedQuotations.map(quotation => (
                  <div className={`saved-item ${selectedQuotationId === quotation.id ? 'active' : ''}`} key={quotation.id}>
                    <button className="saved-item-main" onClick={() => setSelectedQuotationId(quotation.id)}>
                      <span className="saved-item-icon"><FileText size={18} /></span>
                      <span><strong>{quotation.details.clientName || 'Unnamed client'}</strong><small>{quotation.id} · {quotation.details.eventName || 'No event name'}</small></span>
                    </button>
                    <div className="saved-item-actions">
                      <button className="icon-btn" title="Download PDF" onClick={(e) => {
                        e.stopPropagation();
                        setSelectedQuotationId(quotation.id);
                        setTimeout(async () => {
                          setIsDownloading(true);
                          const qMode = quotation.quotationMode || quotationMode;
                          const filename = getPdfFilename(qMode, quotation.details).replace(/[<>:"/\\|?*]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf';
                          await downloadQuotationPDF('quotation-document', filename, qMode);
                          setIsDownloading(false);
                        }, 100);
                      }}><Download size={15} /></button>
                      <button className="icon-btn" title="Edit quotation" onClick={() => loadQuotation(quotation)}><Edit3 size={15} /></button>
                      <button className="icon-btn danger" title="Delete quotation" onClick={() => deleteQuotation(quotation.id)}><Trash2 size={15} /></button>
                    </div>
                  </div>
                ))}
                {folderPdfs.length > 0 && (
                  <>
                    {folderPdfs.map((pdf, idx) => {
                      const isMatched = savedQuotations.some(q => {
                        const qMode = q.quotationMode || quotationMode;
                        const expected = getPdfFilename(qMode, q.details).replace(/[<>:"/\\|?*]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf';
                        return expected === pdf.name;
                      });
                      if (isMatched) return null;

                      return (
                        <div className={`saved-item ${selectedQuotationId === pdf.name ? 'active' : ''}`} key={`pdf-${idx}`}>
                          <button className="saved-item-main" onClick={() => setSelectedQuotationId(pdf.name)}>
                            <span className="saved-item-icon" style={{ opacity: 0.5 }}><FileText size={18} /></span>
                            <span><strong>{pdf.name}</strong><small>External PDF file</small></span>
                          </button>
                          <div className="saved-item-actions">
                            <button className="icon-btn" title="Download PDF" onClick={(e) => {
                              e.stopPropagation();
                              const a = document.createElement('a');
                              a.href = pdf.path;
                              a.download = pdf.name;
                              a.click();
                            }}><Download size={15} /></button>
                            <button className="icon-btn" title="Cannot edit a raw PDF" disabled style={{ opacity: 0.3, cursor: 'not-allowed' }}><Edit3 size={15} /></button>
                            <button className="icon-btn danger" title="Delete PDF" onClick={() => deleteExternalPdf(pdf.name)}><Trash2 size={15} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
              <div className="saved-preview">
                {(() => {
                  const quotation = savedQuotations.find(item => item.id === selectedQuotationId);
                  if (quotation) return renderPreview(quotation);

                  const extPdf = folderPdfs.find(pdf => pdf.name === selectedQuotationId);
                  if (extPdf) {
                    return renderExternalPdfPreview(extPdf);
                  }

                  const defaultQuotation = savedQuotations[0];
                  if (defaultQuotation) return renderPreview(defaultQuotation);

                  const defaultExtPdf = folderPdfs[0];
                  if (defaultExtPdf) return renderExternalPdfPreview(defaultExtPdf);

                  return null;
                })()}
              </div>
            </div>
          )}
        </main>
      ) : <main className="main-wrapper">

        {/* Left Column: Form Editor */}
        {!isDone && (
          <div className="editor-section">
            <HeaderForm
              company={company}
              setCompany={setCompany}
              visibility={visibility}
              toggleVisibility={toggleVisibility}
              quotationMode={quotationMode}
              paidAmount={paidAmount}
            />
            <QuotationDetailsForm
              details={details}
              setDetails={setDetails}
              visibility={visibility}
              toggleVisibility={toggleVisibility}
              quotationMode={quotationMode}
            />
            <ServicesForm
              details={details}
              setDetails={setDetails}
              services={services}
              setServices={setServices}
              currency={currency}
              setCurrency={setCurrency}
              visibility={visibility}
              toggleVisibility={toggleVisibility}
              servicesMode={servicesMode}
              setServicesMode={setServicesMode}
              quotationMode={quotationMode}
              paidAmount={paidAmount}
              setPaidAmount={setPaidAmount}
              packageTotal={packageTotal}
              setPackageTotal={setPackageTotal}
            />
            {quotationMode === 'wedding' ? (
              <div className="glass-card">
                <div className="section-title">
                  <div className="section-title-left">
                    <ShieldCheck size={20} />
                    <span>4. Payment Details</span>
                  </div>
                </div>
                <div className="payment-details-grid">
                  <div>
                    <label className="form-label" htmlFor="wedding-package-total">Package Total ({currency})</label>
                    <div className="payment-input-wrap">
                      <span>{currency}</span>
                      <input
                        id="wedding-package-total"
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-input"
                        value={packageTotal}
                        onChange={(e) => setPackageTotal(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0))}
                        placeholder=""
                      />
                    </div>
                  </div>
                  <div>
                    <div className="vis-field-row" style={{ marginBottom: '0.35rem' }}>
                      <label className="form-label" htmlFor="wedding-advance-paid" style={{ marginBottom: 0 }}>Advance Paid ({currency})</label>
                      <button
                        type="button"
                        className={`vis-field-toggle ${visibility.paidAmount !== false ? 'on' : 'off'}`}
                        onClick={() => toggleVisibility('paidAmount')}
                        title={visibility.paidAmount !== false ? 'Hide "Advance Paid" on document' : 'Show "Advance Paid" on document'}
                      >
                        {visibility.paidAmount !== false ? <Eye size={11} /> : <EyeOff size={11} />}
                        {visibility.paidAmount !== false ? 'Visible' : 'Hidden'}
                      </button>
                    </div>
                    <div className="payment-input-wrap" style={{ opacity: visibility.paidAmount !== false ? 1 : 0.45, transition: 'opacity 0.2s' }}>
                      <span>{currency}</span>
                      <input
                        id="wedding-advance-paid"
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-input"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0))}
                        placeholder=""
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : quotationMode === 'corporate' ? (
              <TeamForm
                team={team}
                setTeam={setTeam}
                visibility={visibility}
                toggleVisibility={toggleVisibility}
              />
            ) : null}

            {/* 5. Terms & Conditions — not needed for Proforma */}
            {quotationMode !== 'proforma' && (
              <TermsForm
                terms={terms}
                setTerms={setTerms}
                visibility={visibility}
                toggleVisibility={toggleVisibility}
                quotationMode={quotationMode}
                defaultTerms={quotationMode === 'corporate' ? DEFAULT_CORPORATE_TERMS : DEFAULT_WEDDING_TERMS}
              />
            )}

            {/* Done Action Button */}
            <div className="glass-card" style={{ textAlign: 'center', background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.9))' }}>
              <div style={{ marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <ShieldCheck size={20} color="var(--accent-emerald)" style={{ display: 'inline', marginRight: '6px' }} />
                Review your client name, date, event timing, services, and team details above.
              </div>
              <button
                type="button"
                className="btn btn-success btn-lg"
                style={{ width: '100%', maxWidth: '400px' }}
                onClick={handleDoneClick}
              >
                <CheckCircle2 size={22} /> Done — Finalize & Generate PDF
              </button>
            </div>
          </div>
        )}

        {/* Right Column: Live Document Preview */}
        <div
          className="preview-section"
          style={{
            gridColumn: isDone ? '1 / -1' : 'auto',
            maxWidth: isDone ? '900px' : '100%',
            margin: isDone ? '0 auto' : '0'
          }}
        >
          {isDone && (
            <div className="glass-card" style={{ background: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.3)', padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <CheckCircle2 size={24} color="#10b981" />
                <div>
                  <div style={{ fontWeight: 700, color: '#f8fafc' }}>Quotation Finalized & Ready</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Click Download to save a clean PDF copy for your client.</div>
                </div>
              </div>
              <button className="btn btn-success btn-lg" onClick={handleDownloadPDF} disabled={isDownloading}>
                <Download size={20} /> {isDownloading ? 'Downloading...' : 'Download Quotation (PDF)'}
              </button>
            </div>
          )}

          {renderPreview()}
        </div>

      </main>}
    </div>
  );
}
