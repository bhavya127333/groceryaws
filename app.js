const API_BASE_URL = "";

let products = [];
let cart = [];
let currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;
let latestOrderId = localStorage.getItem("latestOrderId") || "";

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const orderForm = document.getElementById("order-form");

const showLoginBtn = document.getElementById("show-login");
const showRegisterBtn = document.getElementById("show-register");
const authMessage = document.getElementById("auth-message");
const loggedUser = document.getElementById("logged-user");
const logoutBtn = document.getElementById("logout-btn");
const appSection = document.getElementById("app-section");

const trackingBox = document.getElementById("tracking-box");
const orderHistory = document.getElementById("order-history");
const refreshOrdersBtn = document.getElementById("refresh-orders-btn");

function showAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.style.color = isError ? "red" : "green";
}

function showOrderMessage(message, isError = false) {
  const messageDiv = document.getElementById("message");
  messageDiv.textContent = message;
  messageDiv.style.color = isError ? "red" : "green";
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(phone);
}

function isValidPincode(pincode) {
  return /^\d{6}$/.test(pincode);
}

function updateAuthUI() {
  if (currentUser) {
    loggedUser.classList.remove("hidden");
    logoutBtn.classList.remove("hidden");
    appSection.classList.remove("hidden");

    loggedUser.innerHTML = `
      <strong>Logged in as:</strong><br>
      ${currentUser.name}<br>
      ${currentUser.email}<br>
      ${currentUser.phone}
    `;

    document.getElementById("customerName").value = currentUser.name || "";
    document.getElementById("phone").value = currentUser.phone || "";

    fetchProducts();
    renderCart();
    fetchOrderHistory();

    if (latestOrderId) {
      fetchAndRenderTracking(latestOrderId);
    }
  } else {
    loggedUser.classList.add("hidden");
    logoutBtn.classList.add("hidden");
    appSection.classList.add("hidden");
    trackingBox.innerHTML = "<p>No order placed yet.</p>";
    orderHistory.innerHTML = "<p>No orders yet.</p>";
  }
}

showLoginBtn.addEventListener("click", () => {
  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");
  showLoginBtn.classList.add("active");
  showRegisterBtn.classList.remove("active");
  showAuthMessage("");
});

showRegisterBtn.addEventListener("click", () => {
  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  showRegisterBtn.classList.add("active");
  showLoginBtn.classList.remove("active");
  showAuthMessage("");
});

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    name: document.getElementById("register-name").value.trim(),
    email: document.getElementById("register-email").value.trim(),
    phone: document.getElementById("register-phone").value.trim(),
    password: document.getElementById("register-password").value.trim()
  };

  if (!isValidPhone(payload.phone)) {
    showAuthMessage("Phone number must be exactly 10 digits.", true);
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (response.ok) {
      showAuthMessage("Registration successful. Please login.");
      registerForm.reset();
      showLoginBtn.click();
      document.getElementById("login-email").value = payload.email;
    } else {
      showAuthMessage(result.error || "Registration failed.", true);
    }
  } catch (error) {
    console.error(error);
    showAuthMessage("Server error during registration.", true);
  }
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    email: document.getElementById("login-email").value.trim(),
    password: document.getElementById("login-password").value.trim()
  };

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (response.ok) {
      currentUser = result.user;
      localStorage.setItem("currentUser", JSON.stringify(currentUser));
      showAuthMessage("Login successful.");
      loginForm.reset();
      updateAuthUI();
    } else {
      showAuthMessage(result.error || "Login failed.", true);
    }
  } catch (error) {
    console.error(error);
    showAuthMessage("Server error during login.", true);
  }
});

logoutBtn.addEventListener("click", () => {
  currentUser = null;
  cart = [];
  latestOrderId = "";
  localStorage.removeItem("currentUser");
  localStorage.removeItem("latestOrderId");
  showAuthMessage("Logged out successfully.");
  updateAuthUI();
});

