import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VentasPage } from './VentasPage';
import { api } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';
import type { VentaDto } from '../types/api';

const ventaBorrador: VentaDto = {
  id: 'v1',
  numero: 'VEN-0001',
  clienteId: 'cli1',
  clienteNombre: 'Cli Uno',
  estado: 'Borrador',
  total: 600,
  costoTotal: 0,
  fechaCreacion: '2026-01-01T00:00:00Z',
  detalles: [
    {
      id: 'vd1',
      productoId: 'p1',
      productoSku: 'SKU-1',
      productoNombre: 'Teclado',
      cantidad: 3,
      precioUnitario: 200,
      costoUnitarioSnapshot: 0,
      subtotal: 600,
    },
  ],
};

const ventaConfirmada: VentaDto = {
  ...ventaBorrador,
  id: 'v2',
  numero: 'VEN-0002',
  estado: 'Confirmada',
  costoTotal: 300,
  fechaConfirmacion: '2026-01-02T00:00:00Z',
};

describe('VentasPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('crea, edita, confirma, elimina y anula ventas', async () => {
    vi.spyOn(api.ventas, 'listar').mockResolvedValue([ventaBorrador, ventaConfirmada]);
    vi.spyOn(api.terceros, 'listar').mockResolvedValue([
      { id: 'cli1', documento: '100', nombre: 'Cli Uno', tipo: 'Cliente', activo: true, fechaCreacion: '2026-01-01T00:00:00Z' },
    ]);
    vi.spyOn(api.productos, 'listar').mockResolvedValue([
      { id: 'p1', sku: 'SKU-1', nombre: 'Teclado', precioVenta: 200, costoPromedio: 100, stockActual: 10, stockMinimo: 2, activo: true, fechaCreacion: '2026-01-01T00:00:00Z' },
    ]);

    const crearSpy = vi.spyOn(api.ventas, 'crear').mockResolvedValue(ventaBorrador);
    const actualizarSpy = vi.spyOn(api.ventas, 'actualizar').mockResolvedValue(ventaBorrador);
    const confirmarSpy = vi.spyOn(api.ventas, 'confirmar').mockResolvedValue(ventaConfirmada);
    const eliminarSpy = vi.spyOn(api.ventas, 'eliminar').mockResolvedValue(undefined);
    const anularSpy = vi.spyOn(api.ventas, 'anular').mockResolvedValue({ ...ventaConfirmada, estado: 'Anulada', motivoAnulacion: 'Devolución' });

    renderWithProviders(<VentasPage />);

    expect(await screen.findByText('VEN-0001')).toBeInTheDocument();
    expect(screen.getByText('VEN-0002')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Confirmada' } });

    // Crear
    await userEvent.click(screen.getByRole('button', { name: /Nueva Venta/i }));
    await userEvent.click(screen.getByRole('button', { name: /Agregar línea/i }));
    const selects = document.querySelectorAll('.modal select');
    fireEvent.change(selects[1], { target: { value: 'p1' } });
    const qtyInputs = document.querySelectorAll('.modal input[type="number"]');
    fireEvent.change(qtyInputs[0], { target: { value: '2' } });
    fireEvent.change(qtyInputs[1], { target: { value: '210' } });
    const removeBtns = document.querySelectorAll('.line-row button');
    await userEvent.click(removeBtns[1]);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Borrador' }));
    expect(crearSpy).toHaveBeenCalledOnce();

    // Editar
    await userEvent.click(screen.getByRole('button', { name: /Editar/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Borrador' }));
    expect(actualizarSpy).toHaveBeenCalledOnce();

    // Confirmar
    await userEvent.click(screen.getByRole('button', { name: /Confirmar/i }));
    expect(confirmarSpy).toHaveBeenCalledWith('v1');

    // Eliminar
    const trashBtn = document.querySelector('tbody .btn-danger')!;
    await userEvent.click(trashBtn);
    expect(eliminarSpy).toHaveBeenCalledWith('v1');

    // Anular
    await userEvent.click(screen.getByRole('button', { name: /Anular/i }));
    fireEvent.change(screen.getByPlaceholderText('Describe el motivo...'), { target: { value: 'Devolución' } });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar Anulación' }));
    expect(anularSpy).toHaveBeenCalledWith('v2', 'Devolución');
  });
});

