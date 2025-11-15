/* cart.js
   - Functions are now global to be accessible by onclick.
   - Standard item prices are "premade" (hard-coded).
   - Custom cake prices are calculated.
*/

// Define the base URL for your API
const API_BASE = "http://127.0.0.1:5000";

// --- PREMADE PRICES ARE BACK ---
const pricesByName = {
    "Chocolate Raspberry Mousse Cake": 500, "Chocolate Berry Cake": 500, "Carrot Cake": 400,
    "Mango Cake": 420, "Simple Chocolate Fudge Cake": 430, "Strawberry Mousse Cake": 480,
    "Apple Pie Cupcake": 150, "Coconut Cream Cupcake": 140, "Cookie Butter Cupcake": 160,
    "Green Dream Pistachio Cupcake": 170, "Ice Cream Cupcake": 155, "Jam Donut Cupcake": 165,
    "Brown Butter White Chocolate Matcha Cookies": 200, "Chocolate Cherry Cookies": 190, "Cookies Set": 350,
    "Double Chocolate Chip Cookies": 180, "Peanut Butter Chocolate Swirl Cookies": 210, "Red Velvet Cookies": 200,
    "Fudgy Triple Chocolate Brownies": 250, "Matcha Brownies": 240, "Nutty Brownies": 230,
    "Red Velvet Cheesecake Brownies": 260, "Triple Chocolate Espresso Brownies": 270,
    "Donuts": 130, "Laddu": 110, "Egg Tarts": 120, "Macarons": 150, "New York Style Bagels": 140, "Strawberry Pie": 160
};

// --- THIS IS THE FIX ---
// A reverse map to find the ID (e.g., 'slide-3') from the name
const idByName = {
    "Chocolate Berry Cake": "slide-1", "Carrot Cake": "slide-2", "Chocolate Raspberry Mousse Cake": "slide-3", "Mango Cake": "slide-4", "Simple Chocolate Fudge Cake": "slide-5", "Strawberry Mousse Cake": "slide-6",
    "Apple Pie Cupcake": "slide-2-1", "Coconut Cream Cupcake": "slide-2-2", "Cookie Butter Cupcake": "slide-2-3", "Green Dream Pistachio Cupcake": "slide-2-4", "Ice Cream Cupcake": "slide-2-5", "Jam Donut Cupcake": "slide-2-6",
    "Brown Butter White Chocolate Matcha Cookies": "slide-3-1", "Chocolate Cherry Cookies": "slide-3-2", "Cookies Set": "slide-3-3", "Double Chocolate Chip Cookies": "slide-3-4", "Peanut Butter Chocolate Swirl Cookies": "slide-3-5", "Red Velvet Cookies": "slide-3-6",
    "Fudgy Triple Chocolate Brownies": "slide-4-1", "Matcha Brownies": "slide-4-2", "Nutty Brownies": "slide-4-3", "Red Velvet Cheesecake Brownies": "slide-4-4", "Triple Chocolate Espresso Brownies": "slide-4-5",
    "Donuts": "slide-5-1", "Laddu": "slide-5-2", "Egg Tarts": "slide-5-3", "Macarons": "slide-5-4", "New York Style Bagels": "slide-5-5", "Strawberry Pie": "slide-5-6"
};


/* ---------- Local storage helpers ---------- */
function _readCart() { return JSON.parse(localStorage.getItem('cart')) || []; }
function _writeCart(cart) { localStorage.setItem('cart', JSON.stringify(cart)); }

/* ---------- Cart API ---------- */
// --- THIS FUNCTION IS FIXED ---
function addToCart(productName) {
    // 1. Find the product name and base price
    let name = productName;
    let base_price = pricesByName[name];

    if (base_price === undefined) {
        console.error("Price not found for:", name);
        toast(`Error: Price not found for ${name}`);
        return;
    }

    // 2. Find the correct data_product_id (the FIX)
    let data_product_id = idByName[name];
    if (data_product_id === undefined) {
        console.error("ID not found for:", name);
        toast(`Error: ID not found for ${name}`);
        return;
    }

    // 3. Add to cart
    const cart = _readCart();
    
    const newItem = {
        id: data_product_id, // <-- Use the correct ID (e.g., 'slide-3')
        name: name,
        base_price: base_price,
        price: base_price, // Final price starts as base price
        quantity: 1,
        custom_details: null,
        options: {
            size: "small",
            message: ""
        }
    };
    
    cart.push(newItem);

    _writeCart(cart);
    updateCartCount();
    toast(`${name} added to cart!`);
}

