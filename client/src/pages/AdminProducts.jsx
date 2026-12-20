import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet } from "../api.js";
import { getProductMainImage } from "../utils/productImages.js";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

const CATEGORIES = [
  "NEW IN",
  "BEST SELLERS",
  "Tops",
  "DENIM & PANTS",
  "Camperas & Blazers",
  "Sweaters & Buzos",
  "EVERYDAY LOOKS",
  "NIGHT OUT",
  "Vestidos",
];

const empty = {
  codigo: "",
  nombre: "",
  tipo: "",
  categorias: [],
  descripcion: "",
  tablaTalles: "",
  precioCompra: 0,
  precioVenta: 0,
  enOferta: false,
  precioAnterior: 0,
  precioTransferencia: 0,
  textoOferta: "",
  textoExtraOferta: "",
  badge: "",
  publicado: true,
  variants: [{ size: "S", color: "Negro", sku: "", stock: 1 }],
};

const money = (n) => Number(n || 0).toLocaleString("es-AR");

function calcularOferta(precioOriginal, porcentaje) {
  const precio = Number(precioOriginal);
  const descuento = Number(porcentaje);

  if (precio <= 0 || descuento <= 0 || descuento >= 100) {
    return precio || 0;
  }

  return Number((precio * (1 - descuento / 100)).toFixed(2));
}

