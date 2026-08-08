import React, { useState, useEffect, useRef } from 'react';
import { DatabaseState, ModuleKey, PrintDocumentData, Usuario } from '../types';
import { SedeConfig } from '../config/sedes';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  UserPlus,
  CheckCircle2,
  Printer,
  AlertCircle,
  X,
  CreditCard,
  DollarSign,
  FileText,
  Bike,
  Package,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  RotateCcw,
  FileCheck,
  Receipt,
  Calendar,
  Filter,
  Eye,
  History,
  TrendingUp,
  User,
  Clock,
  Layers,
  ChevronRight,
  Check,
  FileSpreadsheet
} from 'lucide-react';

interface POSViewProps {
  db: DatabaseState;
  activeSede: SedeConfig;
  currentUser: Usuario | null;
  onAppendRow: (sheetName: string, rowData: any[]) => Promise<any>;
  onUpdateRow?: (sheetName: string, searchColIndex: number, searchValue: string, rowData: any[]) => Promise<any>;
  onPrintDocument: (doc: PrintDocumentData) => void;
  onNavigate: (module: ModuleKey) => void;
}

interface CartItem {
  id: string;
  type: 'moto' | 'repuesto';
  title: string;
  subTitle?: string;
  reference: string;
  price: number;
  quantity: number;
  chasis?: string;
  motor?: string;
  color?: string;
  maxStock: number;
  rawRecord?: any;
}

// Unified Operation Interface
export interface UnifiedOperation {
  id: string;
  type: 'PREVENTA' | 'ACTA' | 'REPUESTOS' | 'DEVOLUCION';
  date: string;
  clientDoc: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  description: string;
  amount: number;
  paidAmount: number;
  balance: number;
  status: string;
  advisor: string;
  sede: string;
  chasis?: string;
  motor?: string;
  color?: string;
  model?: string;
  vehicleName?: string;
  rawRecord: any;
  sheetName: string;
  searchColIndex: number;
  searchValue: string;
}

