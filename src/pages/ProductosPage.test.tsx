import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductosPage } from './ProductosPage';
import { api } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';

const sampleProducto = {
  id: 'p1',
  sku: 'SKU-1',
  nombre: 'Teclado',
  precioVenta: 120000,
  costoPromedio: 80000,
  stockActual: 5,
  stockMinimo: 2,
  activo: true,
  fechaCreacion: '2026-01-01T00:00:00Z',
};

describe('ProductosPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lista, filtra, crea, edita y cambia estado de productos', async () => {
    vi.spyOn(api.productos, 'listar').mockResolvedValue([sampleProducto]);
    const crearSpy = vi.spyOn(api.productos, 'crear').mockResolvedValue(sampleProducto);
    const actualizarSpy = vi.spyOn(api.productos, 'actualizar').mockResolvedValue(sampleProducto);
    const estadoSpy = vi.spyOn(api.productos, 'cambiarEstado').mockResolvedValue({ ...sampleProducto, activo: false });

    renderWithProviders(<ProductosPage />);

    expect(await screen.findByText('Teclado')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Buscar por SKU o nombre...'), { target: { value: 'SKU' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'activos' } });

    // Crear
    await userEvent.click(screen.getByRole('button', { name: /Nuevo Producto/i }));
    const inputs = document.querySelectorAll('.modal input');
    fireEvent.change(inputs[0], { target: { value: 'SKU-2' } });
    fireEvent.change(inputs[1], { target: { value: 'Mouse' } });
    fireEvent.change(inputs[2], { target: { value: '50000' } });
    fireEvent.change(inputs[3], { target: { value: '3' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(crearSpy).toHaveBeenCalledOnce();

    // Editar
    await userEvent.click(screen.getByRole('button', { name: /Editar/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(actualizarSpy).toHaveBeenCalledOnce();

    // Desactivar
    await userEvent.click(screen.getByRole('button', { name: /Desactivar/i }));
    expect(estadoSpy).toHaveBeenCalledWith('p1', false);
  });

  it('muestra error banner cuando falla crear', async () => {
    vi.spyOn(api.productos, 'listar').mockResolvedValue([]);
    vi.spyOn(api.productos, 'crear').mockRejectedValue(new Error('SKU duplicado'));

    renderWithProviders(<ProductosPage />);
    expect(await screen.findByText('No hay productos registrados.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Nuevo Producto/i }));
    const inputs = document.querySelectorAll('.modal input');
    fireEvent.change(inputs[0], { target: { value: 'SKU-1' } });
    fireEvent.change(inputs[1], { target: { value: 'Teclado' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('SKU duplicado');
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  });
});

