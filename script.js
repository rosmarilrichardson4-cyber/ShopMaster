// Cargar productos desde la API
let products = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];

function loadProducts() {
  fetch('https://fakestoreapi.com/products')
    .then(res => res.json())
    .then(data => {
      products = data;
      renderProducts();
      updateCartUI();
    })
    .catch(err => console.error('Error al cargar productos:', err));
}

function renderProducts() {
  const container = document.getElementById('productsContainer');
  container.innerHTML = '';
  products.forEach(product => {
    const card = document.createElement('div');
    card.className = 'col-md-6 col-lg-4 col-xl-3 mb-4';
    card.innerHTML = `
      <div class="card h-100">
        <img src="${product.image}" class="card-img-top" alt="${product.title}">
        <div class="card-body d-flex flex-column">
          <h6 class="card-title">${product.title.substring(0, 40)}...</h6>
          <p class="text-muted mb-1">$${product.price.toFixed(2)}</p>
          <button class="btn btn-outline-primary mt-auto view-btn" data-id="${product.id}">
            <i class="fas fa-eye me-1"></i> Ver más
          </button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  // Asignar eventos a botones "Ver más"
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => openProductModal(btn.dataset.id));
  });
}

function openProductModal(id) {
  const product = products.find(p => p.id == id);
  if (!product) return;

  document.getElementById('modalImage').src = product.image;
  document.getElementById('modalCategory').textContent = product.category;
  document.getElementById('modalDescription').textContent = product.description;
  document.getElementById('modalPrice').textContent = `$${product.price.toFixed(2)}`;
  document.getElementById('productQty').value = 1;

  const modal = new bootstrap.Modal(document.getElementById('productModal'));
  modal.show();

  // Botón de agregar al carrito
  document.getElementById('addToCartBtn').onclick = () => {
    addToCart(product);
    modal.hide();
    showBootstrapAlert('✅ Producto agregado al carrito');
  };

  // Controles de cantidad
  document.getElementById('increaseQty').onclick = () => {
    const input = document.getElementById('productQty');
    input.value = Math.min(99, parseInt(input.value) + 1);
  };
  document.getElementById('decreaseQty').onclick = () => {
    const input = document.getElementById('productQty');
    input.value = Math.max(1, parseInt(input.value) - 1);
  };
}

function addToCart(product) {
  const qty = parseInt(document.getElementById('productQty').value);
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.push({ ...product, quantity: qty });
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartUI();
}

function updateCartUI() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById('cartCount').textContent = count;
  document.getElementById('checkoutBtn').disabled = cart.length === 0;
}

function showCartModal() {
  const cartItems = document.getElementById('cartItems');
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  document.getElementById('cartTotal').textContent = total.toFixed(2);

  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="text-center text-muted">Tu carrito está vacío 😢</p>';
  } else {
    cartItems.innerHTML = cart.map(item => `
      <div class="d-flex justify-content-between align-items-center mb-3 p-2 border-bottom">
        <div>
          <strong>${item.title.substring(0, 30)}...</strong><br>
          $${item.price.toFixed(2)} × ${item.quantity}
        </div>
        <div>
          <button class="btn btn-sm btn-outline-danger remove-item" data-id="${item.id}">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
    `).join('');

    // Eventos eliminar
    document.querySelectorAll('.remove-item').forEach(btn => {
      btn.addEventListener('click', () => {
        cart = cart.filter(item => item.id != btn.dataset.id);
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartUI();
        showCartModal(); // actualiza modal
      });
    });
  }

  const modal = new bootstrap.Modal(document.getElementById('cartModal'));
  modal.show();
}

function showBootstrapAlert(message) {
  const alertDiv = document.createElement('div');
  alertDiv.className = 'alert alert-success alert-dismissible fade show position-fixed';
  alertDiv.style = 'top: 20px; right: 20px; z-index: 9999;';
  alertDiv.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  document.body.appendChild(alertDiv);
  setTimeout(() => alertDiv.remove(), 3000);
}

// Eventos principales
document.addEventListener('DOMContentLoaded', () => {
  loadProducts();

  document.getElementById('cartBtn').addEventListener('click', showCartModal);
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    const modal = new bootstrap.Modal(document.getElementById('paymentModal'));
    modal.show();
  });

  document.getElementById('payNowBtn').addEventListener('click', () => {
    const name = document.getElementById('fullName').value;
    if (!name) {
      alert('Por favor ingresa tu nombre');
      return;
    }

    generateReceipt(name, new Date());
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();

    // Ocultar modales
    bootstrap.Modal.getInstance(document.getElementById('paymentModal')).hide();
    bootstrap.Modal.getInstance(document.getElementById('cartModal')).hide();

    showBootstrapAlert('✅ ¡Compra completada! Se descargó tu ticket.');
  });
});

// Generar recibo en PDF (formato térmico 80mm)
function generateReceipt(customerName, date) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [200, 80] // 80mm de ancho (recibo térmico estándar)
  });

  const lineHeight = 5;
  let y = 10;

  doc.setFont("courier", "normal");
  doc.setFontSize(9);

  // Empresa
  doc.text("ShopMaster", 40, y);
  y += lineHeight;

  // Fecha
  const dateString = date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  doc.text(`Fecha: ${dateString}`, 10, y);
  y += lineHeight * 1.5;

  // Cliente
  doc.text(`Cliente: ${customerName}`, 10, y);
  y += lineHeight * 1.5;

  // Línea divisoria
  doc.line(5, y, 75, y);
  y += lineHeight;

  // Productos
  cart.forEach(item => {
    const name = item.title.substring(0, 25);
    const line1 = `${name} x${item.quantity}`;
    const line2 = `$${(item.price * item.quantity).toFixed(2)}`;

    doc.text(line1, 10, y);
    doc.text(line2, 60, y, { align: 'right' });
    y += lineHeight;
  });

  // Total
  y += lineHeight;
  doc.line(5, y, 75, y);
  y += lineHeight;
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  doc.text("TOTAL:", 10, y);
  doc.text(`$${total.toFixed(2)}`, 60, y, { align: 'right' });

  // Descargar
  doc.save(`ticket_shopmaster_${Date.now()}.pdf`);
}