function updateCartCount() {
  const cart = _readCart();
  const total = cart.reduce((s, it) => s + (it.quantity || 0), 0);
  const el = document.getElementById('cart-count');
  if (el) el.textContent = total;
}

/* ---------- Cart page renderer (Shows custom messages) ---------- */
function loadCartItemsForCartPage() {
  const cart = _readCart();
  const list = document.getElementById('cart-items');
  if (!list) return;

  list.innerHTML = '';
  if (!cart.length) {
    list.innerHTML = '<div class="empty-message">Your cart is empty.</div>';
    return;
  }

  let total = 0;
  cart.forEach((it, idx) => {
    // Price is pre-calculated and stored in the item
    const itemPrice = it.price; 
    const subtotal = itemPrice * it.quantity;
    total += subtotal;

    const itemDiv = document.createElement('div');
    itemDiv.className = 'cart-item';

    let detailsHTML = '';
    
    // --- RENDER CUSTOM CAKE DETAILS ---
    if (it.custom_details) {
        detailsHTML = '<ul class="cart-custom-details">';
        if (it.custom_details.size) detailsHTML += `<li>${it.custom_details.size}</li>`;
        if (it.custom_details.flavor) detailsHTML += `<li>${it.custom_details.flavor}</li>`;
        if (it.custom_details.frosting) detailsHTML += `<li>${it.custom_details.frosting}</li>`;
        if (it.custom_details.message) detailsHTML += `<li>Message: "${it.custom_details.message}"</li>`;
        if (it.custom_details.image_url) {
            const imageUrl = `${API_BASE}${it.custom_details.image_url}`;
            detailsHTML += `<li><a href="${imageUrl}" target="_blank">View Uploaded Image</a></li>`;
        }
        detailsHTML += '</ul>';
    }
    
    // --- RENDER STANDARD ITEM OPTIONS (THE NEW FORM) ---
    if (it.options) {
        detailsHTML = `
        <div class="cart-item-options">
            <div class="cart-option-group">
                <label for="size-${idx}">Size:</label>
                <select id="size-${idx}" onchange="updateCartItemOptions(${idx})">
                    <option value="small" ${it.options.size === 'small' ? 'selected' : ''}>Small (Base Price)</option>
                    <option value="medium" ${it.options.size === 'medium' ? 'selected' : ''}>Medium (+₹100)</option>
                    <option value="large" ${it.options.size === 'large' ? 'selected' : ''}>Large (+₹200)</option>
                </select>
            </div>
            <div class="cart-option-group">
                <label for="message-${idx}">Message:</label>
                <input 
                    type="text" 
                    id="message-${idx}" 
                    value="${it.options.message || ''}" 
                    placeholder="Add message (+₹50)" 
                    oninput="updateCartItemOptions(${idx})"
                />
            </div>
        </div>`;
    }

    itemDiv.innerHTML = `
      <div class="cart-item-info">
        <strong>${it.name}</strong>
        ${detailsHTML}
      </div>
      <div class="cart-item-controls">
        <span class="cart-item-price">₹${itemPrice.toFixed(2)}</span>
        <button onclick="removeFromCart(${idx})">Remove</button>
      </div>
    `;
    list.appendChild(itemDiv);
  });

  const totalDiv = document.createElement('div');
  totalDiv.className = 'cart-total';
  totalDiv.textContent = `Total: ₹${total.toFixed(2)}`;
  list.appendChild(totalDiv);
}

// backward-compatible alias
function loadCartItems() { loadCartItemsForCartPage(); }

// --- NEW FUNCTION: Recalculates price based on options ---
function recalculatePrice(item) {
    if (item.custom_details) {
        // Custom cakes have their price set on creation, don't change it.
        return item.price;
    }
    
    if (item.options) {
        let finalPrice = item.base_price; // Start with the base
        
        // Add size upcharge
        if (item.options.size === 'medium') finalPrice += 100;
        if (item.options.size === 'large') finalPrice += 200;
        
        // Add message upcharge
        if (item.options.message && item.options.message !== "") finalPrice += 50;
        
        return finalPrice;
    }
    
    // Fallback for any old items
    return item.base_price;
}

