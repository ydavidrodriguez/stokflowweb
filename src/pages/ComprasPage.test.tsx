import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComprasPage } from './ComprasPage';
import { api } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';
import type { CompraDto } from '../types/api';

const compraBorrador: CompraDto = {
  id: 'c1',
  numero: 'COM-0001',
  proveedorId: 'prov1',
  proveedorNombre: 'Prov Uno',
  estado: 'Borrador',
  total: 1000,
  fechaCreacion: '2026-01-01T00:00:00Z',
  detalles: [
    {
      id: 'd1',
      productoId: 'p1',
      productoSku: 'SKU-1',
      productoNombre: 'Teclado',
      cantidad: 10,
      costoUnitario: 100,
      subtotal: 1000,
    },
  ],
};

const compraConfirmada: CompraDto = {
  ...compraBorrador,
  id: 'c2',
  numero: 'COM-0002',
  estado: 'Confirmada',
  fechaConfirmacion: '2026-01-02T00:00:00Z',
};

describe('ComprasPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('crea, edita, confirma, elimina y anula compras', async () => {
    vi.spyOn(api.compras, 'listar').mockResolvedValue([compraBorrador, compraConfirmada]);
    vi.spyOn(api.terceros, 'listar').mockResolvedValue([
      { id: 'prov1', documento: '900', nombre: 'Prov Uno', tipo: 'Proveedor', activo: true, fechaCreacion: '2026-01-01T00:00:00Z' },
    ]);
    vi.spyOn(api.productos, 'listar').mockResolvedValue([
      { id: 'p1', sku: 'SKU-1', nombre: 'Teclado', precioVenta: 200, costoPromedio: 100, stockActual: 10, stockMinimo: 2, activo: true, fechaCreacion: '2026-01-01T00:00:00Z' },
    ]);

    const crearSpy = vi.spyOn(api.compras, 'crear').mockResolvedValue(compraBorrador);
    const actualizarSpy = vi.spyOn(api.compras, 'actualizar').mockResolvedValue(compraBorrador);
    const confirmarSpy = vi.spyOn(api.compras, 'confirmar').mockResolvedValue(compraConfirmada);
    const eliminarSpy = vi.spyOn(api.compras, 'eliminar').mockResolvedValue(undefined);
    const anularSpy = vi.spyOn(api.compras, 'anular').mockResolvedValue({ ...compraConfirmada, estado: 'Anulada', motivoAnulacion: 'Error' });

    renderWithProviders(<ComprasPage />);

    expect(await screen.findByText('COM-0001')).toBeInTheDocument();
    expect(screen.getByText('COM-0002')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Borrador' } });

    // Crear borrador con 2 líneas y quitar una
    await userEvent.click(screen.getByRole('button', { name: /Nueva Compra/i }));
    await userEvent.click(screen.getByRole('button', { name: /Agregar línea/i }));
    const qtyInputs = document.querySelectorAll('.modal input[type="number"]');
    fireEvent.change(qtyInputs[0], { target: { value: '5' } });
    fireEvent.change(qtyInputs[1], { target: { value: '120' } });
    const removeBtns = document.querySelectorAll('.line-row button');
    await userEvent.click(removeBtns[1]);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Borrador' }));
    expect(crearSpy).toHaveBeenCalledOnce();

    // Editar borrador
    await userEvent.click(screen.getByRole('button', { name: /Editar/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Borrador' }));
    expect(actualizarSpy).toHaveBeenCalledOnce();

    // Confirmar
    await userEvent.click(screen.getByRole('button', { name: /Confirmar/i }));
    expect(confirmarSpy).toHaveBeenCalledWith('c1');

    // Eliminar borrador
    const trashBtn = document.querySelector('tbody .btn-danger')!;
    await userEvent.click(trashBtn);
    expect(eliminarSpy).toHaveBeenCalledWith('c1');

    // Anular confirmada
    await userEvent.click(screen.getByRole('button', { name: /Anular/i }));
    fireEvent.change(screen.getByPlaceholderText('Describe el motivo...'), { target: { value: 'Error' } });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar Anulación' }));
    expect(anularSpy).toHaveBeenCalledWith('c2', 'Error');
  });

  it('muestra errores de mutaciones y permite cancelar modales', async () => {
    vi.spyOn(api.compras, 'listar').mockResolvedValue([compraBorrador, compraConfirmada]);
    vi.spyOn(api.terceros, 'listar').mockResolvedValue([
      { id: 'prov1', documento: '900', nombre: 'Prov Uno', tipo: 'Proveedor', activo: true, fechaCreacion: '2026-01-01T00:00:00Z' },
    ]);
    vi.spyOn(api.productos, 'listar').mockResolvedValue([
      { id: 'p1', sku: 'SKU-1', nombre: 'Teclado', precioVenta: 200, costoPromedio: 100, stockActual: 10, stockMinimo: 2, activo: true, fechaCreacion: '2026-01-01T00:00:00Z' },
    ]);

    vi.spyOn(api.compras, 'confirmar').mockRejectedValue(new Error('Error al confirmar'));
    vi.spyOn(api.compras, 'anular').mockRejectedValue(new Error('Stock insuficiente para anular'));

    renderWithProviders(<ComprasPage />);
    expect(await screen.findByText('COM-0001')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Confirmar/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Error al confirmar');
    await userEvent.click(screen.getByLabelText('Cerrar'));

    await userEvent.click(screen.getByRole('button', { name: /Nueva Compra/i }));
    const selects = document.querySelectorAll('.modal select');
    fireEvent.change(selects[0], { target: { value: 'prov1' } });
    fireEvent.change(selects[1], { target: { value: 'p1' } });
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await userEvent.click(screen.getByRole('button', { name: /Anular/i }));
    fireEvent.change(screen.getByPlaceholderText('Describe el motivo...'), { target: { value: 'Motivo' } });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar Anulación' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuficiente para anular');
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  });
});