export const POSView: React.FC<POSViewProps> = ({
  db,
  activeSede,
  currentUser,
  onAppendRow,
  onUpdateRow,
  onPrintDocument,
  onNavigate
}) => {
  // Main View Mode: Terminal de Facturación Directa OR Centro Operativo Comercial
  const [viewMode, setViewMode] = useState<'terminal' | 'operations'>('operations');
  
  // Category tab in Operations mode
  const [opCategory, setOpCategory] = useState<'ALL' | 'PREVENTAS' | 'ACTAS' | 'REPUESTOS' | 'DEVOLUCIONES'>('ALL');

  // Search & Filter state
  const [globalSearch, setGlobalSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [advisorFilter, setAdvisorFilter] = useState('ALL');
  const [sedeFilter, setSedeFilter] = useState('ALL');

  // Terminal Mode State (Products & Shopping Cart)
  const [activeCatalogCategory, setActiveCatalogCategory] = useState<'all' | 'motos' | 'repuestos'>('all');
  const [terminalSearch, setTerminalSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<any | null>(null);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  
  // New Client Form
  const [newClientData, setNewClientData] = useState({
    cedula: '',
    nombres: '',
    apellidos: '',
    celular: '',
    correo: '',
    direccion: ''
  });

  // Discounts & Payment
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Financiación' | 'Mixto'>('Efectivo');
  const [mixedEfectivo, setMixedEfectivo] = useState<number>(0);
  const [mixedBancos, setMixedBancos] = useState<number>(0);
  const [finCuotaInicial, setFinCuotaInicial] = useState<number>(0);
  const [finNumeroCuotas, setFinNumeroCuotas] = useState<number>(12);

  // Modals & Active Operation Details
  const [selectedOpDetail, setSelectedOpDetail] = useState<UnifiedOperation | null>(null);
  const [activeClientModalDoc, setActiveClientModalDoc] = useState<string | null>(null);
  const [returnWizardOp, setReturnWizardOp] = useState<UnifiedOperation | null>(null);
  const [continueWizardOp, setContinueWizardOp] = useState<UnifiedOperation | null>(null);
  const [receiptsModalOp, setReceiptsModalOp] = useState<UnifiedOperation | null>(null);
  const [auditModalOp, setAuditModalOp] = useState<UnifiedOperation | null>(null);

  // Return Wizard Form State
  const [returnForm, setReturnForm] = useState({
    mode: 'FULL' as 'FULL' | 'PARTIAL',
    amount: 0,
    motivo: '',
    metodo: 'Efectivo',
    autorizo: currentUser?.nombre_completo || currentUser?.usuario || 'ADMINISTRACIÓN',
    observaciones: ''
  });

  // Continue Lifecycle Form State (e.g. Assigning bike or creating Acta)
  const [assignMotoChasis, setAssignMotoChasis] = useState('');
  const [actaExtraForm, setActaExtraForm] = useState({
    declaranteDian: 'NO',
    accesorioPrincipal: 'CASCO REGLAMENTARIO',
    valorAccesorios: 0,
    titularDocumentos: ''
  });

  // Receipt Abono Form State
  const [reciboAbonoForm, setReciboAbonoForm] = useState({
    monto: 0,
    concepto: '',
    metodo: 'Efectivo'
  });

  // Process status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedSale, setCompletedSale] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // 7-STEP MOTORCYCLE SALES WIZARD STATE
  const [showMotoSalesWizard, setShowMotoSalesWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [wizardSearchMoto, setWizardSearchMoto] = useState('');
  const [wizardSelectedMoto, setWizardSelectedMoto] = useState<any | null>(null);
  const [wizardCustomMoto, setWizardCustomMoto] = useState({
    motocicleta: '',
    modelo: '2026',
    color: '',
    chasis: '',
    motor: '',
    cilindraje: '125 CC',
    precio: 0
  });
  const [wizardActa, setWizardActa] = useState({
    consecutivo: `ACT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    fecha: new Date().toISOString().split('T')[0]
  });
  const [wizardClientSearch, setWizardClientSearch] = useState('');
  const [wizardClient, setWizardClient] = useState<any | null>(null);
  const [showWizardCreateClient, setShowWizardCreateClient] = useState(false);
  const [wizardNewClient, setWizardNewClient] = useState({
    tipo_documento: 'CÉDULA',
    numero_documento: '',
    nombres: '',
    apellidos: '',
    celular: '',
    correo: '',
    direccion: '',
    ciudad: activeSede.nombre
  });
  const [wizardDeclarante, setWizardDeclarante] = useState({
    aplica: false,
    tipoDoc: 'CÉDULA',
    documento: '',
    nombres: '',
    apellidos: '',
    correo: '',
    telefono: ''
  });
  const [wizardAppliedPreventa, setWizardAppliedPreventa] = useState<any | null>(null);
  const [wizardPayments, setWizardPayments] = useState({
    efectivo: 0,
    efectivoRecibido: 0,
    banco: 0,
    bancoMetodo: 'BANCO / BANCAMÍA / BILLETERA',
    bancoRef: '',
    desembolso: 0,
    desembolsoEntidad: 'FINANCIERA'
  });
  const [wizardAccessories, setWizardAccessories] = useState<Array<{
    id: string;
    referencia: string;
    descripcion: string;
    precio: number;
    isIncluded: boolean;
  }>>([]);
  const [wizardAccSearch, setWizardAccSearch] = useState('');
  const [wizardExtraProducts, setWizardExtraProducts] = useState<Array<{
    id: string;
    referencia: string;
    descripcion: string;
    precio: number;
    cantidad: number;
  }>>([]);
  const [wizardPapeleria, setWizardPapeleria] = useState({
    rangoPlaca: 'EN TRÁMITE',
    transito: 'SECRETARÍA DE TRÁNSITO LOCAL',
    titularDocumentos: '',
    notas: 'Documentación lista para trámite'
  });

  const resetWizardState = () => {
    setWizardStep(1);
    setWizardSelectedMoto(null);
    setWizardCustomMoto({ motocicleta: '', modelo: '2026', color: '', chasis: '', motor: '', cilindraje: '125 CC', precio: 0 });
    setWizardActa({ consecutivo: `ACT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`, fecha: new Date().toISOString().split('T')[0] });
    setWizardClient(null);
    setWizardClientSearch('');
    setShowWizardCreateClient(false);
    setWizardDeclarante({ aplica: false, tipoDoc: 'CÉDULA', documento: '', nombres: '', apellidos: '', correo: '', telefono: '' });
    setWizardAppliedPreventa(null);
    setWizardPayments({ efectivo: 0, efectivoRecibido: 0, banco: 0, bancoMetodo: 'BANCO / BANCAMÍA / BILLETERA', bancoRef: '', desembolso: 0, desembolsoEntidad: 'FINANCIERA' });
    setWizardAccessories([]);
    setWizardExtraProducts([]);
    setWizardPapeleria({ rangoPlaca: 'EN TRÁMITE', transito: 'SECRETARÍA DE TRÁNSITO LOCAL', titularDocumentos: '', notas: 'Documentación lista para trámite' });
  };

  // Keyboard focus refs
  const searchInputRef = useRef<HTMLInputElement>(null);
  const clientInputRef = useRef<HTMLInputElement>(null);

  const isAdminOrAdvisor = currentUser?.rol === 'Administrador' || currentUser?.rol === 'Vendedor' || currentUser?.rol === 'Asesor';

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        if (viewMode === 'terminal') searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (viewMode === 'terminal') clientInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setErrorMessage(null);
        setSelectedOpDetail(null);
        setActiveClientModalDoc(null);
        setReturnWizardOp(null);
        setContinueWizardOp(null);
        setReceiptsModalOp(null);
        setAuditModalOp(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode]);

  // AUTO DISMISS MESSAGES
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // =========================================================================
  // 1. CONSTRUCT UNIFIED OPERATIONS LIST FROM ALL 4 SOURCES
  // =========================================================================
  const allOperations: UnifiedOperation[] = [];

  // Source A: PREVENTAS
  (db.preventas || []).forEach((p, idx) => {
    const totalVal = typeof p.precio_moto === 'number' ? p.precio_moto : parseFloat(String(p.precio_moto || '0').replace(/[^0-9.]/g, '')) || 0;
    const paidVal = typeof p.total_abono === 'number' ? p.total_abono : parseFloat(String(p.total_abono || '0').replace(/[^0-9.]/g, '')) || 0;
    const debtVal = typeof p.deuda === 'number' ? p.deuda : parseFloat(String(p.deuda || '0').replace(/[^0-9.]/g, '')) || Math.max(0, totalVal - paidVal);

    allOperations.push({
      id: p.id_del_encargo || `PV-${1000 + idx}`,
      type: 'PREVENTA',
      date: p.fecha_de_inicio || new Date().toISOString().split('T')[0],
      clientDoc: (p.cedula || '').trim(),
      clientName: `${p.nombre || ''} ${p.apellido || ''}`.trim() || 'Cliente Preventa',
      clientPhone: p.telefono || '',
      clientEmail: p.correo || '',
      description: `Preventa: ${p.modelo || 'Motocicleta'} (${p.color || 'Sin color'}) - Forma: ${p.forma_de_pago || 'Contado'}`,
      amount: totalVal,
      paidAmount: paidVal,
      balance: debtVal,
      status: p.estado || 'ACTIVA',
      advisor: 'Asesor Comercial',
      sede: activeSede.nombre,
      model: p.modelo,
      color: p.color,
      vehicleName: p.modelo,
      rawRecord: p,
      sheetName: 'PREVENTAS',
      searchColIndex: 1, // id_del_encargo
      searchValue: p.id_del_encargo || ''
    });
  });

  // Source B: DATOS ACTAS
  (db.actas || []).forEach((a, idx) => {
    const totalVal = typeof a.valor_moto === 'number' ? a.valor_moto : parseFloat(String(a.valor_moto || '0').replace(/[^0-9.]/g, '')) || 0;
    const paidVal = typeof a.total_recibido === 'number' ? a.total_recibido : parseFloat(String(a.total_recibido || '0').replace(/[^0-9.]/g, '')) || 0;
    const debtVal = typeof a.deuda_actual === 'number' ? a.deuda_actual : parseFloat(String(a.deuda_actual || '0').replace(/[^0-9.]/g, '')) || Math.max(0, totalVal - paidVal);

    allOperations.push({
      id: a.acta || `ACT-${2000 + idx}`,
      type: 'ACTA',
      date: a.fecha || new Date().toISOString().split('T')[0],
      clientDoc: (a.documento || '').trim(),
      clientName: `${a.nombres || ''} ${a.apellidos || ''}`.trim() || 'Cliente Acta',
      clientPhone: a.telefono || '',
      clientEmail: a.correo || '',
      description: `Acta: ${a.moto || 'Moto'} ${a.modelo || ''} - VIN: ${a.chasis || 'S/N'} - Motor: ${a.motor || 'S/N'}`,
      amount: totalVal,
      paidAmount: paidVal,
      balance: debtVal,
      status: a.estado || 'EN PROCESO',
      advisor: a.consultora || 'Asesor Comercial',
      sede: activeSede.nombre,
      chasis: a.chasis,
      motor: a.motor,
      color: a.color,
      model: a.modelo,
      vehicleName: a.moto,
      rawRecord: a,
      sheetName: 'DATOS ACTAS',
      searchColIndex: 1, // acta
      searchValue: a.acta || ''
    });
  });

  // Source C: SALIDA DE REPUESTOS
  (db.salida_de_repuestos || []).forEach((r, idx) => {
    const totalVal = typeof r.precio_venta === 'number' ? r.precio_venta : parseFloat(String(r.precio_venta || '0').replace(/[^0-9.]/g, '')) || 0;
    const qty = typeof r.cantidad === 'number' ? r.cantidad : parseInt(String(r.cantidad || '1')) || 1;
    const amount = totalVal * qty;

    allOperations.push({
      id: r.ticket_salida || `REP-${3000 + idx}`,
      type: 'REPUESTOS',
      date: r.fecha || new Date().toISOString().split('T')[0],
      clientDoc: (r.numero_documento || 'MOSTRADOR').trim(),
      clientName: r.cliente || 'Venta Mostrador',
      clientPhone: r.telefono || '',
      clientEmail: '',
      description: `Repuesto: ${r.producto || 'Producto'} (Ref: ${r.referencia || 'N/A'}) x${qty} u.`,
      amount: amount,
      paidAmount: amount,
      balance: 0,
      status: r.estado || 'FINALIZADA',
      advisor: r.asesor || 'Mostrador',
      sede: r.sede || activeSede.nombre,
      rawRecord: r,
      sheetName: 'SALIDA DE REPUESTOS',
      searchColIndex: 0, // ticket_salida or fecha
      searchValue: r.ticket_salida || r.fecha || ''
    });
  });

  // Source D: DEVOLUCIONES
  (db.devoluciones || []).forEach((d, idx) => {
    const amount = typeof d.monto === 'number' ? d.monto : parseFloat(String(d.monto || '0').replace(/[^0-9.]/g, '')) || 0;

    allOperations.push({
      id: `DEV-${4000 + idx}`,
      type: 'DEVOLUCION',
      date: d.fecha_devolucion || new Date().toISOString().split('T')[0],
      clientDoc: (d.numero_documento || '').trim(),
      clientName: `${d.nombres || ''} ${d.apellidos || ''}`.trim() || 'Cliente Devolución',
      clientPhone: d.telefono || '',
      clientEmail: d.correo || '',
      description: `Devolución de ${d.modulo_origen || 'Operación'} - Motivo: ${d.motivo || 'Solicitud cliente'}`,
      amount: amount,
      paidAmount: 0,
      balance: 0,
      status: d.estado || 'PROCESADA',
      advisor: d.autorizo || 'Administración',
      sede: d.sede || activeSede.nombre,
      rawRecord: d,
      sheetName: 'DEVOLUCIONES',
      searchColIndex: 0,
      searchValue: d.fecha_devolucion || ''
    });
  });

  // Sort operations by date descending
  allOperations.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Unique Advisors for filter
  const advisorOptions = Array.from(new Set(allOperations.map(o => o.advisor).filter(Boolean)));

  // Filter Operations List
  const filteredOperations = allOperations.filter(op => {
    // Category Filter
    if (opCategory !== 'ALL' && op.type !== opCategory) return false;

    // Search term filter
    if (globalSearch.trim()) {
      const term = globalSearch.toLowerCase().trim();
      const matchSearch =
        op.id.toLowerCase().includes(term) ||
        op.clientDoc.toLowerCase().includes(term) ||
        op.clientName.toLowerCase().includes(term) ||
        op.description.toLowerCase().includes(term) ||
        (op.chasis && op.chasis.toLowerCase().includes(term)) ||
        (op.motor && op.motor.toLowerCase().includes(term)) ||
        (op.vehicleName && op.vehicleName.toLowerCase().includes(term));
      if (!matchSearch) return false;
    }

    // Status filter
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'ACTIVAS' && !['ACTIVA', 'PENDIENTE', 'EN ESPERA', 'DOCUMENTACIÓN PENDIENTE'].includes(op.status.toUpperCase())) return false;
      if (statusFilter === 'FINALIZADAS' && !['FINALIZADA', 'ENTREGADO', 'ENTREGADA', 'PAGADO'].includes(op.status.toUpperCase())) return false;
      if (statusFilter === 'DEVUELTAS' && !['DEVUELTA', 'DEVOLUCIÓN PARCIAL', 'CANCELADA', 'PROCESADA'].includes(op.status.toUpperCase())) return false;
    }

    // Advisor filter
    if (advisorFilter !== 'ALL' && op.advisor !== advisorFilter) return false;

    // Date preset filter
    if (dateFilter === 'TODAY') {
      const today = new Date().toISOString().split('T')[0];
      if (op.date !== today) return false;
    } else if (startDate && endDate) {
      if (op.date < startDate || op.date > endDate) return false;
    }

    return true;
  });

  // KPI Metrics Calculation
  const preventasActivas = allOperations.filter(o => o.type === 'PREVENTA' && ['ACTIVA', 'PENDIENTE'].includes(o.status.toUpperCase()));
  const totalPreventasActivasVal = preventasActivas.reduce((acc, curr) => acc + curr.amount, 0);

  const actasEnProceso = allOperations.filter(o => o.type === 'ACTA' && !['ENTREGADO', 'ENTREGADA', 'CANCELADO'].includes(o.status.toUpperCase()));
  const totalActasVal = actasEnProceso.reduce((acc, curr) => acc + curr.amount, 0);

  const repuestosSales = allOperations.filter(o => o.type === 'REPUESTOS');
  const totalRepuestosVal = repuestosSales.reduce((acc, curr) => acc + curr.amount, 0);

  const devolucionesList = allOperations.filter(o => o.type === 'DEVOLUCION');
  const totalDevolucionesVal = devolucionesList.reduce((acc, curr) => acc + curr.amount, 0);

  const totalCollectedRecibos = (db.recibos || []).reduce((acc, r) => acc + (typeof r.entrada === 'number' ? r.entrada : parseFloat(String(r.entrada || '0').replace(/[^0-9.]/g, '')) || 0), 0);

  // =========================================================================
  // 2. TERMINAL POS DIRECT BILLING LOGIC
  // =========================================================================
  const availableMotos = (db.motos_en_sala || []).filter(m => (m.vendida || '').toUpperCase() !== 'SI');
  const availableRepuestos = db.llegada_de_repuestos || [];

  const filteredMotosTerminal = availableMotos.filter(m => {
    if (activeCatalogCategory === 'repuestos') return false;
    const term = terminalSearch.toLowerCase().trim();
    if (!term) return true;
    return (
      (m.motocicleta || '').toLowerCase().includes(term) ||
      (m.numero_chasis || '').toLowerCase().includes(term) ||
      (m.numero_motor || '').toLowerCase().includes(term) ||
      (m.color || '').toLowerCase().includes(term) ||
      (m.modelo || '').toLowerCase().includes(term)
    );
  });

  const filteredRepuestosTerminal = availableRepuestos.filter(r => {
    if (activeCatalogCategory === 'motos') return false;
    const term = terminalSearch.toLowerCase().trim();
    if (!term) return true;
    return (
      (r.producto || '').toLowerCase().includes(term) ||
      (r.referencia || '').toLowerCase().includes(term)
    );
  });

  const matchedClients = clientSearch.trim().length > 1
    ? (db.perfil_clientes || []).filter(c => 
        (c.numero_documento || '').toLowerCase().includes(clientSearch.toLowerCase()) ||
        (c.nombres || '').toLowerCase().includes(clientSearch.toLowerCase()) ||
        (c.celular || '').toLowerCase().includes(clientSearch.toLowerCase())
      ).slice(0, 5)
    : [];

  const handleAddToCart = (item: CartItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        if (item.type === 'moto') return prev; // Bike is 1 unit only
        const newQty = Math.min(existing.quantity + 1, item.maxStock);
        return prev.map(i => i.id === item.id ? { ...i, quantity: newQty } : i);
      }
      return [...prev, item];
    });
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, Math.min(item.quantity + delta, item.maxStock));
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const handleRemoveFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const handleSelectClientMostrador = () => {
    setSelectedClient({
      numero_documento: '222222222',
      nombres: 'CLIENTE MOSTRADOR',
      apellidos: 'MOSTRADOR',
      celular: '3000000000',
      correo: 'mostrador@mundomotos.com',
      direccion: activeSede.nombre
    });
    setClientSearch('');
  };

  const handleCreateNewClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientData.cedula || !newClientData.nombres) return;

    const rowData = [
      'CÉDULA',
      newClientData.cedula,
      newClientData.nombres.toUpperCase(),
      newClientData.apellidos.toUpperCase(),
      newClientData.celular,
      '',
      newClientData.correo,
      newClientData.direccion.toUpperCase(),
      'CENTRO',
      activeSede.nombre,
      activeSede.departamento,
      new Date().toISOString().split('T')[0],
      'ACTIVO',
      0,
      0
    ];

    try {
      await onAppendRow('PERFIL CLIENTES', rowData);
      setSelectedClient({
        numero_documento: newClientData.cedula,
        nombres: newClientData.nombres.toUpperCase(),
        apellidos: newClientData.apellidos.toUpperCase(),
        celular: newClientData.celular,
        correo: newClientData.correo,
        direccion: newClientData.direccion.toUpperCase()
      });
      setShowNewClientModal(false);
      setNewClientData({ cedula: '', nombres: '', apellidos: '', celular: '', correo: '', direccion: '' });
      setSuccessMessage('¡Cliente registrado exitosamente!');
    } catch (err: any) {
      setErrorMessage('Error al registrar cliente: ' + err.message);
    }
  };

  // Subtotal & Discounts
  const rawSubtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const calculatedDiscount = discountType === 'amount'
    ? discountValue
    : Math.round((rawSubtotal * discountValue) / 100);
  const finalTotal = Math.max(0, rawSubtotal - calculatedDiscount);
  const isMixedValid = paymentMethod !== 'Mixto' || ((mixedEfectivo + mixedBancos) === finalTotal);

  // Confirm POS Sale
  const handleConfirmSale = async () => {
    if (cart.length === 0 || !selectedClient) return;
    if (paymentMethod === 'Mixto' && !isMixedValid) {
      setErrorMessage("En pago mixto, la suma de Efectivo + Banco debe ser exactamente igual al total.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0];
    const encargoId = `PV-${Date.now().toString().slice(-6)}`;
    const reciboId = `RC-${Date.now().toString().slice(-6)}`;

    const itemsSummary = cart.map(i => `${i.title} (x${i.quantity})`).join(', ');

    // PREVENTA Row
    const preventaRow = [
      dateStr,
      encargoId,
      cart[0]?.title || 'VARIOS REPUESTOS',
      cart[0]?.color || 'MULTICOLOR',
      cart[0]?.type === 'moto' ? 'MOTOCICLETA' : 'REPUESTOS',
      finalTotal,
      paymentMethod,
      reciboId,
      paymentMethod === 'Mixto' ? mixedEfectivo : (paymentMethod === 'Efectivo' ? finalTotal : 0),
      paymentMethod === 'Mixto' ? mixedBancos : (paymentMethod === 'Transferencia' ? finalTotal : 0),
      0,
      paymentMethod === 'Financiación' ? (finalTotal - finCuotaInicial) : 0,
      activeSede.nombre,
      finalTotal,
      selectedClient.numero_documento,
      selectedClient.nombres,
      selectedClient.apellidos || '',
      selectedClient.celular || '',
      selectedClient.correo || '',
      selectedClient.direccion || '',
      '',
      0,
      itemsSummary,
      paymentMethod === 'Financiación' ? (finalTotal - finCuotaInicial) : 0,
      'FINALIZADA'
    ];

    // RECIBO Row
    const reciboRow = [
      dateStr,
      reciboId,
      `${selectedClient.nombres} ${selectedClient.apellidos || ''}`.trim(),
      `VENTA POS: ${itemsSummary}`,
      finalTotal,
      0,
      `Vendido por ${currentUser?.usuario || 'SISTEMA'} en POS - ${activeSede.nombre}`
    ];

    try {
      await onAppendRow('PREVENTAS', preventaRow);
      await onAppendRow('RECIBOS', reciboRow);

      setCompletedSale({
        encargoId,
        reciboId,
        dateStr,
        timeStr,
        client: selectedClient,
        cart: [...cart],
        rawSubtotal,
        calculatedDiscount,
        finalTotal,
        paymentMethod,
        advisor: currentUser?.nombre_completo || currentUser?.usuario,
        sede: activeSede.nombre
      });

      setCart([]);
      setSelectedClient(null);
      setDiscountValue(0);
      setSuccessMessage('¡Venta facturada y sincronizada en Google Sheets correctamente!');
    } catch (err: any) {
      setErrorMessage("No fue posible registrar la venta: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================================================================
  // 2.5. 7-STEP MOTORCYCLE SALES WIZARD CONFIRMATION
  // =========================================================================
  const handleConfirmMotoWizardSale = async () => {
    if (!wizardClient) {
      setErrorMessage("Debe seleccionar o registrar un cliente en el Paso 3 antes de finalizar.");
      return;
    }
    const bikeTitle = wizardSelectedMoto ? wizardSelectedMoto.motocicleta : wizardCustomMoto.motocicleta;
    if (!bikeTitle) {
      setErrorMessage("Debe seleccionar o ingresar la motocicleta en el Paso 1.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const now = new Date();
    const dateStr = wizardActa.fecha || now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0];
    const actaId = wizardActa.consecutivo || `ACT-${Date.now().toString().slice(-6)}`;
    const reciboId = `RC-${Date.now().toString().slice(-6)}`;

    // Calculate totals
    const bikePrice = wizardSelectedMoto ? wizardSelectedMoto.precio : (parseFloat(String(wizardCustomMoto.precio)) || 0);
    const extraAccsCost = wizardAccessories.filter(a => !a.isIncluded).reduce((acc, a) => acc + a.precio, 0);
    const extraProdsCost = wizardExtraProducts.reduce((acc, p) => acc + (p.precio * p.cantidad), 0);
    const totalOperationValue = bikePrice + extraAccsCost + extraProdsCost;

    const preventaAbono = wizardAppliedPreventa ? wizardAppliedPreventa.total_abono : 0;
    const totalNewPaid = wizardPayments.efectivo + wizardPayments.banco + wizardPayments.desembolso;
    const totalTotalPaid = preventaAbono + totalNewPaid;
    const pendingBalance = Math.max(0, totalOperationValue - totalTotalPaid);
    const paymentStatus = pendingBalance <= 0 ? 'PAGADO' : 'PENDIENTE CON SALDO';

    // Build accessories & products strings
    const accsIncludedStr = wizardAccessories.map(a => `${a.descripcion} (${a.isIncluded ? 'INCLUIDO' : '$' + a.precio.toLocaleString()})`).join(', ');
    const prodsStr = wizardExtraProducts.map(p => `${p.descripcion} x${p.cantidad}`).join(', ');

    // Declarante string
    const declaranteStr = wizardDeclarante.aplica
      ? `${wizardDeclarante.nombres} ${wizardDeclarante.apellidos} (${wizardDeclarante.tipoDoc} ${wizardDeclarante.documento})`
      : 'NO';

    // 1. DATOS ACTAS Row
    const actaRow = [
      dateStr, // fecha
      actaId, // acta
      declaranteStr, // declarante_dian
      wizardClient.tipo_documento || 'CÉDULA', // tipo_documento
      wizardClient.numero_documento, // documento
      wizardClient.nombres, // nombres
      wizardClient.apellidos || '', // apellidos
      wizardClient.celular || wizardClient.telefono_principal || '', // telefono
      wizardClient.telefono_secundario || '', // telefono_2
      wizardClient.direccion || '', // direccion
      wizardClient.correo || '', // correo
      bikeTitle, // moto
      wizardSelectedMoto ? wizardSelectedMoto.color : wizardCustomMoto.color, // color
      wizardSelectedMoto ? wizardSelectedMoto.modelo : wizardCustomMoto.modelo, // modelo
      wizardSelectedMoto ? wizardSelectedMoto.numero_motor : wizardCustomMoto.motor, // motor
      wizardSelectedMoto ? wizardSelectedMoto.numero_chasis : wizardCustomMoto.chasis, // chasis
      wizardSelectedMoto ? wizardSelectedMoto.cilindraje : wizardCustomMoto.cilindraje, // cilindraje
      bikePrice, // valor_moto
      reciboId, // recibos
      wizardPayments.efectivo, // efectivo
      wizardPayments.banco, // transferencia
      wizardPayments.bancoMetodo, // plataforma_digital
      wizardPayments.desembolso, // desembolso
      currentUser?.nombre_completo || currentUser?.usuario || 'ASESOR', // consultora
      totalTotalPaid, // total_recibido
      'CASCO Y CHALECO REGLAMENTARIO', // accesorio_principal
      reciboId, // recibo_accesorio
      `${accsIncludedStr} | ${prodsStr}`, // accesorios_adicionales
      wizardAppliedPreventa ? `Preventa ID: ${wizardAppliedPreventa.id_del_encargo}` : '', // referencias
      extraAccsCost + extraProdsCost, // valor_accesorios
      extraAccsCost + extraProdsCost, // valor_recibido_accesorios
      wizardPapeleria.notas || 'COMPLETA', // papeleria
      wizardPapeleria.titularDocumentos || `${wizardClient.nombres} ${wizardClient.apellidos || ''}`.trim(), // titular_documentos
      wizardPapeleria.rangoPlaca || 'EN TRÁMITE', // rango
      paymentStatus, // estado
      pendingBalance // deuda_actual
    ];

    // 2. RECIBOS Row
    const reciboRow = [
      dateStr,
      reciboId,
      `${wizardClient.nombres} ${wizardClient.apellidos || ''}`.trim(),
      `VENTA DE MOTO: ${bikeTitle} (Acta ${actaId}) - ${wizardAppliedPreventa ? 'Preventa Aplicada $' + preventaAbono.toLocaleString() : ''}`,
      totalNewPaid,
      0,
      `Vendido por ${currentUser?.usuario || 'SISTEMA'} - Sede ${activeSede.nombre}`
    ];

    try {
      // Append to DATOS ACTAS
      await onAppendRow('DATOS ACTAS', actaRow);

      // Append to RECIBOS
      if (totalNewPaid > 0) {
        await onAppendRow('RECIBOS', reciboRow);
      }

      // Update Preventa status if pre-sale was applied
      if (wizardAppliedPreventa && onUpdateRow) {
        const updateCols = new Array(25).fill(null);
        updateCols[24] = 'FINALIZADA';
        await onUpdateRow('PREVENTAS', wizardAppliedPreventa.searchColIndex || 1, wizardAppliedPreventa.id_del_encargo, updateCols);
      }

      // Mark bike as vendida='SI' in MOTOS EN SALA if selected from room
      if (wizardSelectedMoto && wizardSelectedMoto.numero_chasis && onUpdateRow) {
        const updateCols = new Array(12).fill(null);
        updateCols[7] = 'SI';
        await onUpdateRow('MOTOS EN SALA', 1, wizardSelectedMoto.numero_chasis, updateCols);
      }

      // Register non-included extra accessories in SALIDA DE REPUESTOS
      for (const acc of wizardAccessories.filter(a => !a.isIncluded)) {
        const salidaRow = [
          dateStr,
          acc.referencia || 'ACC-MOTO',
          acc.descripcion,
          'ACCESORIOS MOTO',
          1,
          'VENTA MOTO',
          wizardPayments.efectivo > 0 ? acc.precio : 0,
          wizardPayments.banco > 0 ? acc.precio : 0,
          acc.precio,
          acc.precio
        ];
        await onAppendRow('SALIDA DE REPUESTOS', salidaRow);
      }

      // Audit Event
      const auditRow = [
        Date.now(),
        dateStr,
        timeStr,
        currentUser?.usuario || 'SISTEMA',
        currentUser?.rol || 'VENDEDOR',
        'POS UNIFICADO',
        'VENTA_MOTO_ACTA',
        'VERDE',
        'ACTA_ENTREGA',
        '',
        `Acta ${actaId}`,
        `Venta realizada por $${totalOperationValue.toLocaleString()} COP a ${wizardClient.nombres}`,
        'COMPLETADA'
      ];
      await onAppendRow('EVENTOS', auditRow);

      // Trigger Print Document
      onPrintDocument({
        type: 'acta',
        title: `ACTA DE ENTREGA DE VEHÍCULO ${actaId}`,
        subtitle: `Sede ${activeSede.nombre}`,
        record: {
          acta: actaId,
          fecha: dateStr,
          documento: wizardClient.numero_documento,
          nombres: wizardClient.nombres,
          apellidos: wizardClient.apellidos,
          telefono: wizardClient.celular,
          correo: wizardClient.correo,
          direccion: wizardClient.direccion,
          moto: bikeTitle,
          color: wizardSelectedMoto ? wizardSelectedMoto.color : wizardCustomMoto.color,
          modelo: wizardSelectedMoto ? wizardSelectedMoto.modelo : wizardCustomMoto.modelo,
          chasis: wizardSelectedMoto ? wizardSelectedMoto.numero_chasis : wizardCustomMoto.chasis,
          motor: wizardSelectedMoto ? wizardSelectedMoto.numero_motor : wizardCustomMoto.motor,
          valor_moto: bikePrice,
          total_recibido: totalTotalPaid,
          deuda_actual: pendingBalance,
          recibos: reciboId
        }
      });

      setSuccessMessage(`¡Venta de Motocicleta y Acta ${actaId} procesada y sincronizada correctamente!`);
      setShowMotoSalesWizard(false);
      resetWizardState();
    } catch (err: any) {
      setErrorMessage("Error al registrar la venta de la moto: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================================================================
  // 3. TRANSVERSAL RETURNS ENGINE (DEVOLUCIONES)
  // =========================================================================
  const handleExecuteReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnWizardOp || returnForm.amount <= 0) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const nowStr = new Date().toISOString().split('T')[0];
    const devId = `DEV-${Date.now().toString().slice(-6)}`;

    // Build DEVOLUCIONES row
    const devRow = [
      nowStr, // fecha_devolucion
      activeSede.nombre, // sede
      'SALA COMERCIAL', // sector
      returnWizardOp.type, // modulo_origen
      'CÉDULA', // tipo_documento
      returnWizardOp.clientDoc, // numero_documento
      returnWizardOp.clientName.split(' ')[0] || 'CLIENTE', // nombres
      returnWizardOp.clientName.split(' ').slice(1).join(' ') || '', // apellidos
      returnWizardOp.clientPhone, // telefono
      returnWizardOp.clientEmail, // correo
      returnForm.motivo || 'Devolución comercial autorizada', // motivo
      returnForm.amount, // monto
      returnForm.metodo, // metodo_devolucion
      'PROCESADA', // estado
      returnForm.autorizo, // autorizo
      `Operación original ID: ${returnWizardOp.id} - ${returnForm.observaciones}` // observaciones
    ];

    try {
      // 1. Append to DEVOLUCIONES sheet
      await onAppendRow('DEVOLUCIONES', devRow);

      // 2. Update original record status if update helper exists
      if (onUpdateRow) {
        const newStatus = returnForm.mode === 'FULL' ? 'DEVUELTA' : 'DEVOLUCIÓN PARCIAL';
        
        if (returnWizardOp.sheetName === 'PREVENTAS') {
          // Update status column in PREVENTAS
          const updateCols = new Array(25).fill(null);
          updateCols[24] = newStatus; // estado
          updateCols[20] = 'DEVOLUCIÓN'; // salida_dinero
          updateCols[21] = returnForm.amount; // valor_salida
          updateCols[22] = returnForm.motivo; // detalles_salida
          await onUpdateRow('PREVENTAS', returnWizardOp.searchColIndex, returnWizardOp.searchValue, updateCols);
        } else if (returnWizardOp.sheetName === 'DATOS ACTAS') {
          const updateCols = new Array(36).fill(null);
          updateCols[34] = newStatus; // estado
          await onUpdateRow('DATOS ACTAS', returnWizardOp.searchColIndex, returnWizardOp.searchValue, updateCols);
        }
      }

      setSuccessMessage(`¡Devolución ${devId} registrada exitosamente! Operación original actualizada sin borrar historia.`);
      setReturnWizardOp(null);
      setReturnForm({ mode: 'FULL', amount: 0, motivo: '', metodo: 'Efectivo', autorizo: currentUser?.nombre_completo || 'ADMIN', observaciones: '' });
    } catch (err: any) {
      setErrorMessage("Error al procesar la devolución: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================================================================
  // 4. LIFECYCLE ADVANCEMENT LOGIC (CONTINUAR OPERACIÓN)
  // =========================================================================
  const handleExecuteLifecycleAdvancement = async () => {
    if (!continueWizardOp) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const nowStr = new Date().toISOString().split('T')[0];

    try {
      if (continueWizardOp.type === 'PREVENTA') {
        // Step A: Convert Preventa into ACTA DE VENTA
        const actaId = `ACT-${Date.now().toString().slice(-6)}`;
        const selectedBike = availableMotos.find(m => m.numero_chasis === assignMotoChasis);

        const newActaRow = [
          nowStr, // fecha
          actaId, // acta
          actaExtraForm.declaranteDian, // declarante_dian
          'CÉDULA', // tipo_documento
          continueWizardOp.clientDoc, // documento
          continueWizardOp.clientName.split(' ')[0] || 'CLIENTE', // nombres
          continueWizardOp.clientName.split(' ').slice(1).join(' ') || '', // apellidos
          continueWizardOp.clientPhone, // telefono
          '', // telefono_2
          'DIRECCIÓN REGISTRADA', // direccion
          continueWizardOp.clientEmail, // correo
          selectedBike?.motocicleta || continueWizardOp.model || 'MOTOCICLETA', // moto
          selectedBike?.color || continueWizardOp.color || 'COLOR', // color
          selectedBike?.modelo || '2026', // modelo
          selectedBike?.numero_motor || 'PENDIENTE', // motor
          selectedBike?.numero_chasis || 'PENDIENTE', // chasis
          selectedBike?.cilindraje || '125-250 cc', // cilindraje
          continueWizardOp.amount, // valor_moto
          `RC-${Date.now().toString().slice(-6)}`, // recibos
          continueWizardOp.paidAmount, // efectivo
          0, // transferencia
          '', // plataforma_digital
          0, // desembolso
          currentUser?.nombre_completo || currentUser?.usuario, // consultora
          continueWizardOp.paidAmount, // total_recibido
          actaExtraForm.accesorioPrincipal, // accesorio_principal
          '', // recibo_accesorio
          '', // accesorios_adicionales
          '', // referencias
          actaExtraForm.valorAccesorios, // valor_accesorios
          0, // valor_recibido_accesorios
          'COMPLETA', // papeleria
          actaExtraForm.titularDocumentos || continueWizardOp.clientName, // titular_documentos
          'RANGO A', // rango
          'ACTA CREADA / PENDIENTE ENTREGA', // estado
          continueWizardOp.balance // deuda_actual
        ];

        await onAppendRow('DATOS ACTAS', newActaRow);

        // Update original Preventa status if updater available
        if (onUpdateRow) {
          const updateCols = new Array(25).fill(null);
          updateCols[24] = 'ACTA CREADA';
          await onUpdateRow('PREVENTAS', continueWizardOp.searchColIndex, continueWizardOp.searchValue, updateCols);
        }

        setSuccessMessage(`¡Acta de Venta ${actaId} creada exitosamente desde la Preventa ${continueWizardOp.id}!`);
      } else if (continueWizardOp.type === 'ACTA') {
        // Step B: Register Recibo / Abono for Acta
        const reciboId = `RC-${Date.now().toString().slice(-6)}`;
        const reciboRow = [
          nowStr,
          reciboId,
          continueWizardOp.clientName,
          `Abono/Pago a Acta ${continueWizardOp.id}: ${reciboAbonoForm.concepto || 'Abono cartera'}`,
          reciboAbonoForm.monto,
          0,
          `Abono registrado por ${currentUser?.usuario || 'SISTEMA'} en Sede ${activeSede.nombre}`
        ];

        await onAppendRow('RECIBOS', reciboRow);

        // Update debt in DATOS ACTAS if updater available
        if (onUpdateRow) {
          const newDebt = Math.max(0, continueWizardOp.balance - reciboAbonoForm.monto);
          const newPaid = continueWizardOp.paidAmount + reciboAbonoForm.monto;
          const updateCols = new Array(36).fill(null);
          updateCols[24] = newPaid; // total_recibido
          updateCols[35] = newDebt; // deuda_actual
          if (newDebt === 0) updateCols[34] = 'FINALIZADA / PAGADA';
          await onUpdateRow('DATOS ACTAS', continueWizardOp.searchColIndex, continueWizardOp.searchValue, updateCols);
        }

        setSuccessMessage(`¡Recibo ${reciboId} por $${reciboAbonoForm.monto.toLocaleString()} registrado correctamente!`);
      }

      setContinueWizardOp(null);
    } catch (err: any) {
      setErrorMessage("Error al avanzar lifecycle: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Status Badge Helper
  const renderStatusBadge = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s.includes('FINALIZAD') || s.includes('PAGAD') || s.includes('ENTREGAD')) {
      return (
        <span className="px-2.5 py-0.5 text-[10px] font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full uppercase flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" /> {status}
        </span>
      );
    }
    if (s.includes('DEVUELT') || s.includes('CANCELAD')) {
      return (
        <span className="px-2.5 py-0.5 text-[10px] font-extrabold bg-red-500/10 text-red-400 border border-red-500/30 rounded-full uppercase flex items-center gap-1">
          <RotateCcw className="w-3 h-3" /> {status}
        </span>
      );
    }
    if (s.includes('ACTA') || s.includes('MOTO')) {
      return (
        <span className="px-2.5 py-0.5 text-[10px] font-extrabold bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-full uppercase flex items-center gap-1">
          <Bike className="w-3 h-3" /> {status}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 text-[10px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-full uppercase flex items-center gap-1">
        <Clock className="w-3 h-3" /> {status}
      </span>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] bg-slate-950 text-slate-100 font-sans overflow-hidden rounded-2xl border border-slate-800 shadow-2xl">
      
      {/* 1. TOP HEADER & UNIFIED POS NAVIGATION */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 shadow-inner">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold text-white tracking-wide flex items-center gap-2">
                POS UNIFICADO <span className="text-emerald-400 font-mono text-xs">v3.0</span>
              </h1>
              <span className="px-2.5 py-0.5 text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full uppercase tracking-wider">
                Sede {activeSede.nombre}
              </span>
            </div>
            <p className="text-xs text-slate-400">Centro de Operaciones Comerciales: Preventas, Actas, Repuestos & Devoluciones</p>
          </div>
        </div>

        {/* View Mode Switcher Buttons */}
        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 flex-wrap">
          <button
            onClick={() => {
              setShowMotoSalesWizard(true);
              setWizardStep(1);
            }}
            className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-xs rounded-lg shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition"
          >
            <Bike className="w-4 h-4" />
            <span>🛵 VENTA DE MOTO (ASISTIDO)</span>
          </button>

          <button
            onClick={() => setViewMode('operations')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              viewMode === 'operations'
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>CENTRO OPERATIVO UNIFICADO</span>
          </button>

          <button
            onClick={() => setViewMode('terminal')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              viewMode === 'terminal'
                ? 'bg-indigo-500 text-slate-950 font-bold shadow-md shadow-indigo-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Package className="w-4 h-4 text-indigo-400" />
            <span>TERMINAL CAJA (COBRO DIRECTO)</span>
          </button>
        </div>
      </div>

      {/* Global Alerts */}
      {errorMessage && (
        <div className="bg-red-950/90 border-b border-red-800 px-4 py-2 text-xs text-red-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="font-medium">{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="p-1 hover:bg-red-900/50 rounded text-red-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-800 px-4 py-2 text-xs text-emerald-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="p-1 hover:bg-emerald-900/50 rounded text-emerald-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 1: CENTRO OPERATIVO UNIFICADO (PREVENTAS + ACTAS + REPUESTOS + DEVOLUCIONES) */}
      {/* ========================================================================= */}
      {viewMode === 'operations' && (
        <div className="flex-1 flex flex-col overflow-hidden bg-slate-950/60">
          
          {/* KPI Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 p-3 bg-slate-900/90 border-b border-slate-800">
            
            <div className="bg-slate-950 p-2.5 rounded-xl border border-amber-500/30">
              <div className="text-[10px] uppercase font-bold text-amber-400 flex items-center justify-between">
                <span>Preventas Activas</span>
                <Clock className="w-3.5 h-3.5" />
              </div>
              <div className="text-base font-extrabold text-white mt-1">{preventasActivas.length} u.</div>
              <div className="text-[10px] text-slate-400 font-mono">${totalPreventasActivasVal.toLocaleString()} COP</div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-blue-500/30">
              <div className="text-[10px] uppercase font-bold text-blue-400 flex items-center justify-between">
                <span>Actas en Proceso</span>
                <FileCheck className="w-3.5 h-3.5" />
              </div>
              <div className="text-base font-extrabold text-white mt-1">{actasEnProceso.length} u.</div>
              <div className="text-[10px] text-slate-400 font-mono">${totalActasVal.toLocaleString()} COP</div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-indigo-500/30">
              <div className="text-[10px] uppercase font-bold text-indigo-400 flex items-center justify-between">
                <span>Ventas Repuestos</span>
                <Package className="w-3.5 h-3.5" />
              </div>
              <div className="text-base font-extrabold text-white mt-1">{repuestosSales.length} regs</div>
              <div className="text-[10px] text-slate-400 font-mono">${totalRepuestosVal.toLocaleString()} COP</div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-emerald-500/30">
              <div className="text-[10px] uppercase font-bold text-emerald-400 flex items-center justify-between">
                <span>Recibos / Abonos</span>
                <Receipt className="w-3.5 h-3.5" />
              </div>
              <div className="text-base font-extrabold text-white mt-1">{db.recibos.length} recs</div>
              <div className="text-[10px] text-emerald-400 font-mono">${totalCollectedRecibos.toLocaleString()} COP</div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-red-500/30">
              <div className="text-[10px] uppercase font-bold text-red-400 flex items-center justify-between">
                <span>Devoluciones</span>
                <RotateCcw className="w-3.5 h-3.5" />
              </div>
              <div className="text-base font-extrabold text-white mt-1">{devolucionesList.length} dev</div>
              <div className="text-[10px] text-red-400 font-mono">${totalDevolucionesVal.toLocaleString()} COP</div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-purple-500/30">
              <div className="text-[10px] uppercase font-bold text-purple-400 flex items-center justify-between">
                <span>Entregas Pend.</span>
                <Bike className="w-3.5 h-3.5" />
              </div>
              <div className="text-base font-extrabold text-white mt-1">{actasEnProceso.length} motos</div>
              <div className="text-[10px] text-purple-300">Showroom / Tránsito</div>
            </div>

          </div>

          {/* Sub-Category Nav & Universal Filters Bar */}
          <div className="p-3 border-b border-slate-800 bg-slate-900/60 space-y-3">
            
            {/* Category Tabs */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setOpCategory('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    opCategory === 'ALL'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>⭐ TODAS ({allOperations.length})</span>
                </button>

                <button
                  onClick={() => setOpCategory('PREVENTAS')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    opCategory === 'PREVENTAS'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>PREVENTAS ({allOperations.filter(o => o.type === 'PREVENTA').length})</span>
                </button>

                <button
                  onClick={() => setOpCategory('ACTAS')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    opCategory === 'ACTAS'
                      ? 'bg-blue-500 text-slate-950 shadow-md shadow-blue-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>ACTAS DE VENTA ({allOperations.filter(o => o.type === 'ACTA').length})</span>
                </button>

                <button
                  onClick={() => setOpCategory('REPUESTOS')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    opCategory === 'REPUESTOS'
                      ? 'bg-indigo-500 text-slate-950 shadow-md shadow-indigo-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>REPUESTOS ({allOperations.filter(o => o.type === 'REPUESTOS').length})</span>
                </button>

                <button
                  onClick={() => setOpCategory('DEVOLUCIONES')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    opCategory === 'DEVOLUCIONES'
                      ? 'bg-red-500 text-slate-950 shadow-md shadow-red-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>DEVOLUCIONES ({allOperations.filter(o => o.type === 'DEVOLUCION').length})</span>
                </button>
              </div>

              {/* Action Trigger for New Return */}
              <button
                onClick={() => {
                  setReturnWizardOp(allOperations[0] || null);
                }}
                className="px-3 py-1.5 bg-red-950 hover:bg-red-900 border border-red-800 text-red-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                <span>+ NUEVA DEVOLUCIÓN</span>
              </button>
            </div>

            {/* Universal Search & Filters Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
              
              {/* Search Bar */}
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="🔎 Buscar por Cliente, Cédula, Encargo/Acta ID, VIN, Motor, Chasis o Referencia..."
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {globalSearch && (
                  <button onClick={() => setGlobalSearch('')} className="absolute right-3 top-2 text-slate-400 hover:text-white">
                    Limpiar
                  </button>
                )}
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white"
                >
                  <option value="ALL">Estado: Todos los estados</option>
                  <option value="ACTIVAS">Activas / Pendientes</option>
                  <option value="FINALIZADAS">Finalizadas / Pagadas</option>
                  <option value="DEVUELTAS">Devueltas / Canceladas</option>
                </select>
              </div>

              {/* Advisor Filter */}
              <div>
                <select
                  value={advisorFilter}
                  onChange={(e) => setAdvisorFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white"
                >
                  <option value="ALL">Asesor: Todos los asesores</option>
                  {advisorOptions.map((adv, idx) => (
                    <option key={idx} value={adv}>{adv}</option>
                  ))}
                </select>
              </div>

            </div>

          </div>

          {/* Operations Cards Grid / Historial Listing */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredOperations.length === 0 ? (
              <div className="p-12 text-center text-slate-500 bg-slate-900/30 rounded-2xl border border-slate-800 space-y-2">
                <Layers className="w-10 h-10 text-slate-700 mx-auto stroke-1" />
                <p className="text-sm font-semibold">No se encontraron operaciones registradas.</p>
                <p className="text-xs text-slate-600">Ajuste los filtros o registre una nueva operación comercial desde el Terminal POS.</p>
              </div>
            ) : (
              filteredOperations.map((op) => (
                <div
                  key={op.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 transition shadow-lg space-y-3"
                >
                  {/* Top Bar of Card */}
                  <div className="flex items-start justify-between gap-3 flex-wrap border-b border-slate-800/80 pb-2.5">
                    
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 text-xs font-black rounded-lg border ${
                        op.type === 'PREVENTA' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                        op.type === 'ACTA' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
                        op.type === 'REPUESTOS' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' :
                        'bg-red-500/10 text-red-400 border-red-500/30'
                      }`}>
                        {op.id}
                      </span>

                      <span className="text-xs font-bold text-slate-300">
                        {op.date}
                      </span>

                      <span className="text-xs text-slate-500">|</span>

                      <span className="text-xs text-slate-400">
                        Sede: <strong className="text-slate-200">{op.sede}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {renderStatusBadge(op.status)}

                      <span className="text-xs text-slate-400">
                        Asesor: <strong className="text-slate-200">{op.advisor}</strong>
                      </span>
                    </div>

                  </div>

                  {/* Body Content of Card */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    
                    {/* Client Column */}
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Cliente / Titular</div>
                      <div className="font-bold text-white text-sm flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{op.clientName}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        Doc: {op.clientDoc || 'N/A'} | Tel: {op.clientPhone || 'N/A'}
                      </div>
                    </div>

                    {/* Description & Vehicle Column */}
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Detalle Operativo</div>
                      <div className="text-slate-200 font-medium line-clamp-2">{op.description}</div>
                      {op.chasis && (
                        <div className="text-[10px] font-mono text-emerald-400/90 mt-1">
                          Chasis/VIN: {op.chasis} | Motor: {op.motor || 'S/N'}
                        </div>
                      )}
                    </div>

                    {/* Financial Summary Column */}
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 space-y-1 font-mono">
                      <div className="flex justify-between text-slate-400 text-[11px]">
                        <span>Valor Total:</span>
                        <strong className="text-white">${op.amount.toLocaleString()} COP</strong>
                      </div>
                      <div className="flex justify-between text-emerald-400 text-[11px]">
                        <span>Abonado / Recibido:</span>
                        <strong>${op.paidAmount.toLocaleString()} COP</strong>
                      </div>
                      {op.balance > 0 && (
                        <div className="flex justify-between text-amber-400 text-[11px] pt-1 border-t border-slate-800">
                          <span>Saldo Pendiente:</span>
                          <strong>${op.balance.toLocaleString()} COP</strong>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* UNIVERSAL ACTION BUTTONS BAR */}
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap text-xs">
                    
                    <div className="flex items-center gap-1.5 flex-wrap">
                      
                      {/* 1. FICHA OPERACIÓN */}
                      <button
                        onClick={() => setSelectedOpDetail(op)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 transition flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-400" />
                        <span>Abrir Ficha</span>
                      </button>

                      {/* 2. CONTINUAR LIFECYCLE */}
                      {['PREVENTA', 'ACTA'].includes(op.type) && !['FINALIZADA', 'DEVUELTA', 'CANCELADA'].includes(op.status.toUpperCase()) && (
                        <button
                          onClick={() => setContinueWizardOp(op)}
                          className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold rounded-xl border border-emerald-500/30 transition flex items-center gap-1"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>Continuar</span>
                        </button>
                      )}

                      {/* 3. PERFIL CLIENTE */}
                      <button
                        onClick={() => setActiveClientModalDoc(op.clientDoc)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 transition flex items-center gap-1"
                      >
                        <User className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Perfil Cliente</span>
                      </button>

                      {/* 4. VER RECIBOS */}
                      <button
                        onClick={() => setReceiptsModalOp(op)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 transition flex items-center gap-1"
                      >
                        <Receipt className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Ver Recibos</span>
                      </button>

                    </div>

                    <div className="flex items-center gap-1.5">
                      
                      {/* 5. IMPRIMIR */}
                      <button
                        onClick={() => {
                          onPrintDocument({
                            type: op.type === 'ACTA' ? 'acta' : 'recibo',
                            title: `DOCUMENTO COMERCIAL - ${op.id}`,
                            subtitle: `Sede ${op.sede} - Mundo Motos`,
                            record: {
                              numero_recibo: op.id,
                              fecha: op.date,
                              recibo_de_pertenencia: op.clientName,
                              concepto: op.description,
                              entrada: op.paidAmount || op.amount,
                              salida: 0,
                              estados_adicionales: `Estado: ${op.status} | Asesor: ${op.advisor}`
                            }
                          });
                        }}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 transition flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5 text-amber-400" />
                        <span>Imprimir</span>
                      </button>

                      {/* 6. DEVOLUCIÓN */}
                      {op.type !== 'DEVOLUCION' && !['DEVUELTA', 'CANCELADA'].includes(op.status.toUpperCase()) && (
                        <button
                          onClick={() => setReturnWizardOp(op)}
                          className="px-2.5 py-1.5 bg-red-950/60 hover:bg-red-900/80 text-red-300 font-bold rounded-xl border border-red-800 transition flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                          <span>Devolución</span>
                        </button>
                      )}

                      {/* 7. AUDITORÍA */}
                      <button
                        onClick={() => setAuditModalOp(op)}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl border border-slate-700 transition"
                        title="Ver Auditoría"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                      </button>

                    </div>

                  </div>

                </div>
              ))
            )}
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: TERMINAL DE FACTURACIÓN DIRECTA (POS COBRO EN CAJA) */}
      {/* ========================================================================= */}
      {viewMode === 'terminal' && (
        <div className="flex-1 flex overflow-hidden">
          
          {/* LEFT COLUMN: Catalog & Products */}
          <div className="flex-1 flex flex-col border-r border-slate-800/80 bg-slate-950/40 min-w-0">
            
            {/* Search & Category Filter Bar */}
            <div className="p-3 border-b border-slate-800 bg-slate-900/40 space-y-3">
              
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="🔍 (F2) Buscar moto por modelo, chasis, color o repuesto por referencia..."
                  value={terminalSearch}
                  onChange={(e) => setTerminalSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {terminalSearch && (
                  <button onClick={() => setTerminalSearch('')} className="absolute right-3 top-2.5 text-slate-400 hover:text-white text-xs">
                    Limpiar
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveCatalogCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeCatalogCategory === 'all'
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>⭐ Todos ({availableMotos.length + availableRepuestos.length})</span>
                </button>

                <button
                  onClick={() => setActiveCatalogCategory('motos')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    activeCatalogCategory === 'motos'
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Bike className="w-3.5 h-3.5" />
                  <span>Motos en Sala ({availableMotos.length})</span>
                </button>

                <button
                  onClick={() => setActiveCatalogCategory('repuestos')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    activeCatalogCategory === 'repuestos'
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Repuestos ({availableRepuestos.length})</span>
                </button>
              </div>

            </div>

            {/* Product Catalog Grid */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              
              {/* MOTOS SECTION */}
              {(activeCatalogCategory === 'all' || activeCatalogCategory === 'motos') && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                      <Bike className="w-4 h-4" /> Motocicletas en Vitrina Showroom
                    </h2>
                    <span className="text-xs text-slate-400">{filteredMotosTerminal.length} disponibles</span>
                  </div>

                  {filteredMotosTerminal.length === 0 ? (
                    <div className="p-6 text-center text-slate-500 bg-slate-900/30 rounded-xl border border-slate-800/50 text-xs">
                      No se encontraron motocicletas en esta categoría.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {filteredMotosTerminal.map((moto, idx) => {
                        const priceNum = typeof moto.precio === 'number' ? moto.precio : parseFloat(String(moto.precio || '0').replace(/[^0-9.]/g, '')) || 0;
                        const cartItem: CartItem = {
                          id: `moto-${moto.numero_chasis || idx}`,
                          type: 'moto',
                          title: moto.motocicleta || 'MOTOCICLETA HONDA / HERO',
                          subTitle: `${moto.modelo || ''} - ${moto.color || ''}`.trim(),
                          reference: moto.numero_chasis || `MOT-${idx}`,
                          price: priceNum,
                          quantity: 1,
                          chasis: moto.numero_chasis,
                          motor: moto.numero_motor,
                          color: moto.color,
                          maxStock: 1,
                          rawRecord: moto
                        };

                        const isInCart = cart.some(c => c.id === cartItem.id);

                        return (
                          <div
                            key={`m-${idx}`}
                            className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-3 flex flex-col justify-between transition group shadow-md"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded">
                                  {moto.cilindraje || '125-250 cc'}
                                </span>
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded uppercase">
                                  DISPONIBLE
                                </span>
                              </div>

                              <h3 className="font-bold text-sm text-white group-hover:text-emerald-400 transition line-clamp-1">
                                {moto.motocicleta || 'Motocicleta Comercial'}
                              </h3>
                              <p className="text-xs text-slate-400 mb-2">
                                Modelo: <strong className="text-slate-200">{moto.modelo || '2026'}</strong> | Color: <strong className="text-slate-200">{moto.color || 'N/A'}</strong>
                              </p>

                              <div className="bg-slate-950 p-2 rounded-lg text-[11px] space-y-0.5 text-slate-400 mb-3 border border-slate-800/80 font-mono">
                                <div>Chasis: <span className="text-slate-200">{moto.numero_chasis || 'S/N'}</span></div>
                                <div>Motor: <span className="text-slate-200">{moto.numero_motor || 'S/N'}</span></div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[10px] text-slate-400 block uppercase">Precio Venta</span>
                                <span className="text-sm font-extrabold text-emerald-400">
                                  ${priceNum > 0 ? priceNum.toLocaleString() : 'Consultar'} COP
                                </span>
                              </div>

                              <button
                                onClick={() => handleAddToCart(cartItem)}
                                disabled={isInCart}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                                  isInCart
                                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                                }`}
                              >
                                {isInCart ? (
                                  <span>En Carrito</span>
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Añadir</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* REPUESTOS SECTION */}
              {(activeCatalogCategory === 'all' || activeCatalogCategory === 'repuestos') && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 pt-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                      <Package className="w-4 h-4" /> Repuestos, Aceites & Accesorios
                    </h2>
                    <span className="text-xs text-slate-400">{filteredRepuestosTerminal.length} referencias</span>
                  </div>

                  {filteredRepuestosTerminal.length === 0 ? (
                    <div className="p-6 text-center text-slate-500 bg-slate-900/30 rounded-xl border border-slate-800/50 text-xs">
                      No se encontraron repuestos en esta categoría.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {filteredRepuestosTerminal.map((rep, idx) => {
                        const qty = typeof rep.cantidad === 'number' ? rep.cantidad : parseInt(String(rep.cantidad || '1')) || 1;
                        const priceNum = typeof rep.precio_venta === 'number' ? rep.precio_venta : parseFloat(String(rep.precio_venta || rep.precio || '0').replace(/[^0-9.]/g, '')) || 0;
                        
                        const cartItem: CartItem = {
                          id: `rep-${rep.referencia || idx}`,
                          type: 'repuesto',
                          title: rep.producto || 'REPUESTO MULTIMARCA',
                          subTitle: `Ref: ${rep.referencia || 'GENERICA'}`,
                          reference: rep.referencia || `REF-${idx}`,
                          price: priceNum,
                          quantity: 1,
                          maxStock: Math.max(1, qty),
                          rawRecord: rep
                        };

                        return (
                          <div
                            key={`r-${idx}`}
                            className="bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-xl p-3 flex flex-col justify-between transition group shadow-md"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="px-2 py-0.5 text-[10px] font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 rounded">
                                  Ref: {rep.referencia || 'N/A'}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  Stock: <strong className="text-slate-200">{qty}</strong> u.
                                </span>
                              </div>

                              <h3 className="font-bold text-xs text-white group-hover:text-indigo-300 transition line-clamp-2 my-1">
                                {rep.producto || 'Repuesto Original / Genérico'}
                              </h3>
                            </div>

                            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 mt-2">
                              <div>
                                <span className="text-[10px] text-slate-400 block uppercase">Precio</span>
                                <span className="text-xs font-bold text-emerald-400">
                                  ${priceNum > 0 ? priceNum.toLocaleString() : 'Consultar'} COP
                                </span>
                              </div>

                              <button
                                onClick={() => handleAddToCart(cartItem)}
                                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-md shadow-indigo-600/20"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Añadir</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>

          {/* RIGHT COLUMN: Shopping Cart, Client & Payment */}
          <div className="w-full lg:w-[420px] bg-slate-900 flex flex-col shrink-0 border-l border-slate-800">
            
            <div className="p-3 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Carrito de Compras</h2>
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-xs font-bold rounded-full">
                  {cart.reduce((a, b) => a + b.quantity, 0)} ítems
                </span>
              </div>

              {cart.length > 0 && (
                <button onClick={() => setCart([])} className="text-xs text-red-400 hover:text-red-300 underline">
                  Vaciar
                </button>
              )}
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-2">
                  <ShoppingCart className="w-12 h-12 text-slate-700 stroke-1" />
                  <p className="text-xs font-medium">El carrito está vacío.</p>
                  <p className="text-[11px] text-slate-600">Busque una motocicleta o repuesto a la izquierda y haga clic en 'Añadir'.</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {item.type === 'moto' ? <Bike className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <Package className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                        <h4 className="font-bold text-white truncate">{item.title}</h4>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{item.subTitle} | ${item.price.toLocaleString()} COP</p>
                      {item.chasis && <p className="text-[10px] text-slate-500 font-mono truncate">Chasis: {item.chasis}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.type === 'repuesto' && (
                        <div className="flex items-center border border-slate-700 rounded-lg overflow-hidden bg-slate-900">
                          <button onClick={() => handleUpdateQuantity(item.id, -1)} className="px-1.5 py-1 text-slate-300 hover:bg-slate-800">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold text-white">{item.quantity}</span>
                          <button onClick={() => handleUpdateQuantity(item.id, 1)} className="px-1.5 py-1 text-slate-300 hover:bg-slate-800">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <div className="text-right min-w-[70px]">
                        <span className="font-bold text-emerald-400 block">${(item.price * item.quantity).toLocaleString()}</span>
                      </div>

                      <button onClick={() => handleRemoveFromCart(item.id)} className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-950/40 rounded transition">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Client Selection Box */}
            <div className="p-3 border-t border-slate-800 bg-slate-950/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-blue-400" /> Cliente Comprador
                </span>

                <button onClick={() => setShowNewClientModal(true)} className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1">
                  <Plus className="w-3 h-3" /> Nuevo Cliente
                </button>
              </div>

              {selectedClient ? (
                <div className="bg-slate-900 border border-blue-500/40 p-2.5 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-white flex items-center gap-2">
                      <span>{selectedClient.nombres} {selectedClient.apellidos}</span>
                      <span className="px-1.5 py-0.2 bg-blue-500/20 text-blue-300 text-[10px] font-mono rounded">
                        C.C. {selectedClient.numero_documento}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Tel: {selectedClient.celular || 'S/N'} | {selectedClient.direccion || activeSede.nombre}
                    </div>
                  </div>

                  <button onClick={() => setSelectedClient(null)} className="text-xs text-slate-400 hover:text-white underline ml-2">
                    Cambiar
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 relative">
                  <div className="flex gap-1.5">
                    <input
                      ref={clientInputRef}
                      type="text"
                      placeholder="🔍 (F4) Cédula, nombre o teléfono..."
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button type="button" onClick={handleSelectClientMostrador} className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium rounded-xl border border-slate-700 shrink-0">
                      Mostrador
                    </button>
                  </div>

                  {matchedClients.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-20 overflow-hidden divide-y divide-slate-800 max-h-40 overflow-y-auto">
                      {matchedClients.map((c, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setSelectedClient(c);
                            setClientSearch('');
                          }}
                          className="w-full px-3 py-2 text-left hover:bg-slate-800 text-xs flex justify-between items-center transition"
                        >
                          <div>
                            <div className="font-bold text-white">{c.nombres} {c.apellidos}</div>
                            <div className="text-[10px] text-slate-400">Doc: {c.numero_documento} | Cel: {c.celular}</div>
                          </div>
                          <span className="text-[10px] text-emerald-400 font-semibold">Seleccionar</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Payment Controls & Totals */}
            <div className="p-3 border-t border-slate-800 bg-slate-900/80 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Método de Pago
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['Efectivo', 'Transferencia', 'Tarjeta', 'Financiación', 'Mixto'] as const).map((method) => (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition text-center ${
                        paymentMethod === method
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Discount Control */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                <span className="text-xs text-slate-400 font-medium">Descuento:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDiscountType(discountType === 'amount' ? 'percent' : 'amount')}
                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[10px] font-bold rounded"
                  >
                    {discountType === 'amount' ? '$ COP' : '%'}
                  </button>
                  <input
                    type="number"
                    disabled={!isAdminOrAdvisor}
                    value={discountValue || ''}
                    onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="w-20 px-2 py-1 bg-slate-950 border border-slate-700 rounded text-right text-xs text-white"
                  />
                </div>
              </div>

              {/* Totals Box */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1 font-mono">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Subtotal:</span>
                  <span>${rawSubtotal.toLocaleString()} COP</span>
                </div>
                {calculatedDiscount > 0 && (
                  <div className="flex justify-between text-xs text-amber-400">
                    <span>Descuento:</span>
                    <span>-${calculatedDiscount.toLocaleString()} COP</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-emerald-400 pt-1.5 border-t border-slate-800">
                  <span>TOTAL A PAGAR:</span>
                  <span>${finalTotal.toLocaleString()} COP</span>
                </div>
              </div>

              {/* Main Submit Button */}
              <button
                disabled={isSubmitting || cart.length === 0 || !selectedClient}
                onClick={handleConfirmSale}
                className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    <span>REGISTRANDO VENTA...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>CONFIRMAR Y FACTURAR VENTA</span>
                  </>
                )}
              </button>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: NEW CLIENT CREATION MODAL */}
      {/* ========================================================================= */}
      {showNewClientModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-400" /> Registrar Nuevo Cliente
              </h3>
              <button onClick={() => setShowNewClientModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewClient} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Cédula / Documento (*)</label>
                <input
                  type="text"
                  required
                  value={newClientData.cedula}
                  onChange={(e) => setNewClientData({ ...newClientData, cedula: e.target.value })}
                  placeholder="Ej: 1110555888"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Nombres (*)</label>
                  <input
                    type="text"
                    required
                    value={newClientData.nombres}
                    onChange={(e) => setNewClientData({ ...newClientData, nombres: e.target.value })}
                    placeholder="Ej: Carlos"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white uppercase"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Apellidos</label>
                  <input
                    type="text"
                    value={newClientData.apellidos}
                    onChange={(e) => setNewClientData({ ...newClientData, apellidos: e.target.value })}
                    placeholder="Ej: Rodríguez"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Celular</label>
                  <input
                    type="text"
                    value={newClientData.celular}
                    onChange={(e) => setNewClientData({ ...newClientData, celular: e.target.value })}
                    placeholder="3105559988"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Correo</label>
                  <input
                    type="email"
                    value={newClientData.correo}
                    onChange={(e) => setNewClientData({ ...newClientData, correo: e.target.value })}
                    placeholder="cliente@correo.com"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Dirección</label>
                <input
                  type="text"
                  value={newClientData.direccion}
                  onChange={(e) => setNewClientData({ ...newClientData, direccion: e.target.value })}
                  placeholder="Cra 5 # 20 - 40 Centro"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white uppercase"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewClientModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl">
                  Guardar & Seleccionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: OPERATION DETAIL & TIMELINE BREAKDOWN MODAL */}
      {/* ========================================================================= */}
      {selectedOpDetail && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-2xl shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 text-xs font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-lg">
                  {selectedOpDetail.id}
                </span>
                <h3 className="font-extrabold text-base text-white">Ficha de Operación Comercial</h3>
              </div>
              <button onClick={() => setSelectedOpDetail(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Details Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Tipo Operación</span>
                <strong className="text-white">{selectedOpDetail.type}</strong>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Fecha Registro</span>
                <strong className="text-slate-200">{selectedOpDetail.date}</strong>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Estado Actual</span>
                <div>{renderStatusBadge(selectedOpDetail.status)}</div>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Cliente</span>
                <strong className="text-white">{selectedOpDetail.clientName}</strong>
                <div className="text-[10px] text-slate-400 font-mono">CC: {selectedOpDetail.clientDoc}</div>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Asesor / Responsable</span>
                <strong className="text-slate-200">{selectedOpDetail.advisor}</strong>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Sede</span>
                <strong className="text-slate-200">{selectedOpDetail.sede}</strong>
              </div>
            </div>

            {/* Description & Vehicle Info */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs space-y-2">
              <div className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">Resumen de Contenido</div>
              <p className="text-slate-200 leading-relaxed">{selectedOpDetail.description}</p>
              {selectedOpDetail.chasis && (
                <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-emerald-400 font-mono">
                  <div>Chasis/VIN: <strong>{selectedOpDetail.chasis}</strong></div>
                  <div>Motor: <strong>{selectedOpDetail.motor || 'N/A'}</strong></div>
                </div>
              )}
            </div>

            {/* Operational Timeline */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-400" /> Línea de Tiempo de la Operación
              </h4>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{selectedOpDetail.date} - Operación {selectedOpDetail.id} registrada en el sistema.</span>
                </div>
                {selectedOpDetail.paidAmount > 0 && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>{selectedOpDetail.date} - Abono / Pago registrado por ${selectedOpDetail.paidAmount.toLocaleString()} COP.</span>
                  </div>
                )}
                {selectedOpDetail.chasis && (
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                    <Bike className="w-4 h-4 text-emerald-400" />
                    <span>Motocicleta asignada: Chasis {selectedOpDetail.chasis}.</span>
                  </div>
                )}
                {['DEVUELTA', 'DEVOLUCIÓN PARCIAL'].includes(selectedOpDetail.status.toUpperCase()) && (
                  <div className="flex items-center gap-2 text-red-400 font-semibold">
                    <RotateCcw className="w-4 h-4 text-red-400" />
                    <span>Proceso de Devolución aplicado a esta operación.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons inside modal */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  const doc = selectedOpDetail.clientDoc;
                  setSelectedOpDetail(null);
                  setActiveClientModalDoc(doc);
                }}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl"
              >
                Perfil Cliente 360
              </button>
              
              <button
                onClick={() => setSelectedOpDetail(null)}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl"
              >
                Cerrar Ficha
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: TRANSVERSAL RETURN WIZARD (DEVOLUCIONES) */}
      {/* ========================================================================= */}
      {returnWizardOp && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-red-500/40 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-red-500/20 text-red-400 rounded-xl">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white">Procesar Devolución Transversal</h3>
                  <p className="text-xs text-slate-400">Sin borrar historia: Se modifica el estado y se registra el evento</p>
                </div>
              </div>
              <button onClick={() => setReturnWizardOp(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteReturn} className="space-y-3 text-xs">
              
              {/* Target Operation Box */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Operación a Devolver:</span>
                  <strong className="text-red-400 font-mono">{returnWizardOp.id} ({returnWizardOp.type})</strong>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Cliente:</span>
                  <strong className="text-white">{returnWizardOp.clientName} (CC {returnWizardOp.clientDoc})</strong>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Monto Original:</span>
                  <strong className="text-slate-200">${returnWizardOp.amount.toLocaleString()} COP</strong>
                </div>
              </div>

              {/* Mode Selection */}
              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Alcance de Devolución</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReturnForm({ ...returnForm, mode: 'FULL', amount: returnWizardOp.amount });
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold text-center ${
                      returnForm.mode === 'FULL'
                        ? 'bg-red-500 text-slate-950 border-red-400'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    DEVOLVER TODO (100%)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReturnForm({ ...returnForm, mode: 'PARTIAL', amount: Math.round(returnWizardOp.amount / 2) });
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold text-center ${
                      returnForm.mode === 'PARTIAL'
                        ? 'bg-red-500 text-slate-950 border-red-400'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    DEVOLUCIÓN PARCIAL
                  </button>
                </div>
              </div>

              {/* Returned Amount */}
              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Monto a Devolver ($ COP)</label>
                <input
                  type="number"
                  required
                  value={returnForm.amount || ''}
                  onChange={(e) => setReturnForm({ ...returnForm, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold"
                />
              </div>

              {/* Reason & Method */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Método Reembolso</label>
                  <select
                    value={returnForm.metodo}
                    onChange={(e) => setReturnForm({ ...returnForm, metodo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                  >
                    <option value="Efectivo">Efectivo Caja</option>
                    <option value="Transferencia">Transferencia Bancaria</option>
                    <option value="Nota de Crédito">Nota de Crédito</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Autorizó (*)</label>
                  <input
                    type="text"
                    required
                    value={returnForm.autorizo}
                    onChange={(e) => setReturnForm({ ...returnForm, autorizo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Motivo de Devolución (*)</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Desistimiento por tiempo de entrega / Garantía repuesto"
                  value={returnForm.motivo}
                  onChange={(e) => setReturnForm({ ...returnForm, motivo: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setReturnWizardOp(null)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || returnForm.amount <= 0}
                  className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl shadow-lg shadow-red-600/30 flex items-center gap-2"
                >
                  {isSubmitting ? 'Procesando...' : 'Confirmar Devolución'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CONTINUE LIFECYCLE WIZARD */}
      {/* ========================================================================= */}
      {continueWizardOp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <ArrowRight className="w-5 h-5 text-emerald-400" /> Continuar Ciclo Comercial ({continueWizardOp.id})
              </h3>
              <button onClick={() => setContinueWizardOp(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              
              {continueWizardOp.type === 'PREVENTA' && (
                <>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                    <p className="text-slate-300 font-semibold">Convertir Preventa en Acta Oficial de Venta</p>
                    <p className="text-slate-400">Cliente: <strong className="text-white">{continueWizardOp.clientName}</strong></p>
                    <p className="text-slate-400">Modelo Solicitado: <strong className="text-emerald-400">{continueWizardOp.model || 'Moto Comercial'}</strong></p>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Asignar Motocicleta de Vitrina (Chasis / VIN)</label>
                    <select
                      value={assignMotoChasis}
                      onChange={(e) => setAssignMotoChasis(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                    >
                      <option value="">-- Seleccionar Chasis de Sala --</option>
                      {availableMotos.map((m, idx) => (
                        <option key={idx} value={m.numero_chasis}>
                          {m.motocicleta} | Chasis: {m.numero_chasis} | Color: {m.color}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 block mb-1 font-semibold">Titular Documentos</label>
                      <input
                        type="text"
                        value={actaExtraForm.titularDocumentos || continueWizardOp.clientName}
                        onChange={(e) => setActaExtraForm({ ...actaExtraForm, titularDocumentos: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1 font-semibold">Declarante DIAN</label>
                      <select
                        value={actaExtraForm.declaranteDian}
                        onChange={(e) => setActaExtraForm({ ...actaExtraForm, declaranteDian: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                      >
                        <option value="NO">NO</option>
                        <option value="SI">SI</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {continueWizardOp.type === 'ACTA' && (
                <>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                    <p className="text-slate-300 font-semibold">Registrar Abono / Pago a Acta {continueWizardOp.id}</p>
                    <p className="text-slate-400">Saldo Cartera Actual: <strong className="text-amber-400">${continueWizardOp.balance.toLocaleString()} COP</strong></p>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Monto Recibido ($ COP)</label>
                    <input
                      type="number"
                      required
                      value={reciboAbonoForm.monto || ''}
                      onChange={(e) => setReciboAbonoForm({ ...reciboAbonoForm, monto: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Concepto / Notas Abono</label>
                    <input
                      type="text"
                      placeholder="Ej: Pago de cuota inicial / Abono papelería"
                      value={reciboAbonoForm.concepto}
                      onChange={(e) => setReciboAbonoForm({ ...reciboAbonoForm, concepto: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                    />
                  </div>
                </>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setContinueWizardOp(null)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl">
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleExecuteLifecycleAdvancement}
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl flex items-center gap-2"
                >
                  {isSubmitting ? 'Procesando...' : 'Confirmar & Avanzar'}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: CLIENT 360 EMBEDDED MODAL */}
      {/* ========================================================================= */}
      {activeClientModalDoc && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-3xl shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-400" /> Perfil Comercial Cliente 360
              </h3>
              <button onClick={() => setActiveClientModalDoc(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Client Profile Data */}
            {(() => {
              const matchedOp = allOperations.filter(o => o.clientDoc === activeClientModalDoc);
              const firstOp = matchedOp[0];

              return (
                <div className="space-y-4 text-xs">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Nombre Cliente</span>
                      <strong className="text-white text-sm">{firstOp?.clientName || 'Cliente Registrado'}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Documento / CC</span>
                      <strong className="text-emerald-400 font-mono text-sm">{activeClientModalDoc}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Teléfono</span>
                      <strong className="text-slate-200">{firstOp?.clientPhone || 'N/A'}</strong>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">Historial Comercial Completo ({matchedOp.length} operaciones)</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {matchedOp.map((o, idx) => (
                        <div key={idx} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-bold text-white mr-2">#{o.id} ({o.type})</span>
                            <span className="text-slate-400">{o.date} - {o.description}</span>
                          </div>
                          <span className="font-mono text-emerald-400 font-bold">${o.amount.toLocaleString()} COP</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button onClick={() => setActiveClientModalDoc(null)} className="px-4 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs">
                Cerrar Perfil
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: VER RECIBOS MODAL */}
      {/* ========================================================================= */}
      {receiptsModalOp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-400" /> Recibos de Pago ({receiptsModalOp.id})
              </h3>
              <button onClick={() => setReceiptsModalOp(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
              {(db.recibos || [])
                .filter(r => (r.recibo_de_pertenencia || '').toLowerCase().includes(receiptsModalOp.clientName.toLowerCase()) || (r.concepto || '').includes(receiptsModalOp.id))
                .map((r, idx) => (
                  <div key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-white">Recibo #{r.numero_recibo || 'RC'}</div>
                      <div className="text-[10px] text-slate-400">{r.fecha} - {r.concepto}</div>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">${(r.entrada || 0).toLocaleString()} COP</span>
                  </div>
                ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button onClick={() => setReceiptsModalOp(null)} className="px-4 py-2 bg-slate-800 text-slate-200 font-bold rounded-xl text-xs">
                Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: AUDITORÍA MODAL */}
      {/* ========================================================================= */}
      {auditModalOp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" /> Historial de Auditoría ({auditModalOp.id})
              </h3>
              <button onClick={() => setAuditModalOp(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
              {(db.eventos || [])
                .filter(e => (e.vAnt || '').includes(auditModalOp.id) || (e.vNue || '').includes(auditModalOp.id) || (e.motivo || '').includes(auditModalOp.id))
                .map((ev, idx) => (
                  <div key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                    <div className="flex justify-between font-bold text-slate-300">
                      <span>{ev.accion} - {ev.usuario}</span>
                      <span className="text-[10px] text-slate-500">{ev.fecha} {ev.hora}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{ev.motivo}</p>
                  </div>
                ))}
              {(!db.eventos || db.eventos.length === 0) && (
                <div className="p-4 text-center text-slate-500 text-xs">No hay eventos adicionales registrados para esta operación.</div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button onClick={() => setAuditModalOp(null)} className="px-4 py-2 bg-slate-800 text-slate-200 font-bold rounded-xl text-xs">
                Cerrar Auditoría
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 8: 7-STEP GUIDED MOTORCYCLE SALES WIZARD */}
      {/* ========================================================================= */}
      {showMotoSalesWizard && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto">
            
            {/* Modal Header */}
            <div className="bg-slate-950 border-b border-slate-800 p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-2xl">
                  <Bike className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    PROCESO DE VENTA DE MOTOCICLETA (ASISTIDO)
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-mono rounded-full uppercase">Paso {wizardStep} de 7</span>
                  </h3>
                  <p className="text-xs text-slate-400">Genera Acta, Recibo, Cliente, Salidas de Repuestos y Auditoría en un solo flujo</p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (confirm("¿Desea salir del asistente de venta? Los datos no guardados se perderán.")) {
                    setShowMotoSalesWizard(false);
                    resetWizardState();
                  }
                }}
                className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stepper Progress Bar */}
            <div className="bg-slate-950/80 border-b border-slate-800/80 px-4 py-2.5 overflow-x-auto">
              <div className="flex items-center gap-2 min-w-max text-xs">
                {[
                  { step: 1, label: '1. Moto' },
                  { step: 2, label: '2. Acta' },
                  { step: 3, label: '3. Cliente' },
                  { step: 4, label: '4. Preventa' },
                  { step: 5, label: '5. Pagos' },
                  { step: 6, label: '6. Accesorios' },
                  { step: 7, label: '7. Tránsito' }
                ].map((s) => (
                  <button
                    key={s.step}
                    onClick={() => setWizardStep(s.step)}
                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${
                      wizardStep === s.step
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                        : wizardStep > s.step
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    <span>{s.label}</span>
                    {wizardStep > s.step && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Body / Step Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              
              {/* STEP 1: SELECCIÓN DE MOTOCICLETA */}
              {wizardStep === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                        <Bike className="w-4 h-4 text-emerald-400" /> PASO 1: SELECCIONAR MOTOCICLETA
                      </h4>
                      <p className="text-slate-400">Seleccione la moto disponible en sala o ingrese los datos manualmente</p>
                    </div>
                  </div>

                  {/* Search Moto */}
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar en sala por Marca, Modelo, Color, Chasis o Motor..."
                      value={wizardSearchMoto}
                      onChange={(e) => setWizardSearchMoto(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* List of Available Bikes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto">
                    {availableMotos
                      .filter(m => 
                        !wizardSearchMoto || 
                        (m.motocicleta || '').toLowerCase().includes(wizardSearchMoto.toLowerCase()) ||
                        (m.numero_chasis || '').toLowerCase().includes(wizardSearchMoto.toLowerCase()) ||
                        (m.color || '').toLowerCase().includes(wizardSearchMoto.toLowerCase())
                      )
                      .map((m, idx) => {
                        const isSelected = wizardSelectedMoto?.numero_chasis === m.numero_chasis;
                        return (
                          <div
                            key={idx}
                            onClick={() => {
                              setWizardSelectedMoto(m);
                              setWizardCustomMoto({
                                motocicleta: m.motocicleta,
                                modelo: m.modelo,
                                color: m.color,
                                chasis: m.numero_chasis,
                                motor: m.numero_motor,
                                cilindraje: m.cilindraje || '125 CC',
                                precio: m.precio
                              });
                            }}
                            className={`p-3 rounded-2xl border cursor-pointer transition flex flex-col justify-between space-y-2 ${
                              isSelected
                                ? 'bg-emerald-950/40 border-emerald-500 text-white ring-2 ring-emerald-500/50'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <span className="font-extrabold text-sm text-white block">{m.motocicleta}</span>
                                <span className="text-[11px] text-slate-400">Modelo {m.modelo} | Color {m.color}</span>
                              </div>
                              <span className="font-mono font-black text-emerald-400 text-xs">${(m.precio || 0).toLocaleString()} COP</span>
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
                              Chasis: <strong className="text-slate-200">{m.numero_chasis}</strong> | Motor: <strong className="text-slate-200">{m.numero_motor}</strong>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Selected Bike Summary or Custom Entry */}
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                    <h5 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                      {wizardSelectedMoto ? '✓ Motocicleta Seleccionada de Sala' : '⚙️ O Ingresar Datos Manualmente (Si no está en inventario listado)'}
                    </h5>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="text-slate-400 block mb-1">Motocicleta / Línea</label>
                        <input
                          type="text"
                          value={wizardCustomMoto.motocicleta}
                          onChange={(e) => setWizardCustomMoto({ ...wizardCustomMoto, motocicleta: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-bold"
                          placeholder="Ej: FZ 250 ABS"
                        />
                      </div>

                      <div>
                        <label className="text-slate-400 block mb-1">Modelo Año</label>
                        <input
                          type="text"
                          value={wizardCustomMoto.modelo}
                          onChange={(e) => setWizardCustomMoto({ ...wizardCustomMoto, modelo: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                        />
                      </div>

                      <div>
                        <label className="text-slate-400 block mb-1">Color</label>
                        <input
                          type="text"
                          value={wizardCustomMoto.color}
                          onChange={(e) => setWizardCustomMoto({ ...wizardCustomMoto, color: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                        />
                      </div>

                      <div>
                        <label className="text-slate-400 block mb-1">Precio Venta Moto ($ COP)</label>
                        <input
                          type="number"
                          value={wizardCustomMoto.precio || ''}
                          onChange={(e) => setWizardCustomMoto({ ...wizardCustomMoto, precio: parseFloat(e.target.value) || 0 })}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-emerald-400 font-mono font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-slate-400 block mb-1">Número Chasis / VIN</label>
                        <input
                          type="text"
                          value={wizardCustomMoto.chasis}
                          onChange={(e) => setWizardCustomMoto({ ...wizardCustomMoto, chasis: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-slate-400 block mb-1">Número Motor</label>
                        <input
                          type="text"
                          value={wizardCustomMoto.motor}
                          onChange={(e) => setWizardCustomMoto({ ...wizardCustomMoto, motor: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-slate-400 block mb-1">Cilindraje</label>
                        <input
                          type="text"
                          value={wizardCustomMoto.cilindraje}
                          onChange={(e) => setWizardCustomMoto({ ...wizardCustomMoto, cilindraje: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: CONSECUTIVO DE ACTA & FECHA */}
              {wizardStep === 2 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-emerald-400" /> PASO 2: CONSECUTIVO DE ACTA DE ENTREGA
                    </h4>
                    <p className="text-slate-400">Verifique o ajuste el número de acta oficial para la liquidación</p>
                  </div>

                  <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-300 block mb-1.5 font-bold">Número Consecutivo de Acta (*)</label>
                      <input
                        type="text"
                        value={wizardActa.consecutivo}
                        onChange={(e) => setWizardActa({ ...wizardActa, consecutivo: e.target.value })}
                        className="w-full px-3 py-2.5 bg-slate-900 border border-emerald-500/50 rounded-xl text-white font-mono font-bold text-base focus:ring-2 focus:ring-emerald-500"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">Generado automáticamente. Puede editarlo según su talonario.</span>
                    </div>

                    <div>
                      <label className="text-slate-300 block mb-1.5 font-bold">Fecha del Acta (*)</label>
                      <input
                        type="date"
                        value={wizardActa.fecha}
                        onChange={(e) => setWizardActa({ ...wizardActa, fecha: e.target.value })}
                        className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: CLIENTE & DECLARANTE DIAN */}
              {wizardStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <User className="w-4 h-4 text-emerald-400" /> PASO 3: INFORMACIÓN DEL CLIENTE & DECLARANTE DIAN
                    </h4>
                    <p className="text-slate-400">Busque el cliente en la base de datos o registre un nuevo perfil</p>
                  </div>

                  {/* Client Lookup */}
                  {!wizardClient ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Buscar por Cédula, Nombres, Apellidos o Celular..."
                          value={wizardClientSearch}
                          onChange={(e) => setWizardClientSearch(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      {/* Matching Clients */}
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {(db.perfil_clientes || [])
                          .filter(c => 
                            !wizardClientSearch ||
                            (c.numero_documento || '').includes(wizardClientSearch) ||
                            (c.nombres || '').toLowerCase().includes(wizardClientSearch.toLowerCase()) ||
                            (c.celular || '').includes(wizardClientSearch)
                          )
                          .map((c, idx) => (
                            <div
                              key={idx}
                              onClick={() => {
                                setWizardClient(c);
                                const matchedPrev = (db.preventas || []).find(p => (p.cedula || '').includes(c.numero_documento));
                                if (matchedPrev) setWizardAppliedPreventa(matchedPrev);
                              }}
                              className="p-3 bg-slate-950 border border-slate-800 hover:border-emerald-500 rounded-2xl cursor-pointer transition flex justify-between items-center"
                            >
                              <div>
                                <span className="font-bold text-white text-sm block">{c.nombres} {c.apellidos}</span>
                                <span className="text-[11px] text-slate-400 font-mono">CC: {c.numero_documento} | Tel: {c.celular}</span>
                              </div>
                              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold text-xs">
                                Seleccionar
                              </span>
                            </div>
                          ))}
                      </div>

                      <button
                        onClick={() => setShowWizardCreateClient(!showWizardCreateClient)}
                        className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 transition flex items-center justify-center gap-2"
                      >
                        <UserPlus className="w-4 h-4 text-emerald-400" />
                        <span>+ CREAR NUEVO PERFIL CLIENTE</span>
                      </button>

                      {showWizardCreateClient && (
                        <div className="bg-slate-950 p-4 rounded-2xl border border-emerald-500/30 space-y-3">
                          <h5 className="font-bold text-emerald-400">Crear Nuevo Perfil en Base de Datos</h5>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="text-slate-400 block mb-1">Cédula / Documento (*)</label>
                              <input
                                type="text"
                                value={wizardNewClient.numero_documento}
                                onChange={(e) => setWizardNewClient({ ...wizardNewClient, numero_documento: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-slate-400 block mb-1">Nombres (*)</label>
                              <input
                                type="text"
                                value={wizardNewClient.nombres}
                                onChange={(e) => setWizardNewClient({ ...wizardNewClient, nombres: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-slate-400 block mb-1">Apellidos</label>
                              <input
                                type="text"
                                value={wizardNewClient.apellidos}
                                onChange={(e) => setWizardNewClient({ ...wizardNewClient, apellidos: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                              />
                            </div>
                            <div>
                              <label className="text-slate-400 block mb-1">Celular / WhatsApp (*)</label>
                              <input
                                type="text"
                                value={wizardNewClient.celular}
                                onChange={(e) => setWizardNewClient({ ...wizardNewClient, celular: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                              />
                            </div>
                            <div>
                              <label className="text-slate-400 block mb-1">Correo Electrónico</label>
                              <input
                                type="email"
                                value={wizardNewClient.correo}
                                onChange={(e) => setWizardNewClient({ ...wizardNewClient, correo: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                              />
                            </div>
                            <div>
                              <label className="text-slate-400 block mb-1">Dirección</label>
                              <input
                                type="text"
                                value={wizardNewClient.direccion}
                                onChange={(e) => setWizardNewClient({ ...wizardNewClient, direccion: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              if (!wizardNewClient.numero_documento || !wizardNewClient.nombres) {
                                alert("Documento y Nombres son requeridos");
                                return;
                              }
                              const clientRow = [
                                wizardNewClient.tipo_documento,
                                wizardNewClient.numero_documento,
                                wizardNewClient.nombres,
                                wizardNewClient.apellidos,
                                wizardNewClient.celular,
                                '',
                                wizardNewClient.direccion,
                                '',
                                wizardNewClient.ciudad,
                                wizardNewClient.correo
                              ];
                              await onAppendRow('PERFIL CLIENTES', clientRow);
                              setWizardClient({
                                tipo_documento: wizardNewClient.tipo_documento,
                                numero_documento: wizardNewClient.numero_documento,
                                nombres: wizardNewClient.nombres,
                                apellidos: wizardNewClient.apellidos,
                                celular: wizardNewClient.celular,
                                direccion: wizardNewClient.direccion,
                                correo: wizardNewClient.correo
                              });
                              setShowWizardCreateClient(false);
                            }}
                            className="px-4 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl"
                          >
                            Guardar Cliente & Seleccionar
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Selected Client Card */
                    <div className="bg-slate-950 p-4 rounded-2xl border border-emerald-500/50 space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          <h5 className="font-extrabold text-white text-base">{wizardClient.nombres} {wizardClient.apellidos}</h5>
                        </div>
                        <button onClick={() => setWizardClient(null)} className="text-slate-400 hover:text-white text-xs underline">
                          Cambiar Cliente
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-slate-300">
                        <div>Documento: <strong className="text-emerald-400">{wizardClient.numero_documento}</strong></div>
                        <div>Celular: <strong>{wizardClient.celular || wizardClient.telefono_principal}</strong></div>
                        <div>Correo: <strong>{wizardClient.correo || 'N/A'}</strong></div>
                        <div>Dirección: <strong>{wizardClient.direccion || 'N/A'}</strong></div>
                      </div>
                    </div>
                  )}

                  {/* Declarante DIAN Section */}
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wizardDeclarante.aplica}
                        onChange={(e) => setWizardDeclarante({ ...wizardDeclarante, aplica: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500"
                      />
                      <span className="font-bold text-slate-200">¿Aplica Declarante DIAN Diferente al Comprador?</span>
                    </label>

                    {wizardDeclarante.aplica && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                        <div>
                          <label className="text-slate-400 block mb-1">Cédula Declarante</label>
                          <input
                            type="text"
                            value={wizardDeclarante.documento}
                            onChange={(e) => setWizardDeclarante({ ...wizardDeclarante, documento: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Nombres Declarante</label>
                          <input
                            type="text"
                            value={wizardDeclarante.nombres}
                            onChange={(e) => setWizardDeclarante({ ...wizardDeclarante, nombres: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Apellidos Declarante</label>
                          <input
                            type="text"
                            value={wizardDeclarante.apellidos}
                            onChange={(e) => setWizardDeclarante({ ...wizardDeclarante, apellidos: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: PREVENTA EXISTENTE */}
              {wizardStep === 4 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-400" /> PASO 4: VINCULAR PREVENTA / ABONOS PREVIOS
                    </h4>
                    <p className="text-slate-400">Si el cliente realizó una reserva o abono de preventa, aplíquelo directamente a esta venta</p>
                  </div>

                  {wizardClient && (() => {
                    const matchedPreventas = (db.preventas || []).filter(p => 
                      (p.cedula || '').includes(wizardClient.numero_documento) ||
                      (p.nombres || '').toLowerCase().includes((wizardClient.nombres || '').toLowerCase())
                    );

                    return (
                      <div className="space-y-3">
                        {matchedPreventas.length > 0 ? (
                          <div className="space-y-2">
                            <h5 className="font-bold text-amber-400 flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4" /> PREVENTAS ENCONTRADAS PARA ESTE CLIENTE ({matchedPreventas.length})
                            </h5>

                            {matchedPreventas.map((p, idx) => {
                              const isApplied = wizardAppliedPreventa?.id_del_encargo === p.id_del_encargo;
                              return (
                                <div key={idx} className="p-4 bg-slate-950 border border-amber-500/30 rounded-2xl flex justify-between items-center flex-wrap gap-2">
                                  <div>
                                    <div className="font-extrabold text-white text-sm">Preventa ID: #{p.id_del_encargo} ({p.fecha})</div>
                                    <div className="text-slate-400">Modelo Solicitado: <strong className="text-slate-200">{p.modelo_moto}</strong></div>
                                    <div className="text-emerald-400 font-mono font-bold mt-1">Abonos Realizados: ${p.total_abono.toLocaleString()} COP</div>
                                  </div>

                                  <button
                                    onClick={() => {
                                      if (isApplied) setWizardAppliedPreventa(null);
                                      else setWizardAppliedPreventa(p);
                                    }}
                                    className={`px-4 py-2 font-bold rounded-xl text-xs transition ${
                                      isApplied
                                        ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
                                        : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30'
                                    }`}
                                  >
                                    {isApplied ? '✓ PREVENTA CARGADA' : 'CARGAR PREVENTA'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="p-6 text-center text-slate-500 bg-slate-950 rounded-2xl border border-slate-800">
                            No se detectaron preventas o abonos anteriores registrados para el cliente {wizardClient.nombres}. Puede continuar normalmente.
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* STEP 5: FORMAS DE PAGO MIXTAS & CÁLCULOS */}
              {wizardStep === 5 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-emerald-400" /> PASO 5: FORMAS DE PAGO MIXTAS & DESGLOSE
                    </h4>
                    <p className="text-slate-400">Especifique los montos pagados en Efectivo, Bancos o Financiación</p>
                  </div>

                  {/* Summary Header */}
                  {(() => {
                    const bikePrice = wizardSelectedMoto ? wizardSelectedMoto.precio : (parseFloat(String(wizardCustomMoto.precio)) || 0);
                    const extraAccsCost = wizardAccessories.filter(a => !a.isIncluded).reduce((acc, a) => acc + a.precio, 0);
                    const extraProdsCost = wizardExtraProducts.reduce((acc, p) => acc + (p.precio * p.cantidad), 0);
                    const totalOp = bikePrice + extraAccsCost + extraProdsCost;
                    const prevAmount = wizardAppliedPreventa ? wizardAppliedPreventa.total_abono : 0;
                    const totalPaid = prevAmount + wizardPayments.efectivo + wizardPayments.banco + wizardPayments.desembolso;
                    const pendingBal = Math.max(0, totalOp - totalPaid);
                    const devueltas = Math.max(0, wizardPayments.efectivoRecibido - wizardPayments.efectivo);

                    return (
                      <div className="space-y-4">
                        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Valor Operación</span>
                            <strong className="text-white text-base">${totalOp.toLocaleString()} COP</strong>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Preventa Cargada</span>
                            <strong className="text-amber-400 text-base">-${prevAmount.toLocaleString()} COP</strong>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Total Recibido</span>
                            <strong className="text-emerald-400 text-base">${totalPaid.toLocaleString()} COP</strong>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Saldo Pendiente</span>
                            <strong className={`text-base ${pendingBal > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                              ${pendingBal.toLocaleString()} COP
                            </strong>
                          </div>
                        </div>

                        {/* Payment Method Inputs */}
                        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                          <h5 className="font-bold text-slate-300">Desglose de Pago Mixto</h5>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {/* Efectivo */}
                            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2">
                              <label className="text-emerald-400 font-bold block">💵 Pago Efectivo ($ COP)</label>
                              <input
                                type="number"
                                value={wizardPayments.efectivo || ''}
                                onChange={(e) => setWizardPayments({ ...wizardPayments, efectivo: parseFloat(e.target.value) || 0 })}
                                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold"
                              />

                              <label className="text-slate-400 font-semibold block text-[11px]">Efectivo Recibido (Caja)</label>
                              <input
                                type="number"
                                placeholder="Monto abonado por cliente"
                                value={wizardPayments.efectivoRecibido || ''}
                                onChange={(e) => setWizardPayments({ ...wizardPayments, efectivoRecibido: parseFloat(e.target.value) || 0 })}
                                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-300 font-mono"
                              />

                              {devueltas > 0 && (
                                <div className="text-emerald-400 font-bold font-mono text-xs pt-1 border-t border-slate-800">
                                  Cambio / Devueltas: ${devueltas.toLocaleString()} COP
                                </div>
                              )}
                            </div>

                            {/* Banco / Digital */}
                            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2">
                              <label className="text-indigo-400 font-bold block">🏦 Pago Digital / Bancos ($ COP)</label>
                              <input
                                type="number"
                                value={wizardPayments.banco || ''}
                                onChange={(e) => setWizardPayments({ ...wizardPayments, banco: parseFloat(e.target.value) || 0 })}
                                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold"
                              />

                              <input
                                type="text"
                                placeholder="Referencia / Nro Comprobante"
                                value={wizardPayments.bancoRef}
                                onChange={(e) => setWizardPayments({ ...wizardPayments, bancoRef: e.target.value })}
                                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-300 font-mono text-xs"
                              />
                            </div>

                            {/* Desembolso / Crédito */}
                            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2">
                              <label className="text-purple-400 font-bold block">📄 Desembolso Crédito ($ COP)</label>
                              <input
                                type="number"
                                value={wizardPayments.desembolso || ''}
                                onChange={(e) => setWizardPayments({ ...wizardPayments, desembolso: parseFloat(e.target.value) || 0 })}
                                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold"
                              />

                              <input
                                type="text"
                                placeholder="Entidad Financiera (Sufi, Crediorbe, etc)"
                                value={wizardPayments.desembolsoEntidad}
                                onChange={(e) => setWizardPayments({ ...wizardPayments, desembolsoEntidad: e.target.value })}
                                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-300 text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* STEP 6: ACCESORIOS & PRODUCTOS ADICIONALES */}
              {wizardStep === 6 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <Package className="w-4 h-4 text-emerald-400" /> PASO 6: ACCESORIOS & PRODUCTOS ADICIONALES
                    </h4>
                    <p className="text-slate-400">Configure los accesorios (Casco, Chaleco, etc.) e indique si están incluidos en el precio o suman adicional</p>
                  </div>

                  {/* Add Accessory Form */}
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                    <h5 className="font-bold text-slate-300">Añadir Accesorio de Regalo o Venta</h5>

                    <div className="flex gap-2 flex-wrap">
                      <input
                        type="text"
                        placeholder="Buscar o ingresar accesorio (ej: CASCO REGLAMENTARIO)..."
                        value={wizardAccSearch}
                        onChange={(e) => setWizardAccSearch(e.target.value)}
                        className="flex-1 min-w-[200px] px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          if (!wizardAccSearch) return;
                          setWizardAccessories([
                            ...wizardAccessories,
                            {
                              id: Date.now().toString(),
                              referencia: 'ACC-' + Math.floor(100 + Math.random() * 900),
                              descripcion: wizardAccSearch.toUpperCase(),
                              precio: 80000,
                              isIncluded: true
                            }
                          ]);
                          setWizardAccSearch('');
                        }}
                        className="px-4 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl"
                      >
                        + Agregar Accesorio
                      </button>
                    </div>

                    {/* Accessories List */}
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {wizardAccessories.map((acc, idx) => (
                        <div key={acc.id} className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex justify-between items-center">
                          <div>
                            <span className="font-bold text-white block">{acc.descripcion}</span>
                            <span className="text-[10px] text-slate-400 font-mono">Precio Unitario: ${acc.precio.toLocaleString()} COP</span>
                          </div>

                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={acc.isIncluded}
                                onChange={(e) => {
                                  const updated = [...wizardAccessories];
                                  updated[idx].isIncluded = e.target.checked;
                                  setWizardAccessories(updated);
                                }}
                                className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500"
                              />
                              <span className={`font-bold ${acc.isIncluded ? 'text-emerald-400' : 'text-amber-400'}`}>
                                {acc.isIncluded ? 'INCLUIDO ($0 para cliente)' : 'NO INCLUIDO (Suma al total)'}
                              </span>
                            </label>

                            <button
                              type="button"
                              onClick={() => {
                                setWizardAccessories(wizardAccessories.filter(a => a.id !== acc.id));
                              }}
                              className="text-red-400 hover:text-red-300 p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 7: TRÁNSITO & CONFIRMACIÓN FINAL */}
              {wizardStep === 7 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> PASO 7: DATOS DE PAPELERÍA & RESUMEN FINAL
                    </h4>
                    <p className="text-slate-400">Confirme los datos de matrícula y genere la venta oficial</p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-slate-400 block mb-1">Secretaría de Tránsito</label>
                      <input
                        type="text"
                        value={wizardPapeleria.transito}
                        onChange={(e) => setWizardPapeleria({ ...wizardPapeleria, transito: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-1">Rango / Placa Provisional</label>
                      <input
                        type="text"
                        value={wizardPapeleria.rangoPlaca}
                        onChange={(e) => setWizardPapeleria({ ...wizardPapeleria, rangoPlaca: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-slate-400 block mb-1">Titular de Documentos (*)</label>
                      <input
                        type="text"
                        value={wizardPapeleria.titularDocumentos || (wizardClient ? `${wizardClient.nombres} ${wizardClient.apellidos || ''}` : '')}
                        onChange={(e) => setWizardPapeleria({ ...wizardPapeleria, titularDocumentos: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-bold"
                      />
                    </div>
                  </div>

                  {/* Final Review Card */}
                  <div className="bg-emerald-950/30 border border-emerald-500/40 p-4 rounded-2xl space-y-2 text-xs">
                    <h5 className="font-extrabold text-emerald-400 uppercase tracking-wider text-[11px]">Resumen Operativo Listo para Facturación</h5>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-slate-300">
                      <div>Acta: <strong className="text-white font-mono">{wizardActa.consecutivo}</strong></div>
                      <div>Cliente: <strong className="text-white">{wizardClient?.nombres || 'Pendiente'}</strong></div>
                      <div>Moto: <strong className="text-white">{wizardSelectedMoto?.motocicleta || wizardCustomMoto.motocicleta}</strong></div>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer Controls */}
            <div className="bg-slate-950 border-t border-slate-800 p-4 flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep(Math.max(1, wizardStep - 1))}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 font-bold rounded-xl text-xs transition"
              >
                Anterior
              </button>

              <div className="flex items-center gap-2">
                {wizardStep < 7 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep(Math.min(7, wizardStep + 1))}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition"
                  >
                    <span>Siguiente Paso</span>
                    <ChevronRight className="w-4 h-4 stroke-[3]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirmMotoWizardSale}
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs shadow-xl shadow-emerald-500/30 flex items-center gap-2 transition"
                  >
                    {isSubmitting ? 'Guardando Venta...' : '🚀 GUARDAR & COMPLETAR OPERACIÓN (ACTA + RECIBO + CLIENTE)'}
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
