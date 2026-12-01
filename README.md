# StockFlow Web — Frontend (React + TypeScript + Vite)

Interfaz web para el sistema de **Inventario, Compras, Ventas, Kardex y Dashboard** de StockFlow.

- **Repositorio Backend (.NET 10 + PostgreSQL):** https://github.com/ydavidrodriguez/stockflow

---

## Stack técnico

- **React 19 + TypeScript** (modo estricto)
- **Vite 6** (proxy `/api` → `http://localhost:5000` en desarrollo)
- **TanStack Query (React Query)** para caché e invalidación automática entre módulos
- **React Router 7** + **Lucide Icons**
- **Vitest + React Testing Library + `@vitest/coverage-v8`** (**96.73% cobertura de líneas**)

---

## Módulos implementados

- **Dashboard (`/`)**: valorización de inventario, compras/ventas confirmadas, margen bruto, alertas de stock mínimo y filtro por fechas.
- **Productos (`/productos`)**: listado, búsqueda, filtro activos/inactivos, crear, editar, activar/desactivar, CPP y stock actual.
- **Terceros (`/terceros`)**: proveedores, clientes y ambos; búsqueda, alta, edición y cambio de estado.
- **Compras (`/compras`)**: creación/edición/eliminación de borradores multi-línea, confirmación (actualiza stock y CPP) y anulación con motivo.
- **Ventas (`/ventas`)**: borradores multi-línea con sugerencia de `PrecioVenta` y stock disponible, confirmación con control de stock (`409`) y anulación con motivo.
- **Kardex (`/kardex`)**: consulta inmutable con filtros por producto, tipo y fechas, cantidades con signo (`+`/`-`), costo unitario y saldo resultante.

---

## Ejecución local

Requisitos: **Node.js 22+** y el backend corriendo en `http://localhost:5000`.

```bash
# 1. Instalar dependencias
npm ci

# 2. Iniciar servidor de desarrollo (http://localhost:5173)
npm run dev
```

Si tu API corre en otra URL, configura `.env` tomando como base `.env.example`:
```env
VITE_API_URL=http://localhost:5000
```

---

## Build y pruebas

```bash
# Chequeo de tipos TypeScript + build de producción
npm run build

# Pruebas unitarias
npm test

# Pruebas con reporte de cobertura (umbral >= 90%)
npm run test:coverage
```

