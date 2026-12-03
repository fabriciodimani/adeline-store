import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import Header from "./components/Header.jsx";
import LaunchCountdown, { LAUNCH_AT } from "./components/LaunchCountdown.jsx";
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import OrderConfirmed from "./pages/OrderConfirmed.jsx";
import Login from "./pages/Login.jsx";
import AdminProducts from "./pages/AdminProducts.jsx";
import AdminOrders from "./pages/AdminOrders.jsx";

function parseUser() {
  try {
    return JSON.parse(localStorage.getItem("adeline_user") || "null");
  } catch {
    return null;
  }
}

function isAdminUser(user) {
  const role = String(user?.role || user?.rol || "").toLowerCase();
  return ["admin", "admin_role", "administrator"].includes(role);
}

function AdminOnly({ children }) {
  const user = parseUser();
  const token = localStorage.getItem("adeline_token");
  if (!token || !isAdminUser(user)) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const { pathname } = useLocation();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const adminRoute = pathname === "/login" || pathname === "/admin" || pathname.startsWith("/admin/");
  const launchIsActive = now < LAUNCH_AT;

  // Solo se suspende la navegación pública; Pía conserva /login y /admin/*.
  if (launchIsActive && !adminRoute) {
    return <LaunchCountdown remainingMs={LAUNCH_AT - now} />;
  }

  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tienda" element={<Shop />} />
        <Route path="/producto/:id" element={<ProductDetail />} />
        <Route path="/carrito" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/pedido-confirmado" element={<OrderConfirmed />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/productos" element={<AdminOnly><AdminProducts /></AdminOnly>} />
        <Route path="/admin/pedidos" element={<AdminOnly><AdminOrders /></AdminOnly>} />
        <Route path="/admin" element={<Navigate to="/admin/productos" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
