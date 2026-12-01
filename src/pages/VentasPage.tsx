import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import type { EstadoDocumento, LineaVentaDto, VentaDto } from '../types/api';
import { formatDateTime, formatMoney, formatQty } from '../utils/format';

function estadoBadge(estado: EstadoDocumento) {
  if (estado === 'Confirmada') return 'badge-success';
  if (estado === 'Anulada') return 'badge-danger';
  return 'badge-warning';
}

export function VentasPage() {
  const queryClient = useQueryClient();
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoDocumento | ''>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<VentaDto | null>(null);
  const [clienteId, setClienteId] = useState('');
  const [lineas, setLineas] = useState<LineaVentaDto[]>([]);

  const [anularTarget, setAnularTarget] = useState<VentaDto | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState('');

  const { data: ventas = [], isLoading } = useQuery({
    queryKey: ['ventas', estadoFiltro],
    queryFn: () => api.ventas.listar(estadoFiltro || undefined),
  });

  const { data: clientes = [] } = useQuery({
    queryKey: ['terceros', 'clientes-activos'],
    queryFn: () => api.terceros.listar(undefined, 'Cliente', true),
  });

  const { data: productos = [] } = useQuery({
    queryKey: ['productos', 'activos'],
    queryFn: () => api.productos.listar(undefined, true),
  });

  function invalidarTodo() {
    queryClient.invalidateQueries({ queryKey: ['ventas'] });
    queryClient.invalidateQueries({ queryKey: ['productos'] });
    queryClient.invalidateQueries({ queryKey: ['kardex'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }

  const guardarMutation = useMutation({
    mutationFn: () => {
      const payload = { clienteId, lineas };
      return editando
        ? api.ventas.actualizar(editando.id, payload)
        : api.ventas.crear(payload);
    },
    onSuccess: () => {
      invalidarTodo();
      setModalOpen(false);
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: string) => api.ventas.eliminar(id),
    onSuccess: () => {
      invalidarTodo();
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const confirmarMutation = useMutation({
    mutationFn: (id: string) => api.ventas.confirmar(id),
    onSuccess: () => {
      invalidarTodo();
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const anularMutation = useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) => api.ventas.anular(id, motivo),
    onSuccess: () => {
      invalidarTodo();
      setAnularTarget(null);
      setMotivoAnulacion('');
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  function abrirCrear() {
    const primerProducto = productos[0];
    setEditando(null);
    setClienteId(clientes[0]?.id ?? '');
    setLineas([
      {
        productoId: primerProducto?.id ?? '',
        cantidad: 1,
        precioUnitario: primerProducto?.precioVenta ?? 0,
      },
    ]);
    setErrorMsg(null);
    setModalOpen(true);
  }

  function abrirEditar(v: VentaDto) {
    setEditando(v);
    setClienteId(v.clienteId);
    setLineas(
      v.detalles.map((d) => ({
        productoId: d.productoId,
        cantidad: d.cantidad,
        precioUnitario: d.precioUnitario,
      })),
    );
    setErrorMsg(null);
    setModalOpen(true);
  }

  function actualizarLinea(index: number, patch: Partial<LineaVentaDto>) {
    setLineas((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function seleccionarProducto(index: number, prodId: string) {
    const prod = productos.find((p) => p.id === prodId);
    actualizarLinea(index, {
      productoId: prodId,
      precioUnitario: prod ? prod.precioVenta : 0,
    });
  }

  function agregarLinea() {
    const prod = productos[0];
    setLineas((prev) => [
      ...prev,
      { productoId: prod?.id ?? '', cantidad: 1, precioUnitario: prod?.precioVenta ?? 0 },
    ]);
  }

  function quitarLinea(index: number) {
    setLineas((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    guardarMutation.mutate();
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Ventas</h1>
          <p className="page-subtitle">Salidas de inventario con control estricto de stock y snapshot de CPP.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={abrirCrear}>
          <Plus size={16} />
          Nueva Venta
        </button>
      </div>

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg(null)} />

      <div className="card">
        <div className="toolbar">
          <select
            className="select"
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value as EstadoDocumento | '')}
          >
            <option value="">Todos los estados</option>
            <option value="Borrador">Borrador</option>
            <option value="Confirmada">Confirmada</option>
            <option value="Anulada">Anulada</option>
          </select>
        </div>

        {isLoading ? (
          <div className="empty">Cargando ventas...</div>
        ) : ventas.length === 0 ? (
          <div className="empty">No hay ventas registradas.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Cliente</th>
                  <th>Estado</th>
                  <th>Líneas</th>
                  <th className="num">Total</th>
                  <th className="num">Costo</th>
                  <th>Confirmación</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ventas.map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.numero}</strong></td>
                    <td>{v.clienteNombre}</td>
                    <td>
                      <span className={`badge ${estadoBadge(v.estado)}`}>{v.estado}</span>
                      {v.motivoAnulacion && (
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                          Motivo: {v.motivoAnulacion}
                        </div>
                      )}
                    </td>
                    <td>
                      {v.detalles.map((d) => (
                        <div key={d.id} style={{ fontSize: 12 }}>
                          {d.productoSku} × {formatQty(d.cantidad)} @ {formatMoney(d.precioUnitario)}
                        </div>
                      ))}
                    </td>
                    <td className="num"><strong>{formatMoney(v.total)}</strong></td>
                    <td className="num">{formatMoney(v.costoTotal)}</td>
                    <td>{formatDateTime(v.fechaConfirmacion)}</td>
                    <td>
                      <div className="actions-cell">
                        {v.estado === 'Borrador' && (
                          <>
                            <button type="button" className="btn btn-sm" onClick={() => abrirEditar(v)}>
                              <Pencil size={13} />
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              disabled={confirmarMutation.isPending}
                              onClick={() => confirmarMutation.mutate(v.id)}
                            >
                              <CheckCircle size={13} />
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => eliminarMutation.mutate(v.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                        {v.estado === 'Confirmada' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => {
                              setAnularTarget(v);
                              setMotivoAnulacion('');
                            }}
                          >
                            <Ban size={13} />
                            Anular
                          </button>
                        )}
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
          <div className="modal">
            <div className="modal-header">
              <h3>{editando ? `Editar ${editando.numero}` : 'Nueva Venta (Borrador)'}</h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Cliente</label>
                <select
                  className="select"
                  required
                  value={clienteId}
                  onChange={(e) => setClienteId(e.target.value)}
                >
                  <option value="">Seleccione un cliente...</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.documento} — {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13 }}>Líneas de venta</strong>
                <button type="button" className="btn btn-sm" onClick={agregarLinea}>
                  <Plus size={13} />
                  Agregar línea
                </button>
              </div>

              {lineas.map((linea, idx) => (
                <div key={idx} className="line-row">
                  <div className="field">
                    <label>Producto</label>
                    <select
                      className="select"
                      required
                      value={linea.productoId}
                      onChange={(e) => seleccionarProducto(idx, e.target.value)}
                    >
                      <option value="">Seleccione...</option>
                      {productos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.nombre} (Stock: {formatQty(p.stockActual)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Cantidad</label>
                    <input
                      className="input"
                      type="number"
                      min="0.001"
                      step="0.001"
                      required
                      value={linea.cantidad}
                      onChange={(e) => actualizarLinea(idx, { cantidad: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Precio Unit.</label>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={linea.precioUnitario}
                      onChange={(e) => actualizarLinea(idx, { precioUnitario: Number(e.target.value) })}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    disabled={lineas.length <= 1}
                    onClick={() => quitarLinea(idx)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}

              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={guardarMutation.isPending}>
                  {guardarMutation.isPending ? 'Guardando...' : 'Guardar Borrador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {anularTarget && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3>Anular Venta {anularTarget.numero}</h3>
            </div>
            <div className="field">
              <label>Motivo de anulación</label>
              <textarea
                className="textarea"
                rows={3}
                required
                value={motivoAnulacion}
                onChange={(e) => setMotivoAnulacion(e.target.value)}
                placeholder="Describe el motivo..."
              />
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setAnularTarget(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={!motivoAnulacion.trim() || anularMutation.isPending}
                onClick={() => anularMutation.mutate({ id: anularTarget.id, motivo: motivoAnulacion })}
              >
                {anularMutation.isPending ? 'Anulando...' : 'Confirmar Anulación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