async function fetchProducts() {
  try {
    const response = await fetch(`${API_BASE_URL}/products`);
    if (!response.ok) {
      throw new Error("Failed to fetch products");
    }

    products = await response.json();
    renderProducts();
  } catch (error) {
    console.error("Error fetching products:", error);
    document.getElementById("product-list").innerHTML = "<p>Failed to load products.</p>";
  }
}

function renderProducts() {
  const productList = document.getElementById("product-list");
  productList.innerHTML = "";

  if (!Array.isArray(products) || products.length === 0) {
    productList.innerHTML = "<p>No products available.</p>";
    return;
  }

  products.forEach((product) => {
    const card = document.createElement("div");
    card.className = "product-card";

    card.innerHTML = `
      <img src="${product.image || "https://via.placeholder.com/300x200?text=No+Image"}" alt="${product.name}">
      <h3>${product.name}</h3>
      <p><strong>Category:</strong> ${product.category}</p>
      <p><strong>Price:</strong> ₹${product.price}</p>
      <p><strong>Stock:</strong> ${product.stock}</p>
      <button type="button" onclick="addToCart('${product.productId}')">Add to Cart</button>
    `;

    productList.appendChild(card);
  });
}

function addToCart(productId) {
  const selectedProduct = products.find((p) => p.productId === productId);
  if (!selectedProduct) return;

  const existingItem = cart.find((item) => item.productId === productId);

  if (existingItem) {
    if (existingItem.quantity < selectedProduct.stock) {
      existingItem.quantity += 1;
    } else {
      alert("Cannot add more than available stock.");
    }
  } else {
    if (selectedProduct.stock > 0) {
      cart.push({
        productId: selectedProduct.productId,
        name: selectedProduct.name,
        quantity: 1
      });
    } else {
      alert("This product is out of stock.");
    }
  }

  renderCart();
}

function renderCart() {
  const cartItemsDiv = document.getElementById("cart-items");
  cartItemsDiv.innerHTML = "";

  if (cart.length === 0) {
    cartItemsDiv.innerHTML = "<p>Cart is empty.</p>";
    return;
  }

  let totalItems = 0;

  cart.forEach((item, index) => {
    totalItems += item.quantity;

    const cartItem = document.createElement("div");
    cartItem.className = "cart-item";

    cartItem.innerHTML = `
      <div>
        <strong>${item.name}</strong><br>
        Quantity: ${item.quantity}
      </div>
      <div class="cart-actions">
        <button type="button" onclick="increaseQuantity(${index})">+</button>
        <button type="button" onclick="decreaseQuantity(${index})">-</button>
      </div>
    `;

    cartItemsDiv.appendChild(cartItem);
  });

  const summary = document.createElement("div");
  summary.className = "cart-summary";
  summary.innerHTML = `<strong>Total Items:</strong> ${totalItems}`;
  cartItemsDiv.appendChild(summary);
}

function increaseQuantity(index) {
  const cartItem = cart[index];
  const product = products.find((p) => p.productId === cartItem.productId);

  if (!product) return;

  if (cartItem.quantity < product.stock) {
    cartItem.quantity += 1;
    renderCart();
  } else {
    alert("Stock limit reached.");
  }
}

function decreaseQuantity(index) {
  cart[index].quantity -= 1;

  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  renderCart();
}

orderForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const customerName = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const address = document.getElementById("address").value.trim();
  const landmark = document.getElementById("landmark").value.trim();
  const pincode = document.getElementById("pincode").value.trim();
  const paymentMethod = document.getElementById("paymentMethod").value;

  if (!currentUser) {
    showOrderMessage("Please login first.", true);
    return;
  }

  if (!customerName || !phone || !address || !pincode || !paymentMethod) {
    showOrderMessage("Please fill all required delivery and payment details.", true);
    return;
  }

  if (!isValidPhone(phone)) {
    showOrderMessage("Phone number must be exactly 10 digits.", true);
    return;
  }

  if (!isValidPincode(pincode)) {
    showOrderMessage("Pincode must be exactly 6 digits.", true);
    return;
  }

  if (cart.length === 0) {
    showOrderMessage("Please add items to cart.", true);
    return;
  }

  const payload = {
    customerName,
    phone,
    address,
    landmark,
    pincode,
    paymentMethod,
    userEmail: currentUser.email,
    items: cart.map((item) => ({
      productId: item.productId,
      quantity: item.quantity
    }))
  };

  try {
    const response = await fetch(`${API_BASE_URL}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (response.ok) {
      const order = result.order;
      latestOrderId = order.orderId;
      localStorage.setItem("latestOrderId", latestOrderId);

      showOrderMessage(
        `Order placed successfully. Order ID: ${order.orderId}. Payment Status: ${order.paymentStatus}`,
        false
      );

      cart = [];
      renderCart();
      orderForm.reset();
      document.getElementById("customerName").value = currentUser.name || "";
      document.getElementById("phone").value = currentUser.phone || "";

      fetchProducts();
      fetchAndRenderTracking(order.orderId);
      fetchOrderHistory();
    } else {
      showOrderMessage(result.error || "Failed to place order.", true);
    }
  } catch (error) {
    console.error("Order error:", error);
    showOrderMessage("Server error while placing order.", true);
  }
});

async function fetchAndRenderTracking(orderId) {
  try {
    const response = await fetch(`${API_BASE_URL}/orders/${orderId}`);
    const result = await response.json();

    if (!response.ok) {
      trackingBox.innerHTML = "<p>Unable to fetch order tracking.</p>";
      return;
    }

    trackingBox.innerHTML = `
      <div>
        <strong>Order ID:</strong> ${result.orderId}<br>
        <strong>Name:</strong> ${result.customerName}<br>
        <strong>Phone:</strong> ${result.phone}<br>
        <strong>Address:</strong> ${result.address}<br>
        <strong>Landmark:</strong> ${result.landmark || "-"}<br>
        <strong>Pincode:</strong> ${result.pincode}<br>
        <strong>Payment Method:</strong> ${result.paymentMethod}<br>
        <strong>Payment Status:</strong> ${result.paymentStatus}<br>
        <span class="status-pill">${result.status}</span>
      </div>
    `;
  } catch (error) {
    console.error(error);
    trackingBox.innerHTML = "<p>Unable to fetch order tracking.</p>";
  }
}

async function fetchOrderHistory() {
  if (!currentUser) return;

  try {
    const response = await fetch(`${API_BASE_URL}/orders/user/${encodeURIComponent(currentUser.email)}`);
    const result = await response.json();

    if (!response.ok || !Array.isArray(result) || result.length === 0) {
      orderHistory.innerHTML = "<p>No orders yet.</p>";
      return;
    }

    orderHistory.innerHTML = "";

    result.forEach((order) => {
      const div = document.createElement("div");
      div.className = "order-card";

      div.innerHTML = `
        <div>
          <strong>Order ID:</strong> ${order.orderId}<br>
          <strong>Total:</strong> ₹${order.totalAmount}<br>
          <strong>Payment:</strong> ${order.paymentMethod} (${order.paymentStatus})<br>
          <strong>Address:</strong> ${order.address}<br>
          <strong>Created:</strong> ${order.createdAt}
        </div>
        <div>
          <span class="status-pill">${order.status}</span><br><br>
          <button type="button" onclick="fetchAndRenderTracking('${order.orderId}')">Track</button>
        </div>
      `;

      orderHistory.appendChild(div);
    });
  } catch (error) {
    console.error(error);
    orderHistory.innerHTML = "<p>Failed to load order history.</p>";
  }
}

refreshOrdersBtn.addEventListener("click", fetchOrderHistory);

updateAuthUI();
