export type TipoTercero = 'Proveedor' | 'Cliente' | 'Ambos';
export type EstadoDocumento = 'Borrador' | 'Confirmada' | 'Anulada';
export type TipoMovimiento =
  | 'EntradaCompra'
  | 'SalidaVenta'
  | 'SalidaAnulacionCompra'
  | 'EntradaAnulacionVenta';

export interface ProductoDto {
  id: string;
  sku: string;
  nombre: string;
  precioVenta: number;
  costoPromedio: number;
  stockActual: number;
  stockMinimo: number;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

export interface TerceroDto {
  id: string;
  documento: string;
  nombre: string;
  tipo: TipoTercero;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

export interface LineaCompraDto {
  productoId: string;
  cantidad: number;
  costoUnitario: number;
}

export interface CompraDetalleDto {
  id: string;
  productoId: string;
  productoSku: string;
  productoNombre: string;
  cantidad: number;
  costoUnitario: number;
  subtotal: number;
}

export interface CompraDto {
  id: string;
  numero: string;
  proveedorId: string;
  proveedorNombre: string;
  estado: EstadoDocumento;
  total: number;
  motivoAnulacion?: string | null;
  fechaCreacion: string;
  fechaConfirmacion?: string | null;
  detalles: CompraDetalleDto[];
}

export interface LineaVentaDto {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
}

export interface VentaDetalleDto {
  id: string;
  productoId: string;
  productoSku: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  costoUnitarioSnapshot: number;
  subtotal: number;
}

export interface VentaDto {
  id: string;
  numero: string;
  clienteId: string;
  clienteNombre: string;
  estado: EstadoDocumento;
  total: number;
  costoTotal: number;
  motivoAnulacion?: string | null;
  fechaCreacion: string;
  fechaConfirmacion?: string | null;
  detalles: VentaDetalleDto[];
}

export interface MovimientoInventarioDto {
  id: string;
  productoId: string;
  productoSku: string;
  productoNombre: string;
  tipoMovimiento: TipoMovimiento;
  documentoTipo: 'Compra' | 'Venta';
  documentoId: string;
  documentoNumero: string;
  cantidad: number;
  costoUnitario: number;
  saldoAnterior: number;
  saldoResultante: number;
  fecha: string;
}

export interface AlertaStockBajoDto {
  productoId: string;
  sku: string;
  nombre: string;
  stockActual: number;
  stockMinimo: number;
}

export interface DashboardDto {
  valorizacionInventario: number;
  totalProductosActivos: number;
  productosBajoStockMinimo: number;
  totalComprasConfirmadas: number;
  cantidadComprasConfirmadas: number;
  totalVentasConfirmadas: number;
  costoTotalVentasConfirmadas: number;
  margenBruto: number;
  cantidadVentasConfirmadas: number;
  alertasStockBajo: AlertaStockBajoDto[];
}

export interface ProblemDetails {
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
}

