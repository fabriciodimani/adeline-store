import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function VisitTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname === '/login' || pathname.startsWith('/admin')) return;
    // No contabilizar la navegación de quien tenga una sesión administrativa.
    if (localStorage.getItem('adeline_token')) return;
    try {
      const key = 'adeline_visit_session';
      let sessionId = sessionStorage.getItem(key);
      if (!sessionId) {
        sessionId = crypto.randomUUID();
        sessionStorage.setItem(key, sessionId);
      }
      // Evitar requests repetidos al recorrer las páginas. El backend también deduplica.
      const day = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      if (sessionStorage.getItem('adeline_visit_sent') === day) return;
      fetch(`${API}/api/visits`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ sessionId }) })
        .then((r) => { if (r.ok) sessionStorage.setItem('adeline_visit_sent', day); })
        .catch(() => {});
    } catch { /* privacidad del navegador o storage no disponible */ }
  }, [pathname]);
  return null;
}
