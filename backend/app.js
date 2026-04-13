const API_BASE_URL = "";

let products = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const showLoginBtn = document.getElementById("show-login");
const showRegisterBtn = document.getElementById("show-register");
const authMessage = document.getElementById("auth-message");
const loggedUser = document.getElementById("logged-user");
const logoutBtn = document.getElementById("logout-btn");
const welcomeText = document.getElementById("welcome-text");
const searchInput = document.getElementById("search-input");
const pageProducts = document.getElementById("product-list");
const cartItemsDiv = document.getElementById("cart-items");
const cartSummaryDiv = document.getElementById("cart-summary");
const orderForm = document.getElementById("order-form");
const confirmationBox = document.getElementById("confirmation-box");

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function showAuthMessage(message, isError = false) {
  if (!authMessage) return;
  authMessage.textContent = message;
  authMessage.style.color = isError ? "red" : "green";
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(phone);
}

function isValidPincode(pincode) {
  return /^\d{6}$/.test(pincode);
}

function updateHeaderUI() {
  if (welcomeText) {
    welcomeText.textContent = currentUser ? `Hi, ${currentUser.name}` : "";
  }

  if (logoutBtn) {
    if (currentUser) logoutBtn.classList.remove("hidden");
    else logoutBtn.classList.add("hidden");
  }

  if (loggedUser) {
    if (currentUser) {
      loggedUser.classList.remove("hidden");
      loggedUser.innerHTML = `
        <strong>Logged in as:</strong><br>
        ${currentUser.name}<br>
        ${currentUser.email}<br>
        ${currentUser.phone}
      `;
    } else {
      loggedUser.classList.add("hidden");
    }
  }
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    currentUser = null;
    localStorage.removeItem("currentUser");
    window.location.href = "/";
  });
}

if (showLoginBtn && showRegisterBtn) {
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
}

if (registerForm) {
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
        headers: { "Content-Type": "application/json" },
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
      showAuthMessage("Server error during registration.", true);
    }
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      email: document.getElementById("login-email").value.trim(),
      password: document.getElementById("login-password").value.trim()
    };

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (response.ok) {
        currentUser = result.user;
        localStorage.setItem("currentUser", JSON.stringify(currentUser));
        window.location.href = "/fruits";
      } else {
        showAuthMessage(result.error || "Login failed.", true);
      }
    } catch (error) {
      showAuthMessage("Server error during login.", true);
    }
  });
}

async function fetchProducts(category = "") {
  try {
    let url = `${API_BASE_URL}/products`;
    if (category) {
      url += `?category=${encodeURIComponent(category)}`;
    }

    const response = await fetch(url);
    products = await response.json();
    renderProducts(products);
  } catch (error) {
    if (pageProducts) {
      pageProducts.innerHTML = "<p>Failed to load products.</p>";
    }
  }
}

function renderProducts(productData = []) {
  if (!pageProducts) return;

  pageProducts.innerHTML = "";

  if (!Array.isArray(productData) || productData.length === 0) {
    pageProducts.innerHTML = "<p>No products available.</p>";
    return;
  }

  productData.forEach((product) => {
    const card = document.createElement("div");
    card.className = "product-card";

    card.innerHTML = `
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <h3>${product.name}</h3>
        <p><strong>Category:</strong> ${product.category}</p>
        <p><strong>Price:</strong> ₹${product.price}</p>
        <p><strong>Stock:</strong> ${product.stock}</p>
        <button type="button" onclick="addToCart('${product.productId}')">Add to Cart</button>
      </div>
    `;

    pageProducts.appendChild(card);
  });
}

function addToCart(productId) {
  const selectedProduct = products.find((p) => p.productId === productId);
  if (!selectedProduct) return;

  const existingItem = cart.find((item) => item.productId === productId);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      productId: selectedProduct.productId,
      name: selectedProduct.name,
      price: selectedProduct.price,
      quantity: 1
    });
  }

  saveCart();
  alert(`${selectedProduct.name} added to cart`);
}

