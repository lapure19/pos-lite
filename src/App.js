// App.js
import React, { useEffect, useState } from 'react';
import { db, storage } from "./firebase";
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import './App.css';

const MOCK_PRODUCTS = [
  { id: 'p1', name: 'Espresso', price: 85, image: 'https://via.placeholder.com/100?text=Espresso' },
  { id: 'p2', name: 'Latte', price: 110, image: 'https://via.placeholder.com/100?text=Latte' },
  { id: 'p3', name: 'Cappuccino', price: 120, image: 'https://via.placeholder.com/100?text=Cappuccino' },
  { id: 'p4', name: 'Mocha', price: 130, image: 'https://via.placeholder.com/100?text=Mocha' },
  { id: 'p5', name: 'Blue T-Shirt', price: 350, image: 'https://via.placeholder.com/100?text=T-Shirt' },
  { id: 'p6', name: 'Notebook', price: 75, image: 'https://via.placeholder.com/100?text=Notebook' }
];

function currency(n) {
  return `₱${n.toFixed(2)}`;
}

export default function App() {
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState({});
  const [sales, setSales] = useState([]);
  const [activeMenu, setActiveMenu] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem('pos_lite_sales');
    if (saved) setSales(JSON.parse(saved));
    const savedCart = localStorage.getItem('pos_lite_cart');
    if (savedCart) setCart(JSON.parse(savedCart));
  }, []);

  useEffect(() => {
    localStorage.setItem('pos_lite_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('pos_lite_cart', JSON.stringify(cart));
  }, [cart]);

  function addToCart(product) {
    setCart(prev => {
      const copy = { ...prev };
      if (!copy[product.id]) copy[product.id] = { product, qty: 0 };
      copy[product.id].qty += 1;
      return copy;
    });
  }

  function updateQty(productId, qty) {
    setCart(prev => {
      const copy = { ...prev };
      if (!copy[productId]) return prev;
      if (qty <= 0) {
        delete copy[productId];
      } else {
        copy[productId].qty = qty;
      }
      return copy;
    });
  }

  function removeItem(productId) {
    setCart(prev => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  }

  function cartItemsArray() {
    return Object.values(cart);
  }

  function cartTotal() {
    return cartItemsArray().reduce((s, it) => s + it.qty * it.product.price, 0);
  }

  function checkout(cashReceived = null) {
    const items = cartItemsArray().map(it => ({ id: it.product.id, name: it.product.name, price: it.product.price, qty: it.qty }));
    if (items.length === 0) return alert('Cart is empty');
    const total = cartTotal();
    const sale = {
      id: `S-${Date.now()}`,
      date: new Date().toISOString(),
      items,
      total,
      cashReceived: cashReceived ?? total,
      change: (cashReceived ?? total) - total
    };
    setSales(prev => [sale, ...prev]);
    setCart({});
    alert(`Sale recorded — ${sale.id}\nTotal: ${currency(total)}`);
  }

  function quickAddCustom(name, price, image) {
    if (!name || !price) return;
    const id = `c-${Date.now()}`;
    const product = { id, name, price: Number(price), image: image || 'https://via.placeholder.com/100' };
    setProducts(prev => [product, ...prev]);
    addToCart(product);
  }

  function deleteMenuItem(id) {
    if (!window.confirm('Delete this product?')) return;
    setProducts(prev => prev.filter(p => p.id !== id));
    setCart(prev => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }

  function editMenuItem(product) {
    const name = prompt('Edit name:', product.name);
    if (!name) return;
    const price = prompt('Edit price:', product.price);
    if (!price || isNaN(price)) return;
    const image = prompt('Edit image URL:', product.image);
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, name, price: Number(price), image } : p));
  }

  const filtered = products.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="app">
      <header className="header">
        <h1>☕ Coffee POS Lite</h1>
        <p>Modern Coffee Shop Point-of-Sale</p>
      </header>

      <main className="main">
        <section className="products">
          <div className="panel">
            <h3>Menu</h3>
            <input
              placeholder="Search drinks & items..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="searchInput"
            />
            <div className="productGrid">
              {filtered.map(p => (
                <div key={p.id} className="productCard">
                  <img src={p.image || 'https://via.placeholder.com/100'} alt={p.name} className="productImage" />
                  <h4>{p.name}</h4>
                  <p>{currency(p.price)}</p>
                  <div className="threeDotMenu">
                    <button className="dotBtn" onClick={() => setActiveMenu(activeMenu === p.id ? null : p.id)}>⋮</button>
                    {activeMenu === p.id && (
                      <div className="dropdownMenu">
                        <button onClick={() => editMenuItem(p)}>Edit</button>
                        <button onClick={() => deleteMenuItem(p.id)}>Delete</button>
                      </div>
                    )}
                  </div>
                  <button className="addBtn" onClick={() => addToCart(p)}>Add to Cart</button>
                </div>
              ))}
            </div>

            <div className="quickAdd">
              <h4>Quick Add Custom Item</h4>
              <QuickAdd onAdd={quickAddCustom} />
            </div>
          </div>
        </section>

        <aside className="cartSection">
          <div className="panel">
            <h3>Cart</h3>
            {cartItemsArray().length === 0 ? <p className="emptyCart">Cart is empty</p> : (
              <div>
                <table className="cartTable">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Price</th>
                      <th>Subtotal</th>
                      <th>Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cartItemsArray().map(it => (
                      <tr key={it.product.id}>
                        <td>{it.product.name}</td>
                        <td>
                          <input type="number" min={0} value={it.qty} onChange={e => updateQty(it.product.id, Number(e.target.value))} />
                        </td>
                        <td>{currency(it.product.price)}</td>
                        <td>{currency(it.product.price * it.qty)}</td>
                        <td><button className="removeBtn" onClick={() => removeItem(it.product.id)}>✖</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="checkout">
                  <div>Total: <strong>{currency(cartTotal())}</strong></div>
                  <div className="checkoutBtns">
                    <button onClick={() => checkout()}>Checkout (Exact)</button>
                    <button onClick={() => {
                      const cash = prompt('Enter cash received:');
                      if (!cash) return;
                      checkout(Number(cash));
                    }}>Checkout (Cash)</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="panel salesHistory">
            <h3>Sales History</h3>
            {sales.length === 0 ? <p>No sales yet.</p> : (
              <div className="salesList">
                {sales.map(s => (
                  <div key={s.id} className="saleItem">
                    <strong>{s.id}</strong> — {new Date(s.date).toLocaleString()}<br />
                    Total: {currency(s.total)}
                    <details>
                      <summary>View Items</summary>
                      <ul>
                        {s.items.map(it => <li key={it.id}>{it.name} ×{it.qty} — {currency(it.price)}</li>)}
                      </ul>
                    </details>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </main>

      <footer>☕ Coffee POS Lite • Modern Design • LocalStorage</footer>
    </div>
  );
}

function QuickAdd({ onAdd }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState('');

  return (
    <div className="quickAddForm">
      <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
      <input placeholder="Price" value={price} onChange={e => setPrice(e.target.value)} />
      <input placeholder="Image URL" value={image} onChange={e => setImage(e.target.value)} />
      <button onClick={() => { onAdd(name, price, image); setName(''); setPrice(''); setImage(''); }}>Add & Cart</button>
    </div>
  );
}
