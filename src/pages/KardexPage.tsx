import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import type { TipoMovimiento } from '../types/api';
import { formatCost, formatDateTime, formatQty } from '../utils/format';

function esEntrada(tipo: TipoMovimiento) {
  return tipo === 'EntradaCompra' || tipo === 'EntradaAnulacionVenta';
}

function tipoBadge(tipo: TipoMovimiento) {
  return esEntrada(tipo) ? 'badge-success' : 'badge-danger';
}

export function KardexPage() {
  const [productoId, setProductoId] = useState('');
  const [tipo, setTipo] = useState<TipoMovimiento | ''>('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const { data: productos = [] } = useQuery({
    queryKey: ['productos', 'todos-kardex'],
    queryFn: () => api.productos.listar(),
  });

  const { data: movimientos = [], isLoading, error } = useQuery({
    queryKey: ['kardex', productoId, tipo, desde, hasta],
    queryFn: () =>
      api.kardex.listar(
        productoId || undefined,
        tipo || undefined,
        desde ? new Date(`${desde}T00:00:00Z`).toISOString() : undefined,
        hasta ? new Date(`${hasta}T23:59:59Z`).toISOString() : undefined,
      ),
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kardex</h1>
          <p className="page-subtitle">Libro mayor inmutable de entradas y salidas de inventario.</p>
        </div>
      </div>

      <ErrorBanner message={error ? (error as Error).message : null} />

      <div className="card">
        <div className="toolbar">
          <select
            className="select"
            value={productoId}
            onChange={(e) => setProductoId(e.target.value)}
            style={{ minWidth: 240 }}
          >
            <option value="">Todos los productos</option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.nombre}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoMovimiento | '')}
          >
            <option value="">Todos los movimientos</option>
            <option value="EntradaCompra">EntradaCompra</option>
            <option value="SalidaVenta">SalidaVenta</option>
            <option value="SalidaAnulacionCompra">SalidaAnulacionCompra</option>
            <option value="EntradaAnulacionVenta">EntradaAnulacionVenta</option>
          </select>

          <input type="date" className="input" value={desde} onChange={(e) => setDesde(e.target.value)} />
          <input type="date" className="input" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>

        {isLoading ? (
          <div className="empty">Cargando movimientos...</div>
        ) : movimientos.length === 0 ? (
          <div className="empty">No se registran movimientos para los filtros seleccionados.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Producto</th>
                  <th>Tipo</th>
                  <th>Documento</th>
                  <th className="num">Cantidad</th>
                  <th className="num">Costo Unit.</th>
                  <th className="num">Saldo Ant.</th>
                  <th className="num">Saldo Res.</th>
                </tr>
              </thead>
              <tbody>
                {movimientos.map((m) => (
                  <tr key={m.id}>
                    <td>{formatDateTime(m.fecha)}</td>
                    <td>
                      <strong>{m.productoSku}</strong> — {m.productoNombre}
                    </td>
                    <td>
                      <span className={`badge ${tipoBadge(m.tipoMovimiento)}`}>{m.tipoMovimiento}</span>
                    </td>
                    <td>
                      {m.documentoTipo} <strong>{m.documentoNumero}</strong>
                    </td>
                    <td
                      className="num"
                      style={{
                        color: esEntrada(m.tipoMovimiento) ? 'var(--success)' : 'var(--danger)',
                        fontWeight: 600,
                      }}
                    >
                      {esEntrada(m.tipoMovimiento) ? '+' : '-'}
                      {formatQty(m.cantidad)}
                    </td>
                    <td className="num">{formatCost(m.costoUnitario)}</td>
                    <td className="num">{formatQty(m.saldoAnterior)}</td>
                    <td className="num"><strong>{formatQty(m.saldoResultante)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

