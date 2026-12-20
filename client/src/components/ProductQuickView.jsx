import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { addToCart } from "../cart.js";
import { getProductImages } from "../utils/productImages.js";
import { getOffer } from "../utils/offer.js";
import { useAdminPreview } from "./AdminPreviewContext.jsx";

const money = (value) => Number(value || 0).toLocaleString("es-AR");
const key = (value) => String(value ?? "").trim().toLowerCase();

export default function ProductQuickView({ product, onClose }) {
  const { preview } = useAdminPreview();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [notice, setNotice] = useState("");
  const images = useMemo(() => getProductImages(product), [product]);
  const variants = product?.variants || [];
  const available = variants.filter((v) => Number(v.stock || 0) > 0);
  const sizes = [...new Set(available.map((v) => String(v.size || "Único")))];
  const colors = [...new Set(available.filter((v) => key(v.size || "Único") === key(size)).map((v) => String(v.color || "Único")))];
  const selected = available.find((v) => key(v.size || "Único") === key(size) && key(v.color || "Único") === key(color));
  const offer = getOffer(product);

  useEffect(() => {
    setSize(String(available[0]?.size || "Único"));
    setColor(String(available[0]?.color || "Único"));
    setNotice("");
  }, [product?._id]);

  useEffect(() => {
    if (colors.length && !colors.some((x) => key(x) === key(color))) setColor(colors[0]);
  }, [size, product?._id]);

  useEffect(() => {
    function onKey(e) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [onClose]);

  function handleAdd() {
    if (preview || !selected || !selected.sku) return;
    addToCart({
      productId: product._id,
      codigo: product.codigo,
      nombre: product.nombre,
      precioVenta: product.precioVenta,
      precioCompra: product.precioCompra,
      image: images[0],
      sku: selected.sku,
      size: selected.size,
      color: selected.color,
      qty: 1,
      stock: Number(selected.stock || 0),
      enOferta: offer.active,
      precioAnterior: offer.active ? offer.previous : 0,
      precioTransferencia: offer.transfer,
    });
    setNotice("✓ Agregado a la bolsa");
  }

  return createPortal(
    <div className="ad-qv-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label={`Vista rápida de ${product.nombre}`} className="ad-qv-dialog">
        <button className="ad-qv-close" type="button" onClick={onClose} aria-label="Cerrar vista rápida">×</button>
        <div className="ad-qv-photo"><img src={images[0]} alt={product.nombre} /></div>
        <div className="ad-qv-body">
          <small>ADELINE · VISTA RÁPIDA</small>
          <h2>{product.nombre}</h2>
          {offer.active && <s>ARS {money(offer.previous)}</s>}
          <div className="ad-qv-price">ARS {money(product.precioVenta)}</div>
          {product.descripcion && <p className="ad-qv-description">{product.descripcion}</p>}
          {available.length ? (
            <>
              <label htmlFor="ad-qv-size">Talle</label>
              <select id="ad-qv-size" value={size} onChange={(e) => setSize(e.target.value)}>{sizes.map((x) => <option key={x} value={x}>{x}</option>)}</select>
              <label htmlFor="ad-qv-color">Color</label>
              <select id="ad-qv-color" value={color} onChange={(e) => setColor(e.target.value)}>{colors.map((x) => <option key={x} value={x}>{x}</option>)}</select>
            </>
          ) : <p className="ad-qv-sold-out">Sin stock disponible</p>}
          {notice && <p className="ad-qv-notice" role="status">{notice}</p>}
          <div className="ad-qv-actions">
            {available.length > 0 && !preview && <button type="button" onClick={handleAdd} disabled={!selected?.sku}>AGREGAR A LA BOLSA</button>}
            <Link to={`/producto/${product._id}`} onClick={onClose}>VER PRODUCTO COMPLETO ↗</Link>
          </div>
        </div>
      </section>
    </div>, document.body
  );
}