// --- NEW FUNCTION: Called by the new in-cart form ---
function updateCartItemOptions(index) {
    const cart = _readCart();
    if (!cart[index]) return;

    const item = cart[index];
    
    // 1. Get new values from the form
    const sizeSelect = document.getElementById(`size-${index}`);
    const messageInput = document.getElementById(`message-${index}`);
    
    if (sizeSelect) item.options.size = sizeSelect.value;
    if (messageInput) item.options.message = messageInput.value;
    
    // 2. Recalculate the price
    item.price = recalculatePrice(item);
    
    // 3. Save and re-render
    _writeCart(cart);
    loadCartItemsForCartPage();
}


function changeQuantity(index, delta) {
  // This function is now deprecated by the new design
  // but we keep removeFromCart
}

function removeFromCart(index) {
  const cart = _readCart();
  cart.splice(index, 1);
  _writeCart(cart);
  updateCartCount();
  loadCartItemsForCartPage();
}

/* ---------- Clear cart ---------- */
function clearCart() {
  localStorage.removeItem('cart');
  updateCartCount();
  loadCartItemsForCartPage();
  toast('Cart cleared');
}
function confirmClearCart() {
  if (confirm('Are you sure you want to clear the entire cart?')) clearCart();
}

/* ---------- Proceed to Checkout (REQUIRES LOGIN) ---------- */
function proceedToCheckout() {
  const cart = _readCart();
  if (!cart.length) {
    toast('Your cart is empty.');
    return;
  }

  // check localStorage for stored user & token
  let user = null;
  try { user = JSON.parse(localStorage.getItem('wisk_user') || 'null'); } catch (e) { user = null; }

  if (!user || !user.token) {
    const returnTarget = encodeURIComponent('cart.html');
    window.location.href = `index.html?showLogin=customer&returnTo=${returnTarget}`;
    return;
  }

  // User is signed in — proceed to server order flow
  sendOrderToServer();
}

/* ---------- Checkout helper (server integration) ---------- */
async function sendOrderToServer() {
  const user = JSON.parse(localStorage.getItem('wisk_user') || 'null');
  if (!user || !user.token) {
    proceedToCheckout(); // will force login
    return;
  }
  const cart = _readCart();
  
  // Send the full cart item, including all details
  const items = cart.map(it => ({ 
      data_product_id: it.id, 
      quantity: it.quantity,
      price: it.price, // Send the final, calculated price
      custom_details: it.custom_details || null,
      options: it.options || null // Send the new options
  }));

  try {
    const res = await fetch(`${API_BASE}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + user.token
      },
      body: JSON.stringify({ items })
    });
    const data = await res.json();
    if (res.ok) {
      clearCart();
      toast('Order placed successfully');
      console.log('order response', data);
      
      // Redirect to the orders page
      window.location.href = 'orders.html';
      
      return;
    } else {
      if (res.status === 401) {
        localStorage.removeItem('wisk_user');
        toast('Session expired — please sign in again.');
        window.location.href = `index.html?showLogin=customer&returnTo=${encodeURIComponent('cart.html')}`;
        return;
      }
      toast(data.msg || 'Order failed');
    }
  } catch (err) {
    console.error(err);
    toast('Failed to contact server');
  }
}

/* ---------- Toast ---------- */
function toast(msg, ms = 1500) {
  let t = document.getElementById('app-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'app-toast';
    Object.assign(t.style, {
      position: 'fixed', right: '18px', bottom: '18px',
      padding: '10px 14px', background: 'rgba(0,0,0,0.8)',
      color: '#fff', borderRadius: '8px', zIndex: 9999,
      fontSize: '14px', transition: 'opacity .25s', opacity: '0'
    });
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = '1';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => (t.style.opacity = '0'), ms);
}

/* ---------- Init ---------- */
// This is the only part that needs to wait for the DOM
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  // `loadCartItemsForCartPage` is called from cart.html body's `onload`
});  