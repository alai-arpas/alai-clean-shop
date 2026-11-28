export const PLAYGROUND_HTML = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Clean Shop — Interactive API Playground</title>
  <style>
    :root {
      --bg: #f6f5f2;
      --surface: #ffffff;
      --border: #e4e2dc;
      --ink: #18181b;
      --muted: #52525b;
      --accent: #0f766e;
      --accent-hover: #115e59;
      --danger: #b91c1c;
      --warn: #b45309;
      --code-bg: #18181b;
      --code-ink: #f4f4f5;
      --radius: 10px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 18px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    header h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    header p {
      margin: 2px 0 0;
      font-size: 13px;
      color: var(--muted);
    }
    .toolbar {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    main {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      display: grid;
      gap: 18px;
    }
    .tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      border-bottom: 1px solid var(--border);
      padding-bottom: 10px;
    }
    .tab {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      padding: 9px 14px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .tab.active {
      background: var(--ink);
      color: #fff;
      border-color: var(--ink);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 18px;
      align-items: start;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
    }
    .card h2 {
      margin: 0 0 6px;
      font-size: 16px;
      font-weight: 700;
    }
    .card .hint {
      margin: 0 0 14px;
      font-size: 13px;
      color: var(--muted);
    }
    form {
      display: grid;
      gap: 10px;
    }
    .row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    label {
      display: grid;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
    }
    input, select {
      width: 100%;
      padding: 9px 10px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 14px;
      background: #fff;
      color: var(--ink);
    }
    button {
      padding: 9px 14px;
      border-radius: 8px;
      border: 1px solid transparent;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      background: var(--accent);
      color: #fff;
    }
    button:hover { background: var(--accent-hover); }
    button.secondary {
      background: var(--surface);
      color: var(--ink);
      border-color: var(--border);
    }
    button.secondary:hover { background: #efeee9; }
    button.danger { background: var(--danger); }
    button.warn { background: var(--warn); }
    .list {
      display: grid;
      gap: 10px;
    }
    .item {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px;
      background: #fafaf9;
      display: grid;
      gap: 8px;
    }
    .item-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      flex-wrap: wrap;
    }
    .item-title {
      font-weight: 700;
      font-size: 14px;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: var(--muted);
      word-break: break-all;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .actions button {
      padding: 6px 10px;
      font-size: 12px;
    }
    .status-tag {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--accent);
    }
    pre {
      margin: 0;
      padding: 14px;
      border-radius: 8px;
      background: var(--code-bg);
      color: var(--code-ink);
      overflow-x: auto;
      font-size: 12px;
      line-height: 1.45;
      max-height: 280px;
    }
    .panel-hidden { display: none; }
    .empty {
      font-size: 13px;
      color: var(--muted);
      margin: 4px 0;
    }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Clean Shop — API Playground</h1>
      <p>NestJS + DDD + Clean Architecture + CQRS · Persistenza su file JSON (<code>data/*.json</code>)</p>
    </div>
    <div class="toolbar">
      <button type="button" class="secondary" id="refreshBtn">Aggiorna dati</button>
    </div>
  </header>

  <main>
    <nav class="tabs" aria-label="Bounded Contexts">
      <button type="button" class="tab active" data-tab="orders">Orders &amp; Saga</button>
      <button type="button" class="tab" data-tab="payments">Payments &amp; Webhook</button>
      <button type="button" class="tab" data-tab="customers">Customers</button>
      <button type="button" class="tab" data-tab="products">Products</button>
      <button type="button" class="tab" data-tab="notifications">Event Notifications</button>
    </nav>

    <section id="tab-orders" class="grid">
      <div class="card">
        <h2>Crea Ordine (POST /orders)</h2>
        <p class="hint">Usa CustomerPort e ProductPort (ACL), salva in <code>data/orders.json</code> ed emette <code>OrderPlacedEvent</code>.</p>
        <form id="orderForm">
          <label>Cliente
            <select name="customerId" id="orderCustomerSelect" required></select>
          </label>
          <label>Prodotto
            <select name="productId" id="orderProductSelect" required></select>
          </label>
          <div class="row">
            <label>Quantità
              <input name="quantity" type="number" min="1" value="1" required />
            </label>
            <label>Sconto (opzionale)
              <input name="discount" type="number" min="0" step="0.01" value="0" />
            </label>
          </div>
          <label>Via
            <input name="shippingStreet" value="Via Torino 42" required />
          </label>
          <div class="row">
            <label>Città
              <input name="shippingCity" value="Milano" required />
            </label>
            <label>Provincia / Stato
              <input name="shippingState" value="MI" required />
            </label>
          </div>
          <div class="row">
            <label>CAP
              <input name="shippingZipCode" value="20123" required />
            </label>
            <label>Paese (ISO 2)
              <input name="shippingCountry" value="IT" maxlength="2" required />
            </label>
          </div>
          <button type="submit">Invia PlaceOrderCommand</button>
        </form>
      </div>
      <div class="card">
        <h2>Ordini &amp; Macchina a Stati (GET /orders)</h2>
        <p class="hint">Prova anche transizioni non valide (es. Ship su pending) per vedere <code>DomainExceptionFilter</code> rispondere 400.</p>
        <div id="ordersList" class="list"></div>
      </div>
    </section>

    <section id="tab-payments" class="grid panel-hidden">
      <div class="card">
        <h2>Avvia Checkout (POST /payments)</h2>
        <p class="hint">Legge il totale via <code>OrderPricingAdapter</code> e usa <code>MockPaymentGatewayAdapter</code>.</p>
        <form id="paymentForm">
          <label>Ordine da pagare
            <select name="orderId" id="paymentOrderSelect" required></select>
          </label>
          <button type="submit">Crea Payment Session</button>
        </form>
      </div>
      <div class="card">
        <h2>Pagamenti &amp; Webhook Mock</h2>
        <p class="hint">Clicca <strong>Simula Webhook Stripe</strong> per emettere <code>PaymentCompletedEvent</code> e far scattare <code>OrderFulfillmentSaga</code>.</p>
        <div id="paymentsList" class="list"></div>
      </div>
    </section>

    <section id="tab-customers" class="grid panel-hidden">
      <div class="card">
        <h2>Registra Cliente (POST /customers)</h2>
        <p class="hint">Valida con <code>Email</code> Value Object ed emette <code>CustomerRegisteredEvent</code>.</p>
        <form id="customerForm">
          <label>Email
            <input name="email" type="email" value="luca.bianchi@example.com" required />
          </label>
          <div class="row">
            <label>Nome
              <input name="firstName" value="Luca" required />
            </label>
            <label>Cognome
              <input name="lastName" value="Bianchi" required />
            </label>
          </div>
          <label>Telefono (E.164)
            <input name="phone" value="+393339876543" required />
          </label>
          <button type="submit">Registra Cliente</button>
        </form>
      </div>
      <div class="card">
        <h2>Clienti (GET /customers)</h2>
        <div id="customersList" class="list"></div>
      </div>
    </section>

    <section id="tab-products" class="grid panel-hidden">
      <div class="card">
        <h2>Crea Prodotto (POST /products)</h2>
        <p class="hint">Verifica unicità di SKU e nome via <code>JsonProductRepository</code>.</p>
        <form id="productForm">
          <label>Nome
            <input name="name" value="DDD Distilled" required />
          </label>
          <label>Descrizione
            <input name="description" value="Guida pratica al Domain-Driven Design" required />
          </label>
          <div class="row">
            <label>SKU
              <input name="sku" value="DDD-002" required />
            </label>
            <label>Stock
              <input name="stock" type="number" min="0" value="15" required />
            </label>
          </div>
          <div class="row">
            <label>Prezzo
              <input name="price" type="number" min="0" step="0.01" value="39.90" required />
            </label>
            <label>Valuta
              <input name="currency" value="EUR" maxlength="3" required />
            </label>
          </div>
          <button type="submit">Crea Prodotto</button>
        </form>
      </div>
      <div class="card">
        <h2>Catalogo Prodotti (GET /products)</h2>
        <div id="productsList" class="list"></div>
      </div>
    </section>

    <section id="tab-notifications" class="panel-hidden">
      <div class="card">
        <h2>Notifiche da Domain Events (<code>data/notifications.json</code>)</h2>
        <p class="hint">Ogni evento emesso da <code>Customer</code> e <code>Order</code> (inclusa la Saga) viene catturato da <code>JsonNotificationAdapter</code>.</p>
        <div id="notificationsList" class="list"></div>
      </div>
    </section>

    <section class="card">
      <h2>Ultima Risposta HTTP</h2>
      <p id="lastRequestMeta" class="hint">Esegui un'azione per vedere metodo, status code e payload JSON.</p>
      <pre id="lastResponse">{}</pre>
    </section>
  </main>

  <script>
    const state = { customers: [], products: [], orders: [], payments: [], notifications: [] };

    function setLog(method, url, status, body) {
      document.getElementById('lastRequestMeta').textContent = method + ' ' + url + ' → HTTP ' + status;
      document.getElementById('lastResponse').textContent =
        typeof body === 'string' ? body : JSON.stringify(body, null, 2);
    }

    async function api(method, url, body, extraHeaders) {
      const headers = Object.assign({ 'Content-Type': 'application/json' }, extraHeaders || {});
      const res = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let parsed = text;
      try { parsed = text ? JSON.parse(text) : { ok: true }; } catch {}
      setLog(method, url, res.status, parsed);
      return { ok: res.ok, status: res.status, data: parsed };
    }

    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function makeButton(label, cls, onClick) {
      const btn = document.createElement('button');
      btn.type = 'button';
      if (cls) btn.className = cls;
      btn.textContent = label;
      btn.addEventListener('click', onClick);
      return btn;
    }

    function renderSelects() {
      const cSel = document.getElementById('orderCustomerSelect');
      const pSel = document.getElementById('orderProductSelect');
      const oSel = document.getElementById('paymentOrderSelect');

      cSel.replaceChildren();
      state.customers.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.fullName + ' (' + c.email + ')';
        cSel.appendChild(opt);
      });

      pSel.replaceChildren();
      state.products.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name + ' — ' + p.price + ' ' + p.currency + ' [' + p.sku + ']';
        pSel.appendChild(opt);
      });

      oSel.replaceChildren();
      state.orders.forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o.id;
        opt.textContent = o.id.slice(0, 8) + '... (' + o.status + ' · ' + o.totalAmount + ' ' + o.totalCurrency + ')';
        oSel.appendChild(opt);
      });
    }

    function renderOrders() {
      const box = document.getElementById('ordersList');
      box.replaceChildren();
      if (!state.orders.length) {
        box.appendChild(el('p', 'empty', 'Nessun ordine salvato.'));
        return;
      }
      state.orders.slice().reverse().forEach((o) => {
        const card = el('div', 'item');
        const head = el('div', 'item-head');
        head.appendChild(el('span', 'item-title', o.totalAmount + ' ' + o.totalCurrency + ' (' + o.itemCount + ' pz)'));
        head.appendChild(el('span', 'status-tag', o.status));
        card.appendChild(head);
        card.appendChild(el('div', 'mono', 'ID: ' + o.id));
        card.appendChild(el('div', 'mono', 'Destinazione: ' + o.shippingStreet + ', ' + o.shippingCity + ' (' + o.shippingCountry + ')' + (o.trackingNumber ? ' · Tracking: ' + o.trackingNumber : '')));

        const actions = el('div', 'actions');
        actions.appendChild(makeButton('Confirm', 'secondary', async () => {
          await api('PATCH', '/orders/' + o.id + '/confirm');
          await loadAll();
        }));
        actions.appendChild(makeButton('Ship', 'secondary', async () => {
          await api('PATCH', '/orders/' + o.id + '/ship', { trackingNumber: 'TRK-' + Math.floor(1000 + Math.random() * 9000) });
          await loadAll();
        }));
        actions.appendChild(makeButton('Deliver', 'secondary', async () => {
          await api('PATCH', '/orders/' + o.id + '/deliver');
          await loadAll();
        }));
        actions.appendChild(makeButton('Cancel', 'danger', async () => {
          await api('PATCH', '/orders/' + o.id + '/cancel', { reason: 'Richiesta test da playground' });
          await loadAll();
        }));
        card.appendChild(actions);
        box.appendChild(card);
      });
    }

    function renderPayments() {
      const box = document.getElementById('paymentsList');
      box.replaceChildren();
      if (!state.payments.length) {
        box.appendChild(el('p', 'empty', 'Nessun pagamento creato.'));
        return;
      }
      state.payments.slice().reverse().forEach((p) => {
        const card = el('div', 'item');
        const head = el('div', 'item-head');
        head.appendChild(el('span', 'item-title', (p.amount / 100).toFixed(2) + ' ' + p.currency));
        head.appendChild(el('span', 'status-tag', p.status));
        card.appendChild(head);
        card.appendChild(el('div', 'mono', 'Payment ID: ' + p.id));
        card.appendChild(el('div', 'mono', 'Order ID: ' + p.orderId));
        if (p.gatewayTransactionId) {
          card.appendChild(el('div', 'mono', 'Gateway Tx: ' + p.gatewayTransactionId));
        }

        const actions = el('div', 'actions');
        actions.appendChild(makeButton('Simula Webhook Stripe', 'warn', async () => {
          await api(
            'POST',
            '/payments/webhook',
            {
              type: 'checkout.session.completed',
              data: {
                object: {
                  metadata: { paymentId: p.id },
                  payment_intent: 'pi_mock_' + p.id.slice(0, 8),
                },
              },
            },
            { 'stripe-signature': 'mock_sig_ipad' },
          );
          setTimeout(loadAll, 250);
        }));
        card.appendChild(actions);
        box.appendChild(card);
      });
    }

    function renderCustomers() {
      const box = document.getElementById('customersList');
      box.replaceChildren();
      if (!state.customers.length) {
        box.appendChild(el('p', 'empty', 'Nessun cliente registrato.'));
        return;
      }
      state.customers.slice().reverse().forEach((c) => {
        const card = el('div', 'item');
        const head = el('div', 'item-head');
        head.appendChild(el('span', 'item-title', c.fullName));
        head.appendChild(el('span', 'mono', c.email));
        card.appendChild(head);
        card.appendChild(el('div', 'mono', 'ID: ' + c.id));
        const actions = el('div', 'actions');
        actions.appendChild(makeButton('Elimina', 'danger', async () => {
          await api('DELETE', '/customers/' + c.id);
          await loadAll();
        }));
        card.appendChild(actions);
        box.appendChild(card);
      });
    }

    function renderProducts() {
      const box = document.getElementById('productsList');
      box.replaceChildren();
      if (!state.products.length) {
        box.appendChild(el('p', 'empty', 'Nessun prodotto in catalogo.'));
        return;
      }
      state.products.slice().reverse().forEach((p) => {
        const card = el('div', 'item');
        const head = el('div', 'item-head');
        head.appendChild(el('span', 'item-title', p.name + ' (' + p.price + ' ' + p.currency + ')'));
        head.appendChild(el('span', 'mono', 'SKU: ' + p.sku + ' · Stock: ' + p.stock));
        card.appendChild(head);
        card.appendChild(el('div', 'mono', 'ID: ' + p.id));
        const actions = el('div', 'actions');
        actions.appendChild(makeButton('Elimina', 'danger', async () => {
          await api('DELETE', '/products/' + p.id);
          await loadAll();
        }));
        card.appendChild(actions);
        box.appendChild(card);
      });
    }

    function renderNotifications() {
      const box = document.getElementById('notificationsList');
      box.replaceChildren();
      if (!state.notifications.length) {
        box.appendChild(el('p', 'empty', 'Nessuna notifica registrata.'));
        return;
      }
      state.notifications.slice().reverse().forEach((n) => {
        const card = el('div', 'item');
        const head = el('div', 'item-head');
        head.appendChild(el('span', 'item-title', n.subject));
        head.appendChild(el('span', 'mono', n.recipientEmail));
        card.appendChild(head);
        card.appendChild(el('div', '', n.message));
        card.appendChild(el('div', 'mono', n.sentAt));
        box.appendChild(card);
      });
    }

    async function loadAll() {
      const [c, p, o, pay, n] = await Promise.all([
        fetch('/customers').then((r) => r.json()),
        fetch('/products').then((r) => r.json()),
        fetch('/orders').then((r) => r.json()),
        fetch('/playground/payments').then((r) => r.json()),
        fetch('/playground/notifications').then((r) => r.json()),
      ]);
      state.customers = Array.isArray(c) ? c : [];
      state.products = Array.isArray(p) ? p : [];
      state.orders = Array.isArray(o) ? o : [];
      state.payments = Array.isArray(pay) ? pay : [];
      state.notifications = Array.isArray(n) ? n : [];
      renderSelects();
      renderOrders();
      renderPayments();
      renderCustomers();
      renderProducts();
      renderNotifications();
    }

    document.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.dataset.tab;
        document.querySelectorAll('main > section[id^="tab-"]').forEach((sec) => {
          sec.classList.toggle('panel-hidden', sec.id !== 'tab-' + target);
        });
      });
    });

    document.getElementById('refreshBtn').addEventListener('click', loadAll);

    document.getElementById('customerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await api('POST', '/customers', Object.fromEntries(fd.entries()));
      await loadAll();
    });

    document.getElementById('productForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await api('POST', '/products', {
        name: fd.get('name'),
        description: fd.get('description'),
        sku: fd.get('sku'),
        price: Number(fd.get('price')),
        currency: fd.get('currency'),
        stock: Number(fd.get('stock')),
      });
      await loadAll();
    });

    document.getElementById('orderForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const product = state.products.find((p) => p.id === fd.get('productId'));
      if (!product) return;
      const discount = Number(fd.get('discount'));
      await api('POST', '/orders', {
        customerId: fd.get('customerId'),
        items: [
          {
            productId: product.id,
            productName: product.name,
            unitPrice: product.price,
            currency: product.currency,
            quantity: Number(fd.get('quantity')),
            ...(discount > 0 ? { discount } : {}),
          },
        ],
        shippingStreet: fd.get('shippingStreet'),
        shippingCity: fd.get('shippingCity'),
        shippingState: fd.get('shippingState'),
        shippingZipCode: fd.get('shippingZipCode'),
        shippingCountry: fd.get('shippingCountry'),
      });
      await loadAll();
    });

    document.getElementById('paymentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await api('POST', '/payments', { orderId: fd.get('orderId') });
      await loadAll();
    });

    loadAll();
  </script>
</body>
</html>
`;
