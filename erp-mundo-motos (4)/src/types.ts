export interface Usuario {
  id_usuario: number;
  nombre_completo: string;
  documento: string;
  usuario: string;
  contrasena?: string;
  rol: 'Administrador' | 'Vendedor' | 'Asesor' | 'Sala';
  estado: 'Activo' | 'Inactivo' | 'Suspendido';
  sede: string;
  celular: string;
  correo: string;
  fecha_creacion?: string;
  ultimo_acceso?: string;
  creado_por?: string;
  sesion_activa?: string;
  observaciones?: string;
}

export interface MotoEnSala {
  fecha_envio: string;
  numero_chasis: string;
  numero_motor: string;
  motocicleta: string;
  color: string;
  precio: number;
  modelo: string;
  cilindraje: string;
  vendida: 'SI' | 'NO';
  sitio_de_donde_viene: string;
  confirmacion_de_llegada: string;
  salida: string;
  fecha_salida: string;
}

export interface Preventa {
  fecha_de_inicio: string;
  id_del_encargo: string;
  modelo: string;
  color: string;
  tipo_de_moto: string;
  precio_moto: number;
  forma_de_pago: string;
  recibo?: string;
  ingreso_efectivo: number;
  ingreso_bancarizado?: number;
  moneda_digital?: string;
  ingreso_desembolso: number;
  bancos?: string;
  total_abono: number;
  cedula: string;
  nombre: string;
  apellido: string;
  telefono: string;
  correo: string;
  direccion: string;
  salida_dinero?: string;
  valor_salida?: number;
  detalles_salida?: string;
  deuda: number;
  estado: 'ACTIVA' | 'PENDIENTE' | 'EN ESPERA' | 'FINALIZADA' | 'DEVUELTA';
  valor_devolucion?: number;
  detalles_devolucion?: string;
  fecha_salida?: string;
  fecha_termino_de_pagar?: string;
}

export interface ActaVenta {
  fecha: string;
  acta: string;
  declarante_dian?: string;
  tipo_documento: string;
  documento: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  telefono_2?: string;
  direccion: string;
  correo: string;
  moto: string;
  color: string;
  modelo: string;
  motor: string;
  chasis: string;
  cilindraje: string;
  valor_moto: number;
  recibos: string;
  efectivo: number;
  transferencia: number;
  plataforma_digital?: string;
  desembolso: number;
  consultora?: string;
  total_recibido: number;
  accesorio_principal: string;
  recibo_accesorio?: string;
  accesorios_adicionales?: string;
  referencias?: string;
  valor_accesorios?: number;
  valor_recibido_accesorios?: number;
  papeleria?: string;
  titular_documentos: string;
  rango?: string;
  estado: string;
  deuda_actual: number;
}

export interface ReciboCaja {
  fecha: string;
  numero_recibo: string;
  recibo_de_pertenencia: string;
  concepto: string;
  entrada: number;
  salida: number;
  estados_adicionales?: string;
}

export interface Devolucion {
  fecha_devolucion: string;
  sede: string;
  sector?: string;
  modulo_origen: string;
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  motivo: string;
  monto: number;
  metodo_devolucion: string;
  estado: string;
  autorizo: string;
  observaciones?: string;
}

export interface PerfilCliente {
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  telefono_principal: string;
  telefono_secundario?: string;
  correo: string;
  direccion: string;
  barrio?: string;
  ciudad?: string;
  departamento?: string;
  fecha_registro?: string;
  estado_cliente?: string;
  total_compras?: number;
  total_deuda?: number;
}

export interface MatriculaTransito {
  fecha: string;
  rango: string;
  nombre: string;
  apellidos: string;
  tipo_documento: string;
  documento: string;
  celular: string;
  motocicleta: string;
  motor: string;
  chasis: string;
  modelo: string;
  cilindraje: string;
  ciudad: string;
  transito: string;
  impuesto: number;
  valor: number;
  notas: string;
  estado: string;
}

export interface CorteDeVentas {
  ticket: string;
  fecha: string;
  base_del_dia: number;
  entrada_efectivo_repuestos: number;
  entrada_transferencia_repuestos: number;
  entrada_efectivo_motos: number;
  entrada_transferencia_motos: number;
  entrada_estudios_motos: number;
  salidas_totales: number;
  sobrante: number;
  faltante: number;
  valor_total: number;
}

export interface Comision {
  fecha: string;
  moto: string;
  valor: number;
  porc_iva: string;
  valor_iva: number;
  valor_sin_iva: number;
  porc_ganancia: string;
  valor_ganancia: number;
}

export interface Letra {
  casillero: string;
  numero_letras: string;
  fecha: string;
  num_letra_pagar: string;
  forma_pago: string;
  recibo: string;
  valor_letra: number;
  total_recibido: number;
  fecha_pago: string;
  estado: string;
  observaciones: string;
}

export interface SalidaRepuesto {
  fecha: string;
  referencia: string;
  producto: string;
  marca_departamento: string;
  cantidad: number;
  formas_de_pago: string;
  efectivo: number;
  transferencia: number;
  precio: number;
  valor_total: number;
}

