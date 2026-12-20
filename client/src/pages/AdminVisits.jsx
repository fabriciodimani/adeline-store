import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api.js';
export default function AdminVisits() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = () => { setLoading(true); setError(''); apiGet('/api/visits/stats', true).then(setStats).catch((e) => setError(e.message)).finally(() => setLoading(false)); };
  useEffect(() => { reload(); }, []);
  const max = Math.max(1, ...(stats?.days || []).map((d) => d.visits));
  return <main className="ad-report-page ad-visits-page">
    <div className="ad-report-top"><div><p className="ad-report-eyebrow">ADELINE · ADMINISTRACIÓN</p><h1>Visitas a la tienda</h1><p>Contador interno de sesiones públicas.</p></div><div className="ad-report-actions"><Link to="/admin/productos">Volver a productos</Link><button onClick={reload}>Actualizar</button></div></div>
    {error && <p className="checkout-error">{error}</p>}
    {loading ? <p>Cargando estadísticas…</p> : stats && <>
      <div className="ad-report-stats"><article><span>Hoy</span><strong>{stats.today}</strong></article><article><span>Últimos 7 días</span><strong>{stats.last7}</strong></article><article><span>Últimos 30 días</span><strong>{stats.last30}</strong></article><article><span>Desde la instalación</span><strong>{stats.total}</strong></article></div>
      <h2>Últimos 30 días</h2><div className="ad-visit-chart" role="img" aria-label="Barras con visitas de los últimos 30 días">{stats.days.map((d) => <div key={d.day} className="ad-visit-day" title={`${d.day}: ${d.visits} visitas`}><span className="ad-visit-bar" style={{height:`${Math.max(2, d.visits / max * 100)}%`}}/><small>{d.day.slice(8)}</small></div>)}</div>
      <p className="ad-report-note">Se cuenta una visita por pestaña/sesión y día, también durante el lanzamiento. No se registran IP ni datos personales. No es un contador de personas únicas; comienza a registrar a partir de que se publique esta mejora. Las visitas de administradores autenticados no se cuentan.</p>
    </>}
  </main>;
}