function renderCartPage() {
  if (!cartItemsDiv || !cartSummaryDiv) return;

  cartItemsDiv.innerHTML = "";

  if (cart.length === 0) {
    cartItemsDiv.innerHTML = "<p>Cart is empty.</p>";
    cartSummaryDiv.innerHTML = "<p>No items in cart.</p>";
    return;
  }

  let totalItems = 0;
  let totalAmount = 0;

  cart.forEach((item, index) => {
    totalItems += item.quantity;
    totalAmount += item.quantity * item.price;

    const cartItem = document.createElement("div");
    cartItem.className = "cart-item";
    cartItem.innerHTML = `
      <div>
        <strong>${item.name}</strong><br>
        Quantity: ${item.quantity}<br>
        Price: ₹${item.price}<br>
        Subtotal: ₹${item.quantity * item.price}
      </div>
      <div class="cart-actions">
        <button type="button" onclick="increaseQuantity(${index})">+</button>
        <button type="button" onclick="decreaseQuantity(${index})">-</button>
      </div>
    `;
    cartItemsDiv.appendChild(cartItem);
  });

  cartSummaryDiv.innerHTML = `
    <h3>Order Summary</h3>
    <p><strong>Total Items:</strong> ${totalItems}</p>
    <p><strong>Total Amount:</strong> ₹${totalAmount}</p>
  `;

  if (currentUser) {
    const nameField = document.getElementById("customerName");
    const phoneField = document.getElementById("phone");
    if (nameField) nameField.value = currentUser.name || "";
    if (phoneField) phoneField.value = currentUser.phone || "";
  }
}

function increaseQuantity(index) {
  cart[index].quantity += 1;
  saveCart();
  renderCartPage();
}

function decreaseQuantity(index) {
  cart[index].quantity -= 1;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }
  saveCart();
  renderCartPage();
}

if (orderForm) {
  orderForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!currentUser) {
      alert("Please login first.");
      window.location.href = "/";
      return;
    }

    if (cart.length === 0) {
      alert("Cart is empty.");
      return;
    }

    const payload = {
      customerName: document.getElementById("customerName").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      address: document.getElementById("address").value.trim(),
      landmark: document.getElementById("landmark").value.trim(),
      pincode: document.getElementById("pincode").value.trim(),
      paymentMethod: document.getElementById("paymentMethod").value,
      userEmail: currentUser.email,
      items: cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity
      }))
    };

    if (!payload.customerName || !payload.phone || !payload.address || !payload.pincode || !payload.paymentMethod) {
      alert("Please fill all required details.");
      return;
    }

    if (!isValidPhone(payload.phone)) {
      alert("Phone number must be exactly 10 digits.");
      return;
    }

    if (!isValidPincode(payload.pincode)) {
      alert("Pincode must be exactly 6 digits.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (response.ok) {
        localStorage.setItem("latestOrder", JSON.stringify(result.order));
        cart = [];
        saveCart();
        window.location.href = "/confirmation";
      } else {
        alert(result.error || "Failed to place order.");
      }
    } catch (error) {
      alert("Server error while placing order.");
    }
  });
}

function renderConfirmationPage() {
  if (!confirmationBox) return;

  const latestOrder = JSON.parse(localStorage.getItem("latestOrder"));

  if (!latestOrder) {
    confirmationBox.innerHTML = "<p>No recent order found.</p>";
    return;
  }

  let itemsHtml = "";
  latestOrder.items.forEach((item) => {
    itemsHtml += `
      <div class="order-item">
        <div>
          <strong>${item.name}</strong><br>
          Quantity: ${item.quantity}
        </div>
        <div>₹${item.itemTotal}</div>
      </div>
    `;
  });

  confirmationBox.innerHTML = `
    <div class="success-badge">Order Confirmed</div>
    <h2>Your order has been placed successfully</h2>
    <p><strong>Order ID:</strong> ${latestOrder.orderId}</p>
    <p><strong>Customer:</strong> ${latestOrder.customerName}</p>
    <p><strong>Phone:</strong> ${latestOrder.phone}</p>
    <p><strong>Address:</strong> ${latestOrder.address}</p>
    <p><strong>Landmark:</strong> ${latestOrder.landmark || "-"}</p>
    <p><strong>Pincode:</strong> ${latestOrder.pincode}</p>
    <p><strong>Payment Method:</strong> ${latestOrder.paymentMethod}</p>
    <p><strong>Payment Status:</strong> ${latestOrder.paymentStatus}</p>
    <p><strong>Total Amount:</strong> ₹${latestOrder.totalAmount}</p>
    <div class="confirm-box" style="margin-top:16px;">
      <h3>Ordered Items</h3>
      ${itemsHtml}
    </div>
  `;
}

if (searchInput) {
  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = products.filter((product) =>
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query)
    );
    renderProducts(filtered);
  });
}

updateHeaderUI();
renderCartPage();
renderConfirmationPage();