export interface LlegadaRepuesto {
  fecha: string;
  referencia: string;
  producto: string;
  marca_departamento: string;
  cantidad: number;
  precio_venta: number;
  valor_total: number;
  confirmacion_de_llegada: string;
}

export interface Gasto {
  id?: string;
  fecha: string;
  recibo: string;
  razon: string;
  valor: number;
  otros?: string;
  persona_externa_valor?: number;
  sede?: string;
  usuario_registro?: string;
}

export interface ReferenciaEstudio {
  no: number;
  documento: string;
  nombres_completos_cliente: string;
  nombre_referencia_1: string;
  direccion_1: string;
  barrio_1: string;
  telefono_1: string;
  nombre_referencia_2: string;
  direccion_2: string;
  barrio_2: string;
  telefono_2: string;
  plataforma: string;
  acta: string;
}

export interface RepuestoSolicitado {
  fecha: string;
  razon: string;
  cantidad: number;
  moto: string;
  referencia: string;
  producto: string;
  documento: string;
  nombre: string;
  apellidos: string;
  telefono: string;
  valor: number;
  abono_efectivo: number;
  abono_transferencia: number;
  recibo: string;
  estado: 'PENDIENTE' | 'SOLICITADO' | 'EN CAMINO' | 'DISPONIBLE' | 'ENTREGADO' | 'CANCELADO';
}

export interface RevisionTecnica {
  km: string;
  razon: string;
  mes: string;
  estado: string;
  fecha_compra: string;
  fecha_servicio: string;
  nombre: string;
  apellidos: string;
  cedula: string;
  correo: string;
  direccion: string;
  telefono: string;
  moto: string;
  motor: string;
  chasis: string;
  modelo: string;
  color: string;
  cilindraje: string;
  placa: string;
  ciudad: string;
}

export interface MovimientoFinanciero {
  id_movimiento: string;
  fecha: string;
  hora: string;
  sede: string;
  tipo_movimiento: string;
  modulo_origen: string;
  documento_cliente: string;
  nombre_cliente: string;
  concepto: string;
  valor_entrada: number;
  valor_salida: number;
  metodo_pago: string;
  numero_recibo: string;
  usuario_registro: string;
  estado: string;
  comprobante?: string;
}

export interface EventoAuditoria {
  id: number;
  fecha: string;
  hora: string;
  usuario: string;
  rol: string;
  modulo: string;
  accion: string;
  prioridad: 'VERDE' | 'AMARILLA' | 'ROJA';
  campo: string;
  valor_anterior: string;
  valor_nuevo: string;
  motivo: string;
  estado: string;
}

export interface DocumentoDrive {
  id: string;
  id_relacionado: string; // ID_CLIENTE, ID_PREVENTA, ID_ACTA
  modulo: string;
  nombre_archivo: string;
  tipo: 'CONTRATO' | 'DOCUMENTO_IDENTIDAD' | 'FIRMA' | 'MATRICULA' | 'RECIBO' | 'SOPORTE' | 'OTRO';
  url: string;
  fecha_subida: string;
  subido_por: string;
}

export interface DatabaseState {
  usuarios: Usuario[];
  motos_en_sala: MotoEnSala[];
  preventas: Preventa[];
  actas: ActaVenta[];
  recibos: ReciboCaja[];
  revisiones: RevisionTecnica[];
  cortes_de_ventas: CorteDeVentas[];
  salidas_externas: {
    fecha: string;
    cuenta: string;
    operacion: string;
    valor_consignacion: number;
    otros_gastos: string;
    valor_gasto: number;
  }[];
  llegada_de_repuestos: LlegadaRepuesto[];
  salida_de_repuestos: SalidaRepuesto[];
  repuestos_solicitados: RepuestoSolicitado[];
  referencias_estudios: ReferenciaEstudio[];
  eventos: EventoAuditoria[];
  matriculas: MatriculaTransito[];
  comisiones: Comision[];
  letras: Letra[];
  devoluciones: Devolucion[];
  perfil_clientes: PerfilCliente[];
  movimientos_financieros: MovimientoFinanciero[];
  gastos: Gasto[];
  documentos_drive?: DocumentoDrive[];
}

export type ModuleKey =
  | 'dashboard'
  | 'pos'
  | 'preventas'
  | 'actas'
  | 'matriculas'
  | 'recibos'
  | 'devoluciones'
  | 'motos_en_sala'
  | 'llegada_de_repuestos'
  | 'salida_de_repuestos'
  | 'repuestos_solicitados'
  | 'revisiones'
  | 'cortes_de_ventas'
  | 'gastos'
  | 'comisiones'
  | 'letras'
  | 'movimientos_financieros'
  | 'referencias_estudios'
  | 'perfil_clientes'
  | 'usuarios'
  | 'eventos'
  | 'documentos_drive';

export interface PrintDocumentData {
  type: 'recibo' | 'acta' | 'preventa' | 'corte' | 'revision';
  title: string;
  subtitle?: string;
  record: any;
}
