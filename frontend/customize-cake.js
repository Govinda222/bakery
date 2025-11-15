// customize-cake.js
// Handles image upload, dynamic pricing, and adding custom cake to cart

const API_BASE = "http://127.0.0.1:5000"; // change if backend URL differs
const BASE_PRICE = 800;

// Get DOM elements
const nameInput = document.getElementById("cake-name");
const sizeSelect = document.getElementById("size-select");
const flavorSelect = document.getElementById("flavor-select");
const messageInput = document.getElementById("cake-message");
const qtyInput = document.getElementById("qty");
const fileInput = document.getElementById("file-input");
const imagePreview = document.getElementById("image-preview");
const uploadBtn = document.getElementById("upload-btn");
const addToCartBtn = document.getElementById("add-to-cart");
const priceDisplay = document.getElementById("price-display");
const statusMsg = document.getElementById("status-msg");

// Preview elements
const miniImage = document.getElementById("mini-image");
const miniTitle = document.getElementById("mini-title");
const miniSub = document.getElementById("mini-sub");
const miniNote = document.getElementById("mini-note");
const miniPrice = document.getElementById("mini-price");

// Extra option checkboxes
const optChoco = document.getElementById("option-choco-drip");
const optFruit = document.getElementById("option-fruit-top");
const optMsg = document.getElementById("option-custom-message");

let currentCustom = {
  id: "custom-cake-base",
  name: nameInput.value,
  quantity: Number(qtyInput.value),
  price: BASE_PRICE,
  custom_details: {},
};

function getLocalUser() {
  try {
    const raw = localStorage.getItem("wisk_user") || localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getToken() {
  const u = getLocalUser();
  return u && (u.token || u.access_token);
}

// Calculate total based on size and options
function computePrice() {
  const sizeMult = parseFloat(sizeSelect.selectedOptions[0].dataset.mult);
  let price = BASE_PRICE * sizeMult;
  [optChoco, optFruit, optMsg].forEach(opt => {
    if (opt.checked) price += Number(opt.dataset.price);
  });
  return price;
}

function refreshPreview() {
  const flavor = flavorSelect.value;
  const size = sizeSelect.value;
  const price = computePrice();
  const qty = Number(qtyInput.value);
  const message = messageInput.value;

  currentCustom.price = price;
  currentCustom.quantity = qty;
  currentCustom.name = nameInput.value;

  priceDisplay.textContent = `₹${price.toFixed(2)}`;
  miniTitle.textContent = currentCustom.name;
  miniSub.textContent = `${flavor} • ${size}`;
  miniNote.textContent = message || "";
  miniPrice.textContent = `₹${(price * qty).toFixed(2)}`;
}

// Upload image to Flask
async function uploadImage() {
  const file = fileInput.files?.[0];
  if (!file) return alert("Please select an image first!");

  const fd = new FormData();
  fd.append("file", file);
  const token = getToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  statusMsg.textContent = "Uploading...";

  try {
    const res = await fetch(`${API_BASE}/api/upload-image`, {
      method: "POST",
      body: fd,
      headers,
    });
    const data = await res.json();

    if (res.ok && data.image_url) {
      const fullURL = `${API_BASE}${data.image_url}`;
      currentCustom.custom_details.image_url = fullURL;
      currentCustom.custom_details.image_path = data.image_url;
      imagePreview.src = fullURL;
      miniImage.src = fullURL;
      statusMsg.textContent = "Image uploaded successfully!";
    } else {
      statusMsg.textContent = "Upload failed!";
      console.warn(data);
    }
  } catch (err) {
    console.error(err);
    statusMsg.textContent = "Network error uploading image.";
  }
}

// REPLACE existing addToCart() with this version
function addToCart(redirect = true) {
  const details = {
    size: sizeSelect.value,
    flavor: flavorSelect.value,
    message: messageInput.value || null,
    options: {
      choco_drip: !!optChoco.checked,
      fruit_top: !!optFruit.checked,
      fancy_message: !!optMsg.checked
    },
    ...(currentCustom.custom_details?.image_url ? { image_url: currentCustom.custom_details.image_url } : {})
  };

  const item = {
    id: "custom-cake-base",
    name: currentCustom.name || "Custom Cake",
    price: Number(currentCustom.price || BASE_PRICE),
    quantity: Number(currentCustom.quantity || 1),
    custom_details: details,
  };

  // Save to localStorage cart
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  cart.push(item);
  localStorage.setItem('cart', JSON.stringify(cart));

  // UX feedback
  statusMsg.textContent = 'Added to cart';

  // Redirect to cart if requested (true by default)
  if (redirect) {
    // small timeout to ensure storage flush in all browsers (very safe)
    setTimeout(() => {
      window.location.href = 'cart.html';
    }, 70);
  }
}

// Live preview for local image
fileInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (file) {
    const url = URL.createObjectURL(file);
    imagePreview.src = url;
    miniImage.src = url;
    statusMsg.textContent = "Preview ready — click Upload to send to server.";
  }
});

// Recalculate when user changes options
[
  nameInput,
  sizeSelect,
  flavorSelect,
  messageInput,
  qtyInput,
  optChoco,
  optFruit,
  optMsg,
].forEach(el => el.addEventListener("input", refreshPreview));

// Buttons
uploadBtn.addEventListener("click", e => {
  e.preventDefault();
  uploadImage();
});

// REPLACE existing addToCartBtn click handler with this
addToCartBtn.addEventListener('click', (e) => {
  e.preventDefault();

  // Ensure currentCustom details are up to date
  currentCustom.custom_details = currentCustom.custom_details || {};
  currentCustom.custom_details.options = {
    choco_drip: !!optChoco.checked,
    fruit_top: !!optFruit.checked,
    fancy_message: !!optMsg.checked
  };
  currentCustom.custom_details.size = sizeSelect.value;
  currentCustom.custom_details.flavor = flavorSelect.value;
  currentCustom.custom_details.message = messageInput.value || null;

  // recompute price and qty
  currentCustom.price = computePrice();
  currentCustom.quantity = Number(qtyInput.value || 1);

  // Add and redirect to cart
  addToCart(true);
});


// Initial load
document.addEventListener("DOMContentLoaded", refreshPreview);
