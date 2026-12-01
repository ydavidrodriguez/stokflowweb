import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Power } from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import type { ProductoDto } from '../types/api';
import { formatCost, formatMoney, formatQty } from '../utils/format';

export function ProductosPage() {
  const queryClient = useQueryClient();
  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState<'todos' | 'activos' | 'inactivos'>('todos');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<ProductoDto | null>(null);

  const [sku, setSku] = useState('');
  const [nombre, setNombre] = useState('');
  const [precioVenta, setPrecioVenta] = useState('0');
  const [stockMinimo, setStockMinimo] = useState('0');

  const soloActivos = filtroActivo === 'todos' ? undefined : filtroActivo === 'activos';

  const { data: productos = [], isLoading } = useQuery({
    queryKey: ['productos', busqueda, soloActivos],
    queryFn: () => api.productos.listar(busqueda || undefined, soloActivos),
  });

  const guardarMutation = useMutation({
    mutationFn: () => {
      const payload = {
        sku,
        nombre,
        precioVenta: Number(precioVenta),
        stockMinimo: Number(stockMinimo),
      };
      return editando
        ? api.productos.actualizar(editando.id, payload)
        : api.productos.crear(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['productos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setModalOpen(false);
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const toggleEstadoMutation = useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
      api.productos.cambiarEstado(id, activo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['productos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  function abrirCrear() {
    setEditando(null);
    setSku('');
    setNombre('');
    setPrecioVenta('0');
    setStockMinimo('0');
    setErrorMsg(null);
    setModalOpen(true);
  }

  function abrirEditar(p: ProductoDto) {
    setEditando(p);
    setSku(p.sku);
    setNombre(p.nombre);
    setPrecioVenta(String(p.precioVenta));
    setStockMinimo(String(p.stockMinimo));
    setErrorMsg(null);
    setModalOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    guardarMutation.mutate();
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Productos</h1>
          <p className="page-subtitle">Maestro de inventario con costo promedio ponderado y control de stock.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={abrirCrear}>
          <Plus size={16} />
          Nuevo Producto
        </button>
      </div>

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg(null)} />

      <div className="card">
        <div className="toolbar">
          <input
            className="input"
            placeholder="Buscar por SKU o nombre..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            style={{ minWidth: 260 }}
          />
          <select
            className="select"
            value={filtroActivo}
            onChange={(e) => setFiltroActivo(e.target.value as 'todos' | 'activos' | 'inactivos')}
          >
            <option value="todos">Todos</option>
            <option value="activos">Solo activos</option>
            <option value="inactivos">Solo inactivos</option>
          </select>
        </div>

        {isLoading ? (
          <div className="empty">Cargando productos...</div>
        ) : productos.length === 0 ? (
          <div className="empty">No hay productos registrados.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Nombre</th>
                  <th className="num">Precio Venta</th>
                  <th className="num">CPP</th>
                  <th className="num">Stock</th>
                  <th className="num">Mínimo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.sku}</strong></td>
                    <td>{p.nombre}</td>
                    <td className="num">{formatMoney(p.precioVenta)}</td>
                    <td className="num">{formatCost(p.costoPromedio)}</td>
                    <td className="num">
                      <span className={`badge ${p.stockActual <= p.stockMinimo ? 'badge-warning' : 'badge-neutral'}`}>
                        {formatQty(p.stockActual)}
                      </span>
                    </td>
                    <td className="num">{formatQty(p.stockMinimo)}</td>
                    <td>
                      <span className={`badge ${p.activo ? 'badge-success' : 'badge-danger'}`}>
                        {p.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn btn-sm" onClick={() => abrirEditar(p)}>
                          <Pencil size={13} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => toggleEstadoMutation.mutate({ id: p.id, activo: !p.activo })}
                        >
                          <Power size={13} />
                          {p.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>{editando ? 'Editar Producto' : 'Nuevo Producto'}</h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="field">
                  <label>SKU</label>
                  <input className="input" required value={sku} onChange={(e) => setSku(e.target.value)} />
                </div>
                <div className="field">
                  <label>Nombre</label>
                  <input className="input" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
                </div>
                <div className="field">
                  <label>Precio de Venta (COP)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={precioVenta}
                    onChange={(e) => setPrecioVenta(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Stock Mínimo</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.001"
                    required
                    value={stockMinimo}
                    onChange={(e) => setStockMinimo(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={guardarMutation.isPending}>
                  {guardarMutation.isPending ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

