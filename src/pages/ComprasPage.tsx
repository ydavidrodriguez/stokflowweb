import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import type { CompraDto, EstadoDocumento, LineaCompraDto } from '../types/api';
import { formatCost, formatDateTime, formatMoney, formatQty } from '../utils/format';

function estadoBadge(estado: EstadoDocumento) {
  if (estado === 'Confirmada') return 'badge-success';
  if (estado === 'Anulada') return 'badge-danger';
  return 'badge-warning';
}

export function ComprasPage() {
  const queryClient = useQueryClient();
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoDocumento | ''>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<CompraDto | null>(null);
  const [proveedorId, setProveedorId] = useState('');
  const [lineas, setLineas] = useState<LineaCompraDto[]>([]);

  const [anularTarget, setAnularTarget] = useState<CompraDto | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState('');

  const { data: compras = [], isLoading } = useQuery({
    queryKey: ['compras', estadoFiltro],
    queryFn: () => api.compras.listar(estadoFiltro || undefined),
  });

  const { data: proveedores = [] } = useQuery({
    queryKey: ['terceros', 'proveedores-activos'],
    queryFn: () => api.terceros.listar(undefined, 'Proveedor', true),
  });

  const { data: productos = [] } = useQuery({
    queryKey: ['productos', 'activos'],
    queryFn: () => api.productos.listar(undefined, true),
  });

  function invalidarTodo() {
    queryClient.invalidateQueries({ queryKey: ['compras'] });
    queryClient.invalidateQueries({ queryKey: ['productos'] });
    queryClient.invalidateQueries({ queryKey: ['kardex'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }

  const guardarMutation = useMutation({
    mutationFn: () => {
      const payload = { proveedorId, lineas };
      return editando
        ? api.compras.actualizar(editando.id, payload)
        : api.compras.crear(payload);
    },
    onSuccess: () => {
      invalidarTodo();
      setModalOpen(false);
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: string) => api.compras.eliminar(id),
    onSuccess: () => {
      invalidarTodo();
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const confirmarMutation = useMutation({
    mutationFn: (id: string) => api.compras.confirmar(id),
    onSuccess: () => {
      invalidarTodo();
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const anularMutation = useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) => api.compras.anular(id, motivo),
    onSuccess: () => {
      invalidarTodo();
      setAnularTarget(null);
      setMotivoAnulacion('');
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  function abrirCrear() {
    setEditando(null);
    setProveedorId(proveedores[0]?.id ?? '');
    setLineas([{ productoId: productos[0]?.id ?? '', cantidad: 1, costoUnitario: 0 }]);
    setErrorMsg(null);
    setModalOpen(true);
  }

  function abrirEditar(c: CompraDto) {
    setEditando(c);
    setProveedorId(c.proveedorId);
    setLineas(
      c.detalles.map((d) => ({
        productoId: d.productoId,
        cantidad: d.cantidad,
        costoUnitario: d.costoUnitario,
      })),
    );
    setErrorMsg(null);
    setModalOpen(true);
  }

  function actualizarLinea(index: number, patch: Partial<LineaCompraDto>) {
    setLineas((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function agregarLinea() {
    setLineas((prev) => [...prev, { productoId: productos[0]?.id ?? '', cantidad: 1, costoUnitario: 0 }]);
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
          <h1 className="page-title">Compras</h1>
          <p className="page-subtitle">Entradas de inventario: Borrador → Confirmada (recalcula CPP) → Anulada.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={abrirCrear}>
          <Plus size={16} />
          Nueva Compra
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
          <div className="empty">Cargando compras...</div>
        ) : compras.length === 0 ? (
          <div className="empty">No hay compras registradas.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Proveedor</th>
                  <th>Estado</th>
                  <th>Líneas</th>
                  <th className="num">Total</th>
                  <th>Confirmación</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {compras.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.numero}</strong></td>
                    <td>{c.proveedorNombre}</td>
                    <td>
                      <span className={`badge ${estadoBadge(c.estado)}`}>{c.estado}</span>
                      {c.motivoAnulacion && (
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                          Motivo: {c.motivoAnulacion}
                        </div>
                      )}
                    </td>
                    <td>
                      {c.detalles.map((d) => (
                        <div key={d.id} style={{ fontSize: 12 }}>
                          {d.productoSku} × {formatQty(d.cantidad)} @ {formatCost(d.costoUnitario)}
                        </div>
                      ))}
                    </td>
                    <td className="num"><strong>{formatMoney(c.total)}</strong></td>
                    <td>{formatDateTime(c.fechaConfirmacion)}</td>
                    <td>
                      <div className="actions-cell">
                        {c.estado === 'Borrador' && (
                          <>
                            <button type="button" className="btn btn-sm" onClick={() => abrirEditar(c)}>
                              <Pencil size={13} />
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              disabled={confirmarMutation.isPending}
                              onClick={() => confirmarMutation.mutate(c.id)}
                            >
                              <CheckCircle size={13} />
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => eliminarMutation.mutate(c.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                        {c.estado === 'Confirmada' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => {
                              setAnularTarget(c);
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
              <h3>{editando ? `Editar ${editando.numero}` : 'Nueva Compra (Borrador)'}</h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Proveedor</label>
                <select
                  className="select"
                  required
                  value={proveedorId}
                  onChange={(e) => setProveedorId(e.target.value)}
                >
                  <option value="">Seleccione un proveedor...</option>
                  {proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.documento} — {p.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13 }}>Líneas de compra</strong>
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
                      onChange={(e) => actualizarLinea(idx, { productoId: e.target.value })}
                    >
                      <option value="">Seleccione...</option>
                      {productos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.nombre}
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
                    <label>Costo Unit.</label>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      step="0.0001"
                      required
                      value={linea.costoUnitario}
                      onChange={(e) => actualizarLinea(idx, { costoUnitario: Number(e.target.value) })}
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
              <h3>Anular Compra {anularTarget.numero}</h3>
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

