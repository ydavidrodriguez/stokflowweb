import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Power } from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import type { TerceroDto, TipoTercero } from '../types/api';

export function TercerosPage() {
  const queryClient = useQueryClient();
  const [busqueda, setBusqueda] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState<TipoTercero | ''>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<TerceroDto | null>(null);

  const [documento, setDocumento] = useState('');
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoTercero>('Proveedor');

  const { data: terceros = [], isLoading } = useQuery({
    queryKey: ['terceros', busqueda, tipoFiltro],
    queryFn: () => api.terceros.listar(busqueda || undefined, tipoFiltro || undefined),
  });

  const guardarMutation = useMutation({
    mutationFn: () => {
      const payload = { documento, nombre, tipo };
      return editando
        ? api.terceros.actualizar(editando.id, payload)
        : api.terceros.crear(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['terceros'] });
      setModalOpen(false);
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const toggleEstadoMutation = useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
      api.terceros.cambiarEstado(id, activo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['terceros'] });
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  function abrirCrear() {
    setEditando(null);
    setDocumento('');
    setNombre('');
    setTipo('Proveedor');
    setErrorMsg(null);
    setModalOpen(true);
  }

  function abrirEditar(t: TerceroDto) {
    setEditando(t);
    setDocumento(t.documento);
    setNombre(t.nombre);
    setTipo(t.tipo);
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
          <h1 className="page-title">Terceros</h1>
          <p className="page-subtitle">Proveedores y clientes habilitados para documentos de compra y venta.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={abrirCrear}>
          <Plus size={16} />
          Nuevo Tercero
        </button>
      </div>

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg(null)} />

      <div className="card">
        <div className="toolbar">
          <input
            className="input"
            placeholder="Buscar por documento o nombre..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            style={{ minWidth: 260 }}
          />
          <select
            className="select"
            value={tipoFiltro}
            onChange={(e) => setTipoFiltro(e.target.value as TipoTercero | '')}
          >
            <option value="">Todos los tipos</option>
            <option value="Proveedor">Proveedores</option>
            <option value="Cliente">Clientes</option>
            <option value="Ambos">Ambos</option>
          </select>
        </div>

        {isLoading ? (
          <div className="empty">Cargando terceros...</div>
        ) : terceros.length === 0 ? (
          <div className="empty">No hay terceros registrados.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Nombre</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {terceros.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.documento}</strong></td>
                    <td>{t.nombre}</td>
                    <td><span className="badge badge-neutral">{t.tipo}</span></td>
                    <td>
                      <span className={`badge ${t.activo ? 'badge-success' : 'badge-danger'}`}>
                        {t.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn btn-sm" onClick={() => abrirEditar(t)}>
                          <Pencil size={13} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => toggleEstadoMutation.mutate({ id: t.id, activo: !t.activo })}
                        >
                          <Power size={13} />
                          {t.activo ? 'Desactivar' : 'Activar'}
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
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3>{editando ? 'Editar Tercero' : 'Nuevo Tercero'}</h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="field">
                  <label>Documento / NIT</label>
                  <input className="input" required value={documento} onChange={(e) => setDocumento(e.target.value)} />
                </div>
                <div className="field">
                  <label>Nombre / Razón Social</label>
                  <input className="input" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
                </div>
                <div className="field">
                  <label>Tipo</label>
                  <select className="select" value={tipo} onChange={(e) => setTipo(e.target.value as TipoTercero)}>
                    <option value="Proveedor">Proveedor</option>
                    <option value="Cliente">Cliente</option>
                    <option value="Ambos">Ambos</option>
                  </select>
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

