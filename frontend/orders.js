// orders.js - robust image finder + improved custom_details rendering
const API_BASE = "http://127.0.0.1:5000";

function getUser() {
  try {
    const raw = localStorage.getItem("wisk_user");
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function getToken() {
  const u = getUser(); return u && (u.token || u.access_token);
}
function safeNumber(v){ const n = Number(v); return Number.isFinite(n) ? n : 0; }
function escapeHtml(s){ if (!s && s !== 0) return ""; return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'); }

// Try many keys/places and nested values to find an image URL/path
function findImageUrl(obj) {
  if (!obj) return null;

  // If string, check if it already contains an uploads path or http
  if (typeof obj === "string") {
    const s = obj.trim();
    if (s.startsWith("http://") || s.startsWith("https://") || s.includes("/uploads/") || /\.(jpe?g|png|gif|webp|svg)(\?.*)?$/i.test(s)) {
      // If it's a server path like "/uploads/...", make it absolute
      if (s.startsWith("/")) return `${API_BASE}${s}`;
      return s;
    }
    // string but not an image
    return null;
  }

  // If it's an array, check elements
  if (Array.isArray(obj)) {
    for (const v of obj) {
      const found = findImageUrl(v);
      if (found) return found;
    }
    return null;
  }

  // If it's an object, check likely keys first
  const priorityKeys = ["image_url","image","image_path","photo","photo_url","thumbnail","thumb","file"];
  for (const k of priorityKeys) {
    if (k in obj) {
      const candidate = findImageUrl(obj[k]);
      if (candidate) return candidate;
    }
  }

  // Otherwise search all string values / nested objects
  for (const [k, v] of Object.entries(obj)) {
    // skip null/undefined
    if (v === null || v === undefined) continue;
    const found = findImageUrl(v);
    if (found) return found;
  }

  return null;
}

// Format option object to readable text
function formatOptions(options) {
  if (!options || typeof options !== "object") return "None";
  const entries = Object.entries(options).filter(([k,v]) => !!v).map(([k]) => k.replace(/_/g,' '));
  return entries.length ? entries.join(", ") : "None";
}

// Build preview text for custom_details
function customPreviewText(cd) {
  if (!cd) return "";
  let obj = cd;
  if (typeof cd === "string") {
    try { obj = JSON.parse(cd); } catch {}
  }
  if (!obj || typeof obj !== 'object') return escapeHtml(String(obj));

  const parts = [];
  if (obj.flavor) parts.push(`<strong>flavor:</strong> ${escapeHtml(obj.flavor)}`);
  if (obj.message) parts.push(`<strong>message:</strong> ${escapeHtml(obj.message)}`);
  if (obj.options) parts.push(`<strong>options:</strong> ${escapeHtml(formatOptions(obj.options))}`);
  if (obj.size) parts.push(`<strong>size:</strong> ${escapeHtml(obj.size)}`);
  return parts.join(" • ");
}

async function fetchOrders() {
  const token = getToken();
  const headers = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  try {
    const res = await fetch(`${API_BASE}/api/orders`, { headers });
    if (!res.ok) {
      document.getElementById("orders-list").innerHTML = "<p>Failed to load orders. Please login or try again.</p>";
      return;
    }
    const orders = await res.json();
    renderOrders(orders);
  } catch (err) {
    console.error("fetchOrders error:", err);
    document.getElementById("orders-list").innerHTML = "<p>Error loading orders. See console.</p>";
  }
}

function renderOrders(orders) {
  const container = document.getElementById("orders-list");
  if (!container) return;
  container.innerHTML = "";
  const user = getUser();
  const role = user?.role || "customer";

  if (!orders || orders.length === 0) {
    container.innerHTML = "<p>No orders found.</p>";
    return;
  }

  orders.forEach(order => {
    let total = (order.total_amount != null) ? safeNumber(order.total_amount) : 0;
    if (!total && Array.isArray(order.items)) {
      total = order.items.reduce((s,it) => s + safeNumber(it.price) * safeNumber(it.quantity), 0);
    }

    const custName = order.customer_name || order.customer?.username || "Guest";
    const custPhone = order.customer_phone || order.customer?.phone || "—";
    const custAddress = order.customer_address || order.customer?.address || "—";

    const card = document.createElement("div");
    card.className = "order-card";

    // Header
    const header = document.createElement("div");
    header.className = "order-header";
    header.innerHTML = `
      <div>
        <h2 style="margin:0">Order #${escapeHtml(String(order.id))}</h2>
        <div class="order-meta">${new Date(order.created_at).toLocaleString()}</div>
      </div>
      <div><span class="status-badge">${escapeHtml(order.status || 'pending')}</span></div>
    `;
    card.appendChild(header);

    // Customer block
    const cust = document.createElement("div");
    cust.className = "order-customer";
    cust.innerHTML = `
      <strong>Customer Details</strong>
      <div style="margin-top:6px;">
        <div><strong>Name:</strong> ${escapeHtml(custName)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(custPhone)}</div>
        <div><strong>Address:</strong> ${escapeHtml(custAddress)}</div>
      </div>
    `;
    card.appendChild(cust);

    // Items
    const itemsWrap = document.createElement("div");
    itemsWrap.className = "order-items";
    if (Array.isArray(order.items) && order.items.length) {
      order.items.forEach(it => {
        const itemEl = document.createElement("div");
        itemEl.className = "order-item";

        // left block: image + info
        const left = document.createElement("div");
        left.style.display = "flex";
        left.style.alignItems = "center";

        // find image via robust search
        const imgUrl = findImageUrl(it.custom_details) || findImageUrl(it);
        if (imgUrl) {
          const img = document.createElement("img");
          img.src = imgUrl;
          img.alt = "item";
          img.style.width = "90px";
          img.style.height = "70px";
          img.style.objectFit = "cover";
          img.style.borderRadius = "6px";
          img.style.marginRight = "10px";
          left.appendChild(img);
        }

        const info = document.createElement("div");
        info.innerHTML = `
          <div style="font-weight:600;">${escapeHtml(it.product_name || it.name || 'Item')}</div>
          <div style="font-size:0.9rem;color:#444;">(ID: ${escapeHtml(String(it.product_id || it.id || ''))})</div>
          <div style="margin-top:6px;font-size:0.9rem;color:#333;">${customPreviewText(it.custom_details)}</div>
        `;
        left.appendChild(info);

        const right = document.createElement("div");
        right.style.textAlign = "right";
        const qty = safeNumber(it.quantity);
        const price = safeNumber(it.price);
        right.innerHTML = `
          <div>Qty: ${qty} @ ₹${price.toFixed(2)}</div>
          <div style="font-weight:600;margin-top:6px;">₹${(price*qty).toFixed(2)}</div>
        `;

        itemEl.appendChild(left);
        itemEl.appendChild(right);
        itemsWrap.appendChild(itemEl);
      });
    } else {
      itemsWrap.innerHTML = "<p style='padding:8px;'>No items</p>";
    }
    card.appendChild(itemsWrap);

    // Footer: total + actions
    const footer = document.createElement("div");
    footer.style.display = "flex";
    footer.style.justifyContent = "space-between";
    footer.style.alignItems = "center";
    footer.style.marginTop = "12px";

    const totalDiv = document.createElement("div");
    totalDiv.className = "order-total";
    totalDiv.textContent = `Total: ₹${safeNumber(total).toFixed(2)}`;
    footer.appendChild(totalDiv);

    if (["baker","admin"].includes(role)) {
      const actions = document.createElement("div");
      actions.innerHTML = `<button class="btn-accept" data-id="${escapeHtml(String(order.id))}">Accept</button>
                           <button class="btn-reject" data-id="${escapeHtml(String(order.id))}">Reject</button>`;
      footer.appendChild(actions);
    }

    card.appendChild(footer);
    container.appendChild(card);
  });

  // attach accept/reject handlers
  document.querySelectorAll(".btn-accept").forEach(b => b.addEventListener("click", () => updateOrderStatus(b.dataset.id, "accepted")));
  document.querySelectorAll(".btn-reject").forEach(b => b.addEventListener("click", () => updateOrderStatus(b.dataset.id, "rejected")));
}

async function updateOrderStatus(orderId, newStatus) {
  const token = getToken();
  if (!token) { alert("Login required"); return; }
  try {
    const res = await fetch(`${API_BASE}/api/orders/${orderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: newStatus })
    });
    const data = await res.json();
    if (!res.ok) alert(data.msg || data.error || "Failed to update order");
    else fetchOrders();
  } catch (err) {
    console.error(err); alert("Network error updating order");
  }
}

document.addEventListener("DOMContentLoaded", fetchOrders);
