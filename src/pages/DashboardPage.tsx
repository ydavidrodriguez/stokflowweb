import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { formatMoney, formatQty } from '../utils/format';

export function DashboardPage() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard', desde, hasta],
    queryFn: () =>
      api.dashboard.obtener(
        desde ? new Date(`${desde}T00:00:00Z`).toISOString() : undefined,
        hasta ? new Date(`${hasta}T23:59:59Z`).toISOString() : undefined,
      ),
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Resumen operativo — solo contabiliza compras y ventas confirmadas.
          </p>
        </div>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <input
            type="date"
            className="input"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
            aria-label="Desde"
          />
          <input
            type="date"
            className="input"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
            aria-label="Hasta"
          />
          {(desde || hasta) && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setDesde('');
                setHasta('');
              }}
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      <ErrorBanner message={error ? (error as Error).message : null} />

      {isLoading || !data ? (
        <div className="card">Cargando resumen...</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Valorización de Inventario</div>
              <div className="kpi-value">{formatMoney(data.valorizacionInventario)}</div>
              <div className="kpi-meta">{data.totalProductosActivos} productos activos</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Compras Confirmadas</div>
              <div className="kpi-value">{formatMoney(data.totalComprasConfirmadas)}</div>
              <div className="kpi-meta">{data.cantidadComprasConfirmadas} documentos</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Ventas Confirmadas</div>
              <div className="kpi-value">{formatMoney(data.totalVentasConfirmadas)}</div>
              <div className="kpi-meta">
                {data.cantidadVentasConfirmadas} documentos · Costo {formatMoney(data.costoTotalVentasConfirmadas)}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Margen Bruto</div>
              <div className="kpi-value" style={{ color: data.margenBruto >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {formatMoney(data.margenBruto)}
              </div>
              <div className="kpi-meta">{data.productosBajoStockMinimo} alertas de stock mínimo</div>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <AlertTriangle size={18} color="var(--warning)" />
              <h2 style={{ margin: 0, fontSize: 16 }}>Alertas de Stock Bajo Mínimo</h2>
            </div>
            {data.alertasStockBajo.length === 0 ? (
              <div className="empty">No hay productos por debajo del stock mínimo.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Producto</th>
                      <th className="num">Stock Actual</th>
                      <th className="num">Stock Mínimo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.alertasStockBajo.map((a) => (
                      <tr key={a.productoId}>
                        <td><strong>{a.sku}</strong></td>
                        <td>{a.nombre}</td>
                        <td className="num">
                          <span className="badge badge-danger">{formatQty(a.stockActual)}</span>
                        </td>
                        <td className="num">{formatQty(a.stockMinimo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

