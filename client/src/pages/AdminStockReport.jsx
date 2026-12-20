import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api.js';

const money = (value) => Number(value || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sortText = (a, b) => String(a || '').localeCompare(String(b || ''), 'es', { numeric: true, sensitivity: 'base' });
const PAGE_SIZE = 20;

export default function AdminStockReport() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sort, setSort] = useState('codigo');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('todos');
  const [details, setDetails] = useState(true);
  const [page, setPage] = useState(1);

  async function reload() {
    setLoading(true);
    setError('');
    try { setReport(await apiGet('/api/admin/reports/stock', true)); }
    catch (err) { setError(err.message || 'No se pudo cargar el informe'); }
    finally { setLoading(false); }
  }
  useEffect(() => { reload(); }, []);

  const products = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (report?.items || [])
      .filter((p) => {
        if (status === 'publicados' && !p.publicado) return false;
        if (status === 'ocultos' && p.publicado) return false;
        if (status === 'con-stock' && p.cantidad === 0) return false;
        if (status === 'sin-stock' && p.cantidad > 0) return false;
        return !query || [p.codigo, p.nombre, p.tipo, ...(p.categorias || [])].join(' ').toLowerCase().includes(query);
      })
      .sort((a, b) => sortText(a[sort], b[sort]) || sortText(a.codigo, b.codigo));
  }, [report, sort, search, status]);

  const totals = useMemo(() => {
    const t = products.reduce((acc, p) => {
      acc.unidades += p.cantidad;
      acc.compra += p.valorCompra;
      acc.venta += p.valorVenta;
      return acc;
    }, { unidades: 0, compra: 0, venta: 0 });
    return { ...t, diferencia: t.venta - t.compra };
  }, [products]);
  const pages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const shown = products.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const changeFilter = (setter) => (value) => { setter(value); setPage(1); };

  function renderRows(items) {
    return items.map((p) => (
      <tbody key={p.id}>
        <tr className="ad-report-product">
          <td><strong>{p.codigo}</strong></td>
          <td><strong>{p.nombre}</strong><small>{p.tipo || 'Sin tipo'} · {p.publicado ? 'Publicado' : 'Oculto'}{p.enOferta ? ' · Oferta' : ''}</small></td>
          <td className="ad-num">{p.cantidad}</td>
          <td className="ad-num">{money(p.precioCompra)}</td>
          <td className="ad-num">{money(p.precioVenta)}</td>
          <td className="ad-num">{money(p.valorCompra)}</td>
          <td className="ad-num">{money(p.valorVenta)}</td>
        </tr>
        {details && p.variantes.map((v, i) => (
          <tr key={`${p.id}-${v.sku}-${i}`} className="ad-report-variant">
            <td />
            <td>↳ {v.talle} / {v.color}{v.sku ? ` · ${v.sku}` : ''}</td>
            <td className="ad-num">{v.cantidad}</td>
            <td className="ad-num">—</td><td className="ad-num">—</td>
            <td className="ad-num">{money(v.valorCompra)}</td>
            <td className="ad-num">{money(v.valorVenta)}</td>
          </tr>
        ))}
      </tbody>
    ));
  }
  const tableHead = (
    <thead><tr>
      <th>Código</th><th>Prenda / variante</th><th className="ad-num">Cant.</th>
      <th className="ad-num">P. compra</th><th className="ad-num">P. venta</th>
      <th className="ad-num">Valor compra</th><th className="ad-num">Valor venta</th>
    </tr></thead>
  );

  return (
    <main className="ad-report-page">
      <div className="ad-report-screen">
        <div className="ad-report-top"><div><p className="ad-report-eyebrow">ADELINE · ADMINISTRACIÓN</p><h1>Stock valorizado</h1><p>Existencias al precio de compra y al precio de venta vigente.</p></div>
          <div className="ad-report-actions"><Link to="/admin/productos">Volver a productos</Link><button onClick={reload} disabled={loading}>Actualizar</button><button className="ad-report-primary" disabled={loading || !report} onClick={() => window.print()}>Imprimir / Guardar PDF</button></div>
        </div>
        {error && <p className="checkout-error">{error}</p>}
        {loading ? <p>Cargando inventario…</p> : report && <>
          <div className="ad-report-stats">
            <article><span>Prendas / códigos</span><strong>{products.length}</strong></article>
            <article><span>Unidades disponibles</span><strong>{totals.unidades}</strong></article>
            <article><span>Stock a costo (ARS)</span><strong>{money(totals.compra)}</strong></article>
            <article><span>Stock a venta (ARS)</span><strong>{money(totals.venta)}</strong></article>
            <article><span>Diferencia potencial (ARS)</span><strong>{money(totals.diferencia)}</strong></article>
          </div>
          <div className="ad-report-toolbar">
            <label>Buscar<input type="search" value={search} placeholder="Código, nombre o categoría" onChange={(e) => changeFilter(setSearch)(e.target.value)} /></label>
            <label>Ordenar por<select value={sort} onChange={(e) => changeFilter(setSort)(e.target.value)}><option value="codigo">Código</option><option value="nombre">Alfabético (nombre)</option></select></label>
            <label>Ver<select value={status} onChange={(e) => changeFilter(setStatus)(e.target.value)}><option value="todos">Todos</option><option value="publicados">Publicados</option><option value="ocultos">Ocultos</option><option value="con-stock">Con stock</option><option value="sin-stock">Sin stock</option></select></label>
            <label className="ad-report-checkbox"><input type="checkbox" checked={details} onChange={(e) => setDetails(e.target.checked)}/> Detalle por talle y color</label>
          </div>
          <p className="ad-report-note">Datos al {new Date(report.generatedAt).toLocaleString('es-AR')}. Incluye productos ocultos. El valor de venta contempla rebajas activas; la diferencia no es ganancia realizada y no descuenta gastos ni impuestos.</p>
          <div className="ad-report-scroll"><table className="ad-report-table">{tableHead}{renderRows(shown)}</table></div>
          <div className="ad-report-pager"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {Math.min(page, pages)} de {pages} · {products.length} prendas</span><button disabled={page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button></div>
        </>}
      </div>
      {report && <div className="ad-report-print">
        <h1>ADELINE · Informe de stock valorizado</h1>
        <p>Fecha: {new Date(report.generatedAt).toLocaleString('es-AR')} · Orden: {sort === 'codigo' ? 'Código' : 'Nombre'} · Filtro: {status} {search ? `· Búsqueda: ${search}` : ''}</p>
        <p>Prendas: {products.length} · Unidades: {totals.unidades} · Valor compra: ARS {money(totals.compra)} · Valor venta: ARS {money(totals.venta)} · Diferencia potencial: ARS {money(totals.diferencia)}</p>
        <table className="ad-report-table">{tableHead}{renderRows(products)}</table>
        <p className="ad-report-footnote">Valores basados en existencias actuales. Precio de venta vigente con descuentos; no representan facturación ni utilidad realizada.</p>
      </div>}
    </main>
  );
}
