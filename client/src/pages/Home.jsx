import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet } from "../api.js";
import { mockProducts } from "../mockProducts.js";
import ProductCard from "../components/ProductCard.jsx";
import AdelineFooter from "../components/AdelineFooter.jsx";
import "../styles/adeline-motion.css";

const editorialImages = {
  hero: "/brand/hero.jpeg",
  best: "/brand/best-sellers.jpeg",
  denim: "/brand/denim-pants.jpg",
  street: "/brand/everyday-looks.jpeg",
  winter: "/brand/night-out.jpeg",
  club: "/brand/club.jpeg",
};

const collectionTiles = [
  {
    title: "BEST SELLERS",
    image: editorialImages.best,
    category: "BEST SELLERS",
  },
  {
    title: "EVERYDAY LOOKS",
    image: editorialImages.street,
    category: "EVERYDAY LOOKS",
  },
  {
    title: "DENIM & PANTS",
    image: editorialImages.denim,
    category: "DENIM & PANTS",
  },
  {
    title: "NIGHT\nOUT",
    image: editorialImages.winter,
    category: "NIGHT OUT",
  },
];

function categoryUrl(category) {
  return `/tienda?categoria=${encodeURIComponent(category)}`;
}

function hasProductImage(product) {
  const hasImageIds =
    Array.isArray(product?.imageIds) && product.imageIds.length > 0;

  const hasImages =
    Array.isArray(product?.images) && product.images.length > 0;

  return Boolean(
    hasImageIds ||
      hasImages ||
      product?.imageId ||
      product?.image ||
      product?.imageUrl
  );
}

function sortByNewest(products) {
  return [...products].sort((a, b) => {
    const da = new Date(a?.createdAt || 0).getTime();
    const db = new Date(b?.createdAt || 0).getTime();
    return db - da;
  });
}

function pickProducts(products, count = 6) {
  const source =
    Array.isArray(products) && products.length ? products : mockProducts;

  const published = source.filter((p) => p.publicado !== false);
  const withImages = published.filter(hasProductImage);

  const ordered = sortByNewest(withImages.length ? withImages : published);

  return ordered.slice(0, count);
}

export default function Home() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    apiGet("/api/products")
      .then((data) => {
        const list = Array.isArray(data?.items) ? data.items : data;

        if (Array.isArray(list) && list.length) {
          setProducts(list);
        }
      })
      .catch(() => setProducts([]));
  }, []);

  const newIn = useMemo(() => pickProducts(products, 6), [products]);

  // Aparición progresiva solamente cuando el elemento entra en pantalla.
  useEffect(() => {
    const nodes = document.querySelectorAll(".adeline-home-modern .ad-reveal");
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      nodes.forEach((node) => node.classList.add('ad-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add('ad-visible');
        observer.unobserve(target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px 40px 0px' });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [newIn]);

  return (
    <>
      <main className="adeline-home-modern">
        <section className="adeline-hero-editorial" id="inicio">
          <div
            className="adeline-hero-image"
            style={{ backgroundImage: `url(${editorialImages.hero})` }}
          />

          <div className="adeline-hero-panel">
            <p>NUEVA COLECCIÓN</p>
            <h1><span className="ad-hero-word">Street</span> <span className="ad-hero-word">Style</span></h1>
            <span>Looks que te acompañan de día y de noche.</span>

            <div className="adeline-hero-actions">
              <a href="#coleccion" className="adeline-btn-light adeline-discover-link">
                VER COLECCIÓN
              </a>
            </div>
          </div>
        </section>

        <section className="adeline-collection-grid" id="coleccion">
          {collectionTiles.map((item) => (
            <Link
              to={categoryUrl(item.category)}
              className="adeline-collection-tile ad-reveal"
              key={item.title}
            >
              <img src={item.image} alt={item.title} loading="lazy" />

              <div>
                <h2>{item.title}</h2>
                <span>Ver más →</span>
              </div>
            </Link>
          ))}
        </section>

        <section className="adeline-new-in" id="tienda">
          <div className="adeline-section-title ad-reveal">
            <span />
            <h2>New In</h2>
            <Link to="/tienda">VER TODO</Link>
          </div>

          <div className="adeline-products-row ad-reveal">
            {newIn.map((product) => (
              <ProductCard
                key={product._id || product.codigo}
                product={product}
                compact
              />
            ))}
          </div>

          <div className="adeline-center-action">
            <Link to="/tienda">VER TODOS LOS PRODUCTOS</Link>
          </div>
        </section>

        <section className="adeline-benefits-modern ad-reveal">
          <article>
            <div>▱</div>
            <b>ENVÍOS A TODO EL PAÍS</b>
            <p>Envíos rápidos y seguros a donde estés.</p>
          </article>

          <article>
            <div>▭</div>
            <b>3 CUOTAS SIN INTERÉS</b>
            <p>En todas las compras con tarjetas seleccionadas.</p>
          </article>

          <article>
            <div>%</div>
            <b>10% OFF TRANSFERENCIA</b>
            <p>Aprovechá el descuento en tu compra.</p>
          </article>

          <article>
            <div>☏</div>
            <b>ATENCIÓN PERSONALIZADA</b>
            <p>Estamos para ayudarte por WhatsApp y email.</p>
          </article>
        </section>

        <section className="adeline-club-section ad-reveal">
          <div
            className="adeline-club-photo"
            style={{ backgroundImage: `url(${editorialImages.club})` }}
          />

          <div className="adeline-club-copy">
            <span>SUSCRIBITE A</span>
            <h2>Adeline Club</h2>
            <p>
              Se la primera en enterarte de nuevos ingresos, reposiciones y
              lanzamientos exclusivos.
            </p>

            <form onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="Tu correo electrónico" />
              <button type="submit">SUSCRIBIRME</button>
            </form>
          </div>
        </section>
      </main>

      <AdelineFooter />
    </>
  );
}