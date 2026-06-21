firebase.initializeApp({
  apiKey: "AIzaSyA3XMiUzJIyrEJZDYHtg_p5OWYnY5_ohaA",
  authDomain: "blancos-crit.firebaseapp.com",
  projectId: "blancos-crit",
  storageBucket: "blancos-crit.firebasestorage.app",
  messagingSenderId: "835847908117",
  appId: "1:835847908117:web:1e738967985c9098d0d71c"
});

const db = firebase.firestore();
const colRef = db.collection("productos");
const histColRef = db.collection("historial");

let productos = [];
let filtroCategoria = '';
let deleteId = null;

colRef.orderBy("nombre").onSnapshot(snapshot => {
  productos = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  renderInventario();
  renderStats();
});

histColRef.orderBy("fecha", "desc").onSnapshot(snap => {
  const historial = snap.docs.map(d => ({ id: d.id, ...d.data() })).slice(0, 10);
  renderHistorial(historial);
});

function logHistorial(tipo, nombre) {
  return histColRef.add({ tipo, nombre, fecha: firebase.firestore.FieldValue.serverTimestamp() });
}

window.guardarProducto = async function () {
  const nombre = document.getElementById('inp-nombre').value.trim();
  const categoria = document.getElementById('inp-cat').value;
  const cantidad = parseInt(document.getElementById('inp-qty').value) || 0;
  const minimo = parseInt(document.getElementById('inp-min').value) || 5;
  const unidad = document.getElementById('inp-unidad').value;
  const descripcion = document.getElementById('inp-desc').value.trim();
  const editId = document.getElementById('edit-id').value;

  if (!nombre || !categoria) { showToast('Completa nombre y categoría'); return; }

  const datos = { nombre, categoria, cantidad, minimo, unidad, descripcion };

  if (editId) {
    await db.collection("productos").doc(editId).update(datos);
    await logHistorial('edit', nombre);
    showToast('Producto actualizado ✓');
  } else {
    await colRef.add({ ...datos, creadoEn: firebase.firestore.FieldValue.serverTimestamp() });
    await logHistorial('add', nombre);
    showToast('Producto agregado ✓');
  }

  limpiarForm();
  showScreen('inventario', document.querySelectorAll('.nav-btn')[1]);
};

window.editarProducto = function (id) {
  const p = productos.find(x => x.id === id);
  if (!p) return;
  document.getElementById('edit-id').value = id;
  document.getElementById('inp-nombre').value = p.nombre;
  document.getElementById('inp-cat').value = p.categoria;
  document.getElementById('inp-qty').value = p.cantidad;
  document.getElementById('inp-min').value = p.minimo;
  document.getElementById('inp-unidad').value = p.unidad;
  document.getElementById('inp-desc').value = p.descripcion || '';
  document.getElementById('form-title').textContent = 'Editar producto';
  showScreen('agregar', document.querySelectorAll('.nav-btn')[2]);
};

window.eliminarProducto = function (id) {
  deleteId = id;
  document.getElementById('modal-del').classList.add('open');
};

window.cerrarModal = function () {
  document.getElementById('modal-del').classList.remove('open');
  deleteId = null;
};

window.confirmarEliminar = async function () {
  if (!deleteId) return;
  const p = productos.find(x => x.id === deleteId);
  await db.collection("productos").doc(deleteId).delete();
  if (p) await logHistorial('del', p.nombre);
  cerrarModal();
  showToast('Producto eliminado');
};

function iconoCat(cat) {
  const icons = {
    'Terapia': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1565C0" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    'Médico': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C62828" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    'Higiene': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" stroke-width="2"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>',
    'Oficina': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6A1B9A" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  };
  return icons[cat] || '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#888" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/></svg>';
}

function badgeStock(qty, min) {
  if (qty === 0) return '<span class="badge out">Agotado</span>';
  if (qty <= min) return '<span class="badge low">Stock bajo</span>';
  return '<span class="badge ok">Disponible</span>';
}

window.renderInventario = function () {
  const busq = (document.getElementById('search-input')?.value || '').toLowerCase();
  const lista = productos.filter(p => {
    const matchCat = !filtroCategoria || p.categoria === filtroCategoria;
    const matchBusq = !busq || p.nombre.toLowerCase().includes(busq);
    return matchCat && matchBusq;
  });

  const el = document.getElementById('lista-productos');
  if (!el) return;

  if (lista.length === 0) {
    el.innerHTML = '<div class="empty"><p>No hay productos</p></div>';
    return;
  }

  el.innerHTML = lista.map(p => `
    <div class="producto-card">
      <div class="prod-icon">${iconoCat(p.categoria)}</div>
      <div class="prod-info">
        <div class="prod-name">${p.nombre}</div>
        <div class="prod-cat">${p.categoria}</div>
        ${badgeStock(p.cantidad, p.minimo)}
      </div>
      <div class="prod-qty">
        <div class="qty-num">${p.cantidad}</div>
        <div class="qty-lbl">${p.unidad}</div>
      </div>
      <div class="prod-actions">
        <button class="icon-btn edit" onclick="editarProducto('${p.id}')">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="icon-btn del" onclick="eliminarProducto('${p.id}')">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      </div>
    </div>`).join('');
};

function renderStats() {
  document.getElementById('stat-total').textContent = productos.length;
  document.getElementById('stat-low').textContent = productos.filter(p => p.cantidad > 0 && p.cantidad <= p.minimo).length;
  document.getElementById('stat-agotado').textContent = productos.filter(p => p.cantidad === 0).length;
  const cats = new Set(productos.map(p => p.categoria));
  document.getElementById('stat-cats').textContent = cats.size;
}

function renderHistorial(historial) {
  const el = document.getElementById('historial-list');
  if (!el) return;
  if (historial.length === 0) {
    el.innerHTML = '<p style="font-size:13px;color:#999;text-align:center;padding:12px">Sin movimientos aún</p>';
    return;
  }
  const labels = { add: 'Agregado', edit: 'Actualizado', del: 'Eliminado' };
  el.innerHTML = historial.map(h => {
    const fecha = h.fecha?.toDate
      ? h.fecha.toDate().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
      : 'Ahora';
    return `<div class="hist-item">
      <div class="hist-dot ${h.tipo}"></div>
      <div>
        <div class="hist-text"><b>${labels[h.tipo] || h.tipo}:</b> ${h.nombre}</div>
        <div class="hist-time">${fecha}</div>
      </div>
    </div>`;
  }).join('');
}

window.showScreen = function (name, btn) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
  btn.classList.add('active');
};

window.limpiarForm = function () {
  document.getElementById('edit-id').value = '';
  document.getElementById('inp-nombre').value = '';
  document.getElementById('inp-cat').value = '';
  document.getElementById('inp-qty').value = '';
  document.getElementById('inp-min').value = '';
  document.getElementById('inp-desc').value = '';
  document.getElementById('form-title').textContent = 'Agregar producto';
};

window.filtrarProductos = function () { renderInventario(); };

window.setChip = function (el, cat) {
  filtroCategoria = cat;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  renderInventario();
};

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}