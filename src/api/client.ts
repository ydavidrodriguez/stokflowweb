import type {
  CompraDto,
  DashboardDto,
  EstadoDocumento,
  LineaCompraDto,
  LineaVentaDto,
  MovimientoInventarioDto,
  ProblemDetails,
  ProductoDto,
  TerceroDto,
  TipoMovimiento,
  TipoTercero,
  VentaDto,
} from '../types/api';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

export class ApiError extends Error {
  status: number;
  title?: string;

  constructor(status: number, message: string, title?: string) {
    super(message);
    this.status = status;
    this.title = title;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Error HTTP ${response.status}`;
    let title: string | undefined;

    try {
      const problem = (await response.json()) as ProblemDetails;
      title = problem.title;
      if (problem.errors) {
        const flat = Object.values(problem.errors).flat();
        message = flat.length > 0 ? flat.join(' ') : problem.detail ?? message;
      } else if (problem.detail) {
        message = problem.detail;
      } else if (problem.title) {
        message = problem.title;
      }
    } catch {
      // keep fallback message
    }

    throw new ApiError(response.status, message, title);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function toQuery(params: Record<string, string | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  dashboard: {
    obtener: (desde?: string, hasta?: string) =>
      request<DashboardDto>(`/api/dashboard${toQuery({ desde, hasta })}`),
  },

  productos: {
    listar: (busqueda?: string, soloActivos?: boolean) =>
      request<ProductoDto[]>(`/api/productos${toQuery({ busqueda, soloActivos })}`),
    crear: (body: { sku: string; nombre: string; precioVenta: number; stockMinimo: number }) =>
      request<ProductoDto>('/api/productos', { method: 'POST', body: JSON.stringify(body) }),
    actualizar: (id: string, body: { sku: string; nombre: string; precioVenta: number; stockMinimo: number }) =>
      request<ProductoDto>(`/api/productos/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    cambiarEstado: (id: string, activo: boolean) =>
      request<ProductoDto>(`/api/productos/${id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ activo }),
      }),
  },

  terceros: {
    listar: (busqueda?: string, tipo?: TipoTercero, soloActivos?: boolean) =>
      request<TerceroDto[]>(`/api/terceros${toQuery({ busqueda, tipo, soloActivos })}`),
    crear: (body: { documento: string; nombre: string; tipo: TipoTercero }) =>
      request<TerceroDto>('/api/terceros', { method: 'POST', body: JSON.stringify(body) }),
    actualizar: (id: string, body: { documento: string; nombre: string; tipo: TipoTercero }) =>
      request<TerceroDto>(`/api/terceros/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    cambiarEstado: (id: string, activo: boolean) =>
      request<TerceroDto>(`/api/terceros/${id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ activo }),
      }),
  },

  compras: {
    listar: (estado?: EstadoDocumento, proveedorId?: string) =>
      request<CompraDto[]>(`/api/compras${toQuery({ estado, proveedorId })}`),
    crear: (body: { proveedorId: string; lineas: LineaCompraDto[] }) =>
      request<CompraDto>('/api/compras', { method: 'POST', body: JSON.stringify(body) }),
    actualizar: (id: string, body: { proveedorId: string; lineas: LineaCompraDto[] }) =>
      request<CompraDto>(`/api/compras/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    eliminar: (id: string) => request<void>(`/api/compras/${id}`, { method: 'DELETE' }),
    confirmar: (id: string) => request<CompraDto>(`/api/compras/${id}/confirmar`, { method: 'POST' }),
    anular: (id: string, motivo: string) =>
      request<CompraDto>(`/api/compras/${id}/anular`, {
        method: 'POST',
        body: JSON.stringify({ motivo }),
      }),
  },

  ventas: {
    listar: (estado?: EstadoDocumento, clienteId?: string) =>
      request<VentaDto[]>(`/api/ventas${toQuery({ estado, clienteId })}`),
    crear: (body: { clienteId: string; lineas: LineaVentaDto[] }) =>
      request<VentaDto>('/api/ventas', { method: 'POST', body: JSON.stringify(body) }),
    actualizar: (id: string, body: { clienteId: string; lineas: LineaVentaDto[] }) =>
      request<VentaDto>(`/api/ventas/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    eliminar: (id: string) => request<void>(`/api/ventas/${id}`, { method: 'DELETE' }),
    confirmar: (id: string) => request<VentaDto>(`/api/ventas/${id}/confirmar`, { method: 'POST' }),
    anular: (id: string, motivo: string) =>
      request<VentaDto>(`/api/ventas/${id}/anular`, {
        method: 'POST',
        body: JSON.stringify({ motivo }),
      }),
  },

  kardex: {
    listar: (productoId?: string, tipo?: TipoMovimiento, desde?: string, hasta?: string) =>
      request<MovimientoInventarioDto[]>(
        `/api/kardex${toQuery({ productoId, tipo, desde, hasta })}`,
      ),
  },
};

