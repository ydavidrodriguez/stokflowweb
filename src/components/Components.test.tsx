import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBanner } from './ErrorBanner';
import { Layout } from './Layout';
import { App } from '../App';
import { renderWithProviders } from '../test/renderWithProviders';
import { api } from '../api/client';

describe('Core UI components', () => {
  it('ErrorBanner renderiza y permite cerrar', async () => {
    const { container } = render(<ErrorBanner message={null} />);
    expect(container).toBeEmptyDOMElement();

    const onDismiss = vi.fn();
    render(<ErrorBanner message="Stock insuficiente" onDismiss={onDismiss} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Stock insuficiente');

    await userEvent.click(screen.getByLabelText('Cerrar'));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('Layout muestra navegación completa', () => {
    renderWithProviders(<Layout />);
    expect(screen.getByText('StockFlow')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Productos')).toBeInTheDocument();
    expect(screen.getByText('Terceros')).toBeInTheDocument();
    expect(screen.getByText('Compras')).toBeInTheDocument();
    expect(screen.getByText('Ventas')).toBeInTheDocument();
    expect(screen.getByText('Kardex')).toBeInTheDocument();
  });

  it('App renderiza la ruta raíz', async () => {
    vi.spyOn(api.dashboard, 'obtener').mockResolvedValue({
      valorizacionInventario: 0,
      totalProductosActivos: 0,
      productosBajoStockMinimo: 0,
      totalComprasConfirmadas: 0,
      cantidadComprasConfirmadas: 0,
      totalVentasConfirmadas: 0,
      costoTotalVentasConfirmadas: 0,
      margenBruto: 0,
      cantidadVentasConfirmadas: 0,
      alertasStockBajo: [],
    });

    render(<App />);
    expect(await screen.findByText('Valorización de Inventario')).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});

