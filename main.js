/* =====================================================
   SHOPCRAFT — main.js
   ===================================================== */

'use strict';

/* ---------- CART STATE ---------- */
let cart = JSON.parse(localStorage.getItem('sc_cart') || '[]');

function saveCart() {
  localStorage.setItem('sc_cart', JSON.stringify(cart));
}

function getTotal() {
  return cart.reduce((s, i) => s + i.price * i.qty, 0);
}

/* ---------- CART UI ---------- */
function updateCartBadge() {
  const count = cart.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = count;
    el.classList.toggle('show', count > 0);
  });
}

function renderCart() {
  const wrap = document.getElementById('cartItems');
  const subtotalEl = document.getElementById('cartSubtotal');
  if (!wrap) return;

  if (cart.length === 0) {
    wrap.innerHTML = `
      <div class="cart-empty">
        <span style="font-size:2rem">🛍️</span>
        <p>Your cart is empty</p>
        <p style="font-size:0.8rem">Add some products to get started</p>
      </div>`;
    if (subtotalEl) subtotalEl.textContent = '0 CFA';
    return;
  }

  wrap.innerHTML = cart.map(item => `
    <div class="cart-item" data-id="${item.id}">
      <img class="cart-item-img" src="${item.image || 'assets/images/placeholder.png'}" alt="${item.name}">
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${(item.price * item.qty).toLocaleString()} CFA</div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart(${item.id})">✕</button>
    </div>
  `).join('');

  if (subtotalEl) subtotalEl.textContent = getTotal().toLocaleString() + ' CFA';
}

function addToCart(id, name, price, image = '') {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ id, name, price: parseFloat(price), image, qty: 1 });
  }
  saveCart();
  updateCartBadge();
  renderCart();
  openCart();
  showToast(`${name} added to cart`, 'success');
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty = Math.max(1, item.qty + delta);
  saveCart();
  updateCartBadge();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  updateCartBadge();
  renderCart();
}

function openCart() {
  document.getElementById('cartSidebar')?.classList.add('open');
  document.getElementById('cartOverlay')?.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cartSidebar')?.classList.remove('open');
  document.getElementById('cartOverlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

/* ---------- TOAST ---------- */
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || '•'}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = '0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ---------- PRODUCT FILTER ---------- */
function initFilters() {
  const btns = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.product-card');
  const search = document.getElementById('productSearch');

  function applyFilters() {
    const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    const query = search?.value.trim().toLowerCase() || '';

    cards.forEach(card => {
      const cat = card.dataset.category || '';
      const name = card.dataset.name?.toLowerCase() || '';
      const matchFilter = activeFilter === 'all' || cat === activeFilter;
      const matchSearch = !query || name.includes(query);
      card.style.display = matchFilter && matchSearch ? '' : 'none';
    });
  }

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyFilters();
    });
  });

  search?.addEventListener('input', applyFilters);
}

/* ---------- CHATBOT ---------- */
const FAQ_RESPONSES = {
  shipping:  "We offer free shipping on orders over $50. Standard delivery takes 3–5 business days.",
  return:    "We have a 30-day hassle-free return policy. Items must be in original condition.",
  payment:   "We accept Pay on Delivery, bank transfers, and major cards (online payments coming soon).",
  track:     "Once your order ships, you'll receive a tracking number via email.",
  discount:  "Use code WELCOME10 for 10% off your first order! We also have seasonal promotions.",
  contact:   "You can reach us at support@shopcraft.com or use the live chat in the Support tab.",
  hours:     "Our support team is available Monday–Friday, 9 AM – 6 PM.",
  cancel:    "Orders can be cancelled within 2 hours of placement. Contact support immediately.",
  default:   "Thanks for reaching out! I'm not sure about that one. You can connect with our human team in the Support tab for more help."
};

function getBotResponse(msg) {
  const m = msg.toLowerCase();
  if (m.match(/ship|deliver|delivery/)) return FAQ_RESPONSES.shipping;
  if (m.match(/return|refund|exchange/))  return FAQ_RESPONSES.return;
  if (m.match(/pay|payment|method/))      return FAQ_RESPONSES.payment;
  if (m.match(/track|where.*order/))      return FAQ_RESPONSES.track;
  if (m.match(/discount|coupon|promo|code/)) return FAQ_RESPONSES.discount;
  if (m.match(/contact|email|phone/))     return FAQ_RESPONSES.contact;
  if (m.match(/hours|available|support/)) return FAQ_RESPONSES.hours;
  if (m.match(/cancel/))                  return FAQ_RESPONSES.cancel;
  return FAQ_RESPONSES.default;
}

