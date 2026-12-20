import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import Header from "./components/Header.jsx";
import LaunchCountdown, { LAUNCH_AT } from "./components/LaunchCountdown.jsx";
import { AdminPreviewContext } from "./components/AdminPreviewContext.jsx";
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import OrderConfirmed from "./pages/OrderConfirmed.jsx";
import Login from "./pages/Login.jsx";
import AdminProducts from "./pages/AdminProducts.jsx";
import AdminOrders from "./pages/AdminOrders.jsx";
import AdminStockReport from "./pages/AdminStockReport.jsx";
import AdminVisits from "./pages/AdminVisits.jsx";
import VisitTracker from "./components/VisitTracker.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";
function isAdminRoute(pathname) {
  return pathname === "/login" || pathname === "/admin" || pathname.startsWith("/admin/");
}

function AdminOnly({ children }) {
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("adeline_token");
    if (!token) { setStatus("denied"); return; }
    setStatus("loading");
    fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("No autorizado");
        const data = await response.json();
        setStatus(data?.user?.role === "admin" ? "allowed" : "denied");
      })
      .catch((err) => { if (err.name !== "AbortError") setStatus("denied"); });
    return () => controller.abort();
  }, []);
  if (status === "loading") return <main className="container loading-page">Verificando acceso…</main>;
  return status === "allowed" ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { pathname } = useLocation();
  const [now, setNow] = useState(() => Date.now());
  const [previewCheck, setPreviewCheck] = useState({ pathname: "", token: "", status: "loading" });
  const launchIsActive = now < LAUNCH_AT;
  const adminRoute = isAdminRoute(pathname);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // El servidor valida firma, vencimiento y rol del JWT; nunca se confía en
  // el email, los parámetros de URL ni el rol guardado en localStorage.
  useEffect(() => {
    if (!launchIsActive || adminRoute) return;
    const token = localStorage.getItem("adeline_token");
    if (!token) {
      setPreviewCheck({ pathname, token: "", status: "denied" });
      return;
    }
    const controller = new AbortController();
    setPreviewCheck({ pathname, token, status: "loading" });
    fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("No autorizado");
        const data = await response.json();
        setPreviewCheck({ pathname, token, status: data?.user?.role === "admin" ? "allowed" : "denied" });
      })
      .catch((err) => {
        if (err.name !== "AbortError") setPreviewCheck({ pathname, token, status: "denied" });
      });
    return () => controller.abort();
  }, [pathname, adminRoute, launchIsActive]);

  const currentToken = localStorage.getItem("adeline_token") || "";
  const checkMatches = previewCheck.pathname === pathname && previewCheck.token === currentToken;
  const preview = launchIsActive && !adminRoute && checkMatches && previewCheck.status === "allowed";
  if (launchIsActive && !adminRoute && !preview) {
    // No mostrar la tienda durante la comprobación: fallo cerrado.
    return (!checkMatches || previewCheck.status === "loading")
      ? <><VisitTracker /><main className="ad-preview-loading" aria-label="Cargando lanzamiento" /></>
      : <><VisitTracker /><LaunchCountdown remainingMs={LAUNCH_AT - now} /></>;
  }

  return (
    <AdminPreviewContext.Provider value={{ preview }}>
      <VisitTracker />
      {preview && (
        <div className="ad-preview-banner">
          <span>VISTA PREVIA ADMIN · El público sigue viendo la cuenta regresiva</span>
          <a href="/admin/productos">VOLVER A ADMINISTRACIÓN</a>
        </div>
      )}
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tienda" element={<Shop />} />
        <Route path="/producto/:id" element={<ProductDetail />} />
        <Route path="/carrito" element={preview ? <Navigate to="/tienda" replace /> : <Cart />} />
        <Route path="/checkout" element={preview ? <Navigate to="/tienda" replace /> : <Checkout />} />
        <Route path="/pedido-confirmado" element={preview ? <Navigate to="/tienda" replace /> : <OrderConfirmed />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/productos" element={<AdminOnly><AdminProducts /></AdminOnly>} />
        <Route path="/admin/pedidos" element={<AdminOnly><AdminOrders /></AdminOnly>} />
        <Route path="/admin/informes/stock" element={<AdminOnly><AdminStockReport /></AdminOnly>} />
        <Route path="/admin/visitas" element={<AdminOnly><AdminVisits /></AdminOnly>} />
        <Route path="/admin" element={<Navigate to="/admin/productos" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AdminPreviewContext.Provider>
  );
}
