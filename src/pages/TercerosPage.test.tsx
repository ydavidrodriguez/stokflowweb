import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TercerosPage } from './TercerosPage';
import { api } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';

const sampleTercero = {
  id: 't1',
  documento: '900111222',
  nombre: 'Proveedor Uno',
  tipo: 'Proveedor' as const,
  activo: true,
  fechaCreacion: '2026-01-01T00:00:00Z',
};

describe('TercerosPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lista, filtra, crea, edita y cambia estado de terceros', async () => {
    vi.spyOn(api.terceros, 'listar').mockResolvedValue([sampleTercero]);
    const crearSpy = vi.spyOn(api.terceros, 'crear').mockResolvedValue(sampleTercero);
    const actualizarSpy = vi.spyOn(api.terceros, 'actualizar').mockResolvedValue(sampleTercero);
    const estadoSpy = vi.spyOn(api.terceros, 'cambiarEstado').mockResolvedValue({ ...sampleTercero, activo: false });

    renderWithProviders(<TercerosPage />);

    expect(await screen.findByText('Proveedor Uno')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Buscar por documento o nombre...'), { target: { value: '900' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Proveedor' } });

    await userEvent.click(screen.getByRole('button', { name: /Nuevo Tercero/i }));
    const inputs = document.querySelectorAll('.modal input');
    fireEvent.change(inputs[0], { target: { value: '800222' } });
    fireEvent.change(inputs[1], { target: { value: 'Cliente Dos' } });
    const modalSelect = document.querySelector('.modal select')!;
    fireEvent.change(modalSelect, { target: { value: 'Cliente' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(crearSpy).toHaveBeenCalledOnce();

    await userEvent.click(screen.getByRole('button', { name: /Editar/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(actualizarSpy).toHaveBeenCalledOnce();

    await userEvent.click(screen.getByRole('button', { name: /Desactivar/i }));
    expect(estadoSpy).toHaveBeenCalledWith('t1', false);
  });

  it('maneja errores y cancelación del modal', async () => {
    vi.spyOn(api.terceros, 'listar').mockResolvedValue([sampleTercero]);
    vi.spyOn(api.terceros, 'crear').mockRejectedValue(new Error('Documento duplicado'));
    vi.spyOn(api.terceros, 'cambiarEstado').mockRejectedValue(new Error('Error estado'));

    renderWithProviders(<TercerosPage />);
    expect(await screen.findByText('Proveedor Uno')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Desactivar/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Error estado');
    await userEvent.click(screen.getByLabelText('Cerrar'));

    await userEvent.click(screen.getByRole('button', { name: /Nuevo Tercero/i }));
    const inputs = document.querySelectorAll('.modal input');
    fireEvent.change(inputs[0], { target: { value: '900111222' } });
    fireEvent.change(inputs[1], { target: { value: 'Dup' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Documento duplicado');

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  });
});