function initChatbot() {
  const fab = document.getElementById('chatFab');
  const fabBtn = document.getElementById('chatFabBtn');
  const chatWindow = document.getElementById('chatWindow');
  const tabs = document.querySelectorAll('.chat-tab');
  const botMessages = document.getElementById('botMessages');
  const botInput = document.getElementById('botInput');
  const botSend = document.getElementById('botSend');
  const liveMessages = document.getElementById('liveMessages');
  const liveInput = document.getElementById('liveInput');
  const liveSend = document.getElementById('liveSend');

  if (!fabBtn) return;

  // Toggle chat window
  fabBtn.addEventListener('click', () => {
    const isOpen = chatWindow.classList.toggle('open');
    fabBtn.classList.toggle('open', isOpen);
    fabBtn.textContent = isOpen ? '✕' : '💬';
  });

  // Tab switching
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.chat-tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab)?.classList.add('active');
    });
  });

  // Bot send
  function sendBotMessage() {
    const text = botInput?.value.trim();
    if (!text) return;
    appendMessage(botMessages, text, 'user');
    botInput.value = '';

    // Typing indicator
    const typing = document.createElement('div');
    typing.className = 'typing-indicator';
    typing.innerHTML = '<span></span><span></span><span></span>';
    botMessages.appendChild(typing);
    botMessages.scrollTop = botMessages.scrollHeight;

    setTimeout(() => {
      typing.remove();
      const response = getBotResponse(text);
      appendMessage(botMessages, response, 'bot');
    }, 900 + Math.random() * 600);
  }

  botSend?.addEventListener('click', sendBotMessage);
  botInput?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendBotMessage(); } });

  // Live chat send (saves to DB via PHP)
  function sendLiveMessage() {
    const text = liveInput?.value.trim();
    if (!text) return;
    appendMessage(liveMessages, text, 'user');
    liveInput.value = '';

    // Send to PHP backend
    fetch('chat/send.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `message=${encodeURIComponent(text)}&session_id=${getSessionId()}`
    }).catch(() => {/* handled silently in demo */});
  }

  liveSend?.addEventListener('click', sendLiveMessage);
  liveInput?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendLiveMessage(); } });

  // Poll for admin replies every 5s
  setInterval(fetchLiveReplies, 5000);
}

function appendMessage(container, text, type) {
  if (!container) return;
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const div = document.createElement('div');
  div.className = `msg msg-${type}`;
  div.innerHTML = `${text}<div class="msg-time">${time}</div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function fetchLiveReplies() {
  const liveMessages = document.getElementById('liveMessages');
  if (!liveMessages) return;
  fetch(`chat/fetch.php?session_id=${getSessionId()}&last=${lastFetchTime}`)
    .then(r => r.json())
    .then(data => {
      if (data.messages) {
        data.messages.forEach(m => {
          if (m.sender === 'admin') {
            appendMessage(liveMessages, m.message, 'bot');
          }
        });
        if (data.messages.length) lastFetchTime = Date.now();
      }
    })
    .catch(() => {});
}

let lastFetchTime = 0;

function getSessionId() {
  let sid = sessionStorage.getItem('sc_session');
  if (!sid) {
    sid = 'sess_' + Math.random().toString(36).substr(2, 9);
    sessionStorage.setItem('sc_session', sid);
  }
  return sid;
}

/* ---------- HAMBURGER MENU ---------- */
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const links = document.getElementById('navLinks');
  btn?.addEventListener('click', () => {
    links?.classList.toggle('open');
  });
}

/* ---------- SCROLL REVEAL ---------- */
function initScrollReveal() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.animation = 'fadeUp 0.6s ease forwards';
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.product-card, .feature-card').forEach((el, i) => {
    el.style.opacity = '0';
    el.style.animationDelay = (i % 4) * 0.08 + 's';
    observer.observe(el);
  });
}

/* ---------- CHECKOUT ---------- */
function initCheckout() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  // Populate summary from cart
  const summaryList = document.getElementById('orderSummaryList');
  const orderTotal = document.getElementById('orderTotal');
  if (summaryList) {
    if (cart.length === 0) {
      summaryList.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem">No items in cart</p>';
    } else {
      summaryList.innerHTML = cart.map(i => `
        <div class="order-line">
          <span>${i.name} × ${i.qty}</span>
          <span>$${(i.price * i.qty).toFixed(2)}</span>
        </div>
      `).join('');
    }
  }
  if (orderTotal) orderTotal.textContent = '$' + getTotal().toFixed(2);

  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.textContent = 'Placing Order…';
    btn.disabled = true;

    // Submit to PHP
    const data = new FormData(form);
    data.append('cart', JSON.stringify(cart));
    data.append('total', getTotal().toFixed(2));

    fetch('checkout.php', { method: 'POST', body: data })
      .then(r => r.json())
      .then(resp => {
        if (resp.success) {
          cart = [];
          saveCart();
          updateCartBadge();
          window.location.href = `?order=${resp.order_id}&success=1`;
        } else {
          showToast('Something went wrong. Please try again.', 'error');
          btn.textContent = 'Place Order';
          btn.disabled = false;
        }
      })
      .catch(() => {
        // Demo mode — pretend success
        showToast('Order placed! (Demo mode)', 'success');
        btn.textContent = 'Order Placed ✓';
      });
  });
}

/* ---------- INIT ---------- */
document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  renderCart();
  initFilters();
  initChatbot();
  initHamburger();
  initScrollReveal();
  initCheckout();

  // Cart sidebar controls
  document.getElementById('cartBtn')?.addEventListener('click', openCart);
  document.getElementById('cartOverlay')?.addEventListener('click', closeCart);
  document.getElementById('cartClose')?.addEventListener('click', closeCart);
});