function tokenHeaders(extra = {}) {
  const token = localStorage.getItem("adeline_token");
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function stockTotal(p) {
  return (p.variants || []).reduce((acc, v) => acc + Number(v.stock || 0), 0);
}

function productImage(p) {
  return getProductMainImage(p);
}

export default function AdminProducts() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [files, setFiles] = useState([null, null, null, null, null]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [descuento, setDescuento] = useState("");
  const [busquedaAdmin, setBusquedaAdmin] = useState("");
  const [paginaAdmin, setPaginaAdmin] = useState(1);

  const title = editId ? "Editar producto" : "Nuevo producto";

  const visibleCount = useMemo(
    () => items.filter((p) => p.publicado !== false).length,
    [items]
  );

  const totalStock = useMemo(
    () => items.reduce((acc, p) => acc + stockTotal(p), 0),
    [items]
  );

  const load = async () => {
    try {
      setErr("");
      const data = await apiGet("/api/admin/products", true);
      setItems(data.items || []);
    } catch (e) {
      setErr(e.message || "No se pudieron cargar productos");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditId(null);
    setForm(empty);
    setFiles([null, null, null, null, null]);
    setErr("");
    setMsg("");
    setDescuento("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setV = (i, patch) => {
    setForm((s) => {
      const variants = [...s.variants];
      variants[i] = { ...variants[i], ...patch };
      return { ...s, variants };
    });
  };

  const addVariant = () => {
    setForm((s) => ({
      ...s,
      variants: [...s.variants, { size: "", color: "", sku: "", stock: 0 }],
    }));
  };

  const removeVariant = (i) => {
    setForm((s) => {
      const variants = s.variants.filter((_, idx) => idx !== i);
      return {
        ...s,
        variants: variants.length
          ? variants
          : [{ size: "", color: "", sku: "", stock: 0 }],
      };
    });
  };

  const edit = (p) => {
    setEditId(p._id);
    setFiles([null, null, null, null, null]);
    setErr("");
    setMsg("");

    setForm({
      ...empty,
      ...p,
     categorias: Array.isArray(p.categorias)
       ? p.categorias
       : p.tipo
        ? [p.tipo]
        : [],
      precioCompra: Number(p.precioCompra || 0),
      precioVenta: Number(p.precioVenta || 0),
      enOferta: p.enOferta === true,
      precioAnterior: Number(p.precioAnterior || 0),
      precioTransferencia: Number(p.precioTransferencia || 0),
      publicado: p.publicado !== false,
      variants: p.variants?.length ? p.variants : empty.variants,
    });

    setDescuento(
      p.enOferta && Number(p.precioAnterior) > Number(p.precioVenta)
        ? String(
            Math.round(
              (1 - Number(p.precioVenta) / Number(p.precioAnterior)) * 10000
            ) / 100
          )
        : ""
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");

    try {

      if (
        form.enOferta &&
        (!Number(descuento) ||
          Number(descuento) <= 0 ||
          Number(descuento) >= 100)
      ) {
        setErr("Ingresá un descuento mayor a 0% y menor a 100%.");
        return;
      }

      setLoading(true);

      const payload = {
        ...form,
        codigo: String(form.codigo || "").trim().toUpperCase(),
        nombre: String(form.nombre || "").trim(),
        precioCompra: Number(form.precioCompra || 0),
        precioVenta: Number(form.precioVenta || 0),
        enOferta: form.enOferta === true,
        precioAnterior: Number(form.precioAnterior || 0),
        precioTransferencia: Number(form.precioTransferencia || 0),
        textoOferta: String(form.textoOferta || "").trim(),
        textoExtraOferta: String(form.textoExtraOferta || "").trim(),
        publicado: form.publicado !== false,
        variants: form.variants.map((v) => ({
          size: String(v.size || "").trim(),
          color: String(v.color || "").trim(),
          stock: Number(v.stock || 0),
          sku:
            String(v.sku || "")
              .trim()
              .toUpperCase() ||
            `${form.codigo}-${v.size}-${v.color}`
              .toUpperCase()
              .replace(/\s+/g, ""),
        })),
      };

      const fd = new FormData();
      fd.append("data", JSON.stringify(payload));

      files.forEach((file) => {
        if (file) fd.append("images", file);
      });

      const url = editId
        ? `${API}/api/admin/products/${editId}`
        : `${API}/api/admin/products`;

      const res = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: tokenHeaders(),
        body: fd,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "No se pudo guardar el producto");
      }

      resetForm();
      await load();
      setMsg(editId ? "Producto actualizado correctamente" : "Producto creado correctamente");
    } catch (e) {
      console.error(e);
      setErr(e.message || "No se pudo guardar");
    } finally {
      setLoading(false);
    }
  };

  const deleteProduct = async (p) => {
    const ok = window.confirm(
      `¿Seguro que querés eliminar "${p.nombre}"?\n\nEsta acción no se puede deshacer.`
    );

    if (!ok) return;

    try {
      setLoading(true);
      setErr("");
      setMsg("");

      const res = await fetch(`${API}/api/admin/products/${p._id}`, {
        method: "DELETE",
        headers: tokenHeaders(),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "No se pudo eliminar el producto");
      }

      setMsg("Producto eliminado correctamente");

      if (editId === p._id) {
        resetForm();
      }

      await load();
    } catch (e) {
      console.error(e);
      setErr(e.message || "No se pudo eliminar el producto");
    } finally {
      setLoading(false);
    }
  };

  const productosFiltrados = items.filter((p) => {
    const texto = `${p.codigo} ${p.nombre} ${p.tipo}`.toLowerCase();
    return texto.includes(busquedaAdmin.toLowerCase().trim());
  });

  const totalPaginas = Math.max(
    1,
    Math.ceil(productosFiltrados.length / 10)
  );

  const paginaActual = Math.min(paginaAdmin, totalPaginas);

  const productosPagina = productosFiltrados.slice(
    (paginaActual - 1) * 10,
    paginaActual * 10
  );

  return (
    <main className="admin-products-page">
      <section className="container admin-products-header">
        <div>
          <p className="cart-eyebrow">ADMIN</p>
          <h1>Productos</h1>
        </div>

        <div className="admin-products-actions">
          <Link to="/tienda" className="admin-top-btn ad-preview-admin-btn">
            👁 VER TIENDA COMO ADMINISTRADOR
          </Link>

          <Link to="/admin/informes/stock" className="admin-top-btn">Stock valorizado</Link>
          <Link to="/admin/visitas" className="admin-top-btn">Visitas</Link>
          <Link to="/admin/pedidos" className="admin-top-btn">
            Ver pedidos
          </Link>

          <button type="button" className="admin-top-btn dark" onClick={resetForm}>
            Nuevo producto
          </button>
        </div>
      </section>

      <section className="container admin-products-metrics">
        <article>
          <span>Productos</span>
          <b>{items.length}</b>
        </article>

        <article>
          <span>Publicados</span>
          <b>{visibleCount}</b>
        </article>

        <article>
          <span>Stock total</span>
          <b>{totalStock}</b>
        </article>
      </section>

      {(err || msg) && (
        <section className="container">
          {err && <div className="checkout-error">{err}</div>}
          {msg && <div className="admin-success-msg">{msg}</div>}
        </section>
      )}

      <section className="container admin-products-layout">
        <form className="admin-product-form" onSubmit={save}>
          <h2>{title}</h2>

          <div className="admin-form-grid">
            <label>
              Código
              <input
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                placeholder="AD-0004"
              />
            </label>

            <label>
              Categoría / tipo
              <input
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                placeholder="Tops, Jeans, Remeras..."
              />
            </label>
          </div>

          <div className="admin-categories-box">
            <h3>Categorías</h3>
            <p>Un producto puede estar en más de una categoría.</p>

            <div className="admin-categories-grid">
              {CATEGORIES.map((cat) => {
                const checked = (form.categorias || []).includes(cat);

                return (
                  <label key={cat} className="admin-category-check">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setForm((prev) => {
                          const current = Array.isArray(prev.categorias)
                            ? prev.categorias
                            : [];

                          const next = e.target.checked
                            ? [...new Set([...current, cat])]
                            : current.filter((c) => c !== cat);

                          return { ...prev, categorias: next };
                        });
                      }}
                    />

                    <span>{cat}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label>
            Nombre
            <input
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Nombre de la prenda"
            />
          </label>

          <label>
            Descripción
            <textarea
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              placeholder="Descripción visible para el cliente"
            />
          </label>

          <label>
            Tabla de talles
            <textarea
              value={form.tablaTalles}
              onChange={(e) => setForm({ ...form, tablaTalles: e.target.value })}
              placeholder="Ej: TALLE 36: 36 cm de cintura, 45 cm de cadera..."
            />
          </label>

          <div className="admin-form-grid">
            <label>
              Precio compra
              <input
                type="number"
                value={form.precioCompra}
                onChange={(e) =>
                  setForm({ ...form, precioCompra: e.target.value })
                }
              />
            </label>

            <label>
              {form.enOferta ? "Precio con descuento (calculado)" : "Precio venta"}
              <input
                type="number"
                value={form.precioVenta}
                readOnly={form.enOferta}
                onChange={(e) =>
                  setForm({ ...form, precioVenta: e.target.value })
                }
                style={{
                  background: form.enOferta ? "#f0f9f0" : "#fff",
                  fontWeight: form.enOferta ? 900 : 400,
                }}
              />
            </label>
          </div>

          <div className="ad-offer-admin-box">
            <label className="ad-offer-admin-toggle">
              <input
                type="checkbox"
                checked={form.enOferta === true}
                onChange={(e) => {
                  const activo = e.target.checked;
                  setDescuento("");

                  setForm((prev) => ({
                    ...prev,
                    enOferta: activo,
                    precioAnterior: activo ? Number(prev.precioVenta) : 0,
                    precioVenta: activo
                      ? Number(prev.precioVenta)
                      : Number(prev.precioAnterior) || Number(prev.precioVenta),
                    precioTransferencia: 0,
                  }));
                }}
              />
              <span>ACTIVAR LIQUIDACIÓN DE TEMPORADA</span>
            </label>

            {form.enOferta && (
              <>
                <div className="admin-form-grid">
                  <label>
                    Precio original
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.precioAnterior}
                      onChange={(e) => {
                        const original = e.target.value;

                        setForm((prev) => ({
                          ...prev,
                          precioAnterior: original,
                          precioVenta: calcularOferta(original, descuento),
                        }));
                      }}
                    />
                  </label>

                  <label>
                    Descuento (%)
                    <input
                      type="number"
                      min="0"
                      max="99.99"
                      step="0.01"
                      value={descuento}
                      placeholder="Ej: 20"
                      onChange={(e) => {
                        const porcentaje = e.target.value;
                        setDescuento(porcentaje);

                        setForm((prev) => ({
                          ...prev,
                          precioVenta: calcularOferta(
                            prev.precioAnterior,
                            porcentaje
                          ),
                        }));
                      }}
                    />
                  </label>
                </div>

                <div className="ad-offer-admin-preview">
                  {Number(descuento) > 0 &&
                  Number(descuento) < 100 &&
                  Number(form.precioAnterior) > 0 ? (
                    <>
                      <b>{descuento}% OFF</b>
                      <s>ARS {money(form.precioAnterior)}</s>
                      <strong>ARS {money(form.precioVenta)}</strong>
                    </>
                  ) : (
                    <span>Ingresá un porcentaje de descuento.</span>
                  )}
                </div>

                <label>
                  Texto de etiqueta (opcional)
                  <input
                    value={form.textoOferta || ""}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        textoOferta: e.target.value,
                      }))
                    }
                    placeholder="Dejá vacío para mostrar el % OFF"
                  />
                </label>

                <label>
                  Leyenda adicional (opcional)
                  <input
                    value={form.textoExtraOferta || ""}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        textoExtraOferta: e.target.value,
                      }))
                    }
                    placeholder="ÚLTIMOS DÍAS DE TEMPORADA"
                  />
                </label>
              </>
            )}
          </div>

          <div className="admin-form-grid">
            <label>
              Badge
              <input
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
                placeholder="Nuevo, Últimas unidades..."
              />
            </label>

            <label className="admin-check-label">
              Publicado
              <input
                type="checkbox"
                checked={form.publicado !== false}
                onChange={(e) =>
                  setForm({ ...form, publicado: e.target.checked })
                }
              />
            </label>
          </div>

          <div className="admin-form-section-head">
            <h3>Variantes</h3>
            <button type="button" onClick={addVariant}>
              Agregar variante
            </button>
          </div>

          <div className="admin-variants-list">
            {form.variants.map((v, i) => (
              <div className="admin-variant-row" key={i}>
                <input
                  placeholder="Talle"
                  value={v.size}
                  onChange={(e) => setV(i, { size: e.target.value })}
                />

                <input
                  placeholder="Color"
                  value={v.color}
                  onChange={(e) => setV(i, { color: e.target.value })}
                />

                <input
                  placeholder="Stock"
                  type="number"
                  value={v.stock}
                  onChange={(e) => setV(i, { stock: e.target.value })}
                />

                <button type="button" onClick={() => removeVariant(i)}>
                  Quitar
                </button>
              </div>
            ))}
          </div>

          <div className="admin-images-box">
            <h3>Imágenes</h3>
            <p>Podés cargar hasta 5 imágenes por prenda.</p>

            <div className="admin-product-images-grid">
              {files.map((file, index) => (
                <label className="admin-file-box" key={index}>
                  <span>Foto {index + 1}</span>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const selected = e.target.files?.[0] || null;

                      setFiles((prev) => {
                        const next = [...prev];
                        next[index] = selected;
                        return next;
                      });
                    }}
                  />

                  {file && <small>{file.name}</small>}
                </label>
              ))}
            </div>

            {editId && (
              <small>
                Si cargás imágenes nuevas, reemplazan las imágenes actuales.
              </small>
            )}
          </div>

          <button className="black-cta full" disabled={loading}>
            {loading ? "GUARDANDO..." : "GUARDAR PRODUCTO"}
          </button>
        </form>

        <section className="admin-products-list">
          <div className="admin-products-list-head">
            <h2>Productos cargados</h2>
            <span>{items.length} productos</span>
          </div>

          <input
            className="ad-admin-busqueda"
            type="search"
            placeholder="Buscar producto por nombre, código o categoría..."
            value={busquedaAdmin}
            onChange={(e) => {
              setBusquedaAdmin(e.target.value);
              setPaginaAdmin(1);
            }}
          />

          {productosPagina.map((p) => (
            <article className="admin-product-row" key={p._id}>
              <img
                src={productImage(p)}
                alt={p.nombre}
                onError={(e) => {
                  e.currentTarget.src = "/brand/adeline-logo-transparent.png";
                }}
              />

              <div>
                <b>{p.codigo}</b>
                <strong>{p.nombre}</strong>
                <span>{p.tipo || "Sin categoría"}</span>
              </div>

              <div>
                <small>Precio</small>
                <b>ARS {money(p.precioVenta)}</b>
                {p.enOferta && Number(p.precioAnterior) > Number(p.precioVenta) && (
                  <small className="ad-admin-offer-indicator">EN OFERTA · antes ARS {money(p.precioAnterior)}</small>
                )}
              </div>

              <div>
                <small>Stock</small>
                <b>{stockTotal(p)}</b>
              </div>

              <div>
                <small>Estado</small>
                <span
                  className={
                    p.publicado !== false
                      ? "product-state published"
                      : "product-state hidden"
                  }
                >
                  {p.publicado !== false ? "Publicado" : "Oculto"}
                </span>
              </div>

              <div className="admin-product-actions-row">
                <button type="button" onClick={() => edit(p)}>
                  Editar
                </button>

                <button
                  type="button"
                  className="danger"
                  onClick={() => deleteProduct(p)}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}

          <div className="ad-admin-paginacion">
            <button
              type="button"
              disabled={paginaActual === 1}
              onClick={() => setPaginaAdmin(paginaActual - 1)}
            >
              ← Anterior
            </button>

            <span>
              Página {paginaActual} de {totalPaginas}
            </span>

            <button
              type="button"
              disabled={paginaActual === totalPaginas}
              onClick={() => setPaginaAdmin(paginaActual + 1)}
            >
              Siguiente →
            </button>
          </div>
        </section>
      </section>
    </main>
  );
}