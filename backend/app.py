from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import uuid
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__, static_folder=BASE_DIR)
CORS(app)

# ---------------- LOCAL DATA ----------------

local_users = {}

local_products = [
    {
        "productId": "p1",
        "name": "Fresh Apples",
        "category": "Fruits",
        "price": 120,
        "stock": 30,
        "image": "/images/fruitsbg.jpg"
    },
    {
        "productId": "p2",
        "name": "Bananas",
        "category": "Fruits",
        "price": 60,
        "stock": 40,
        "image": "/images/fruitsbg.jpg"
    },
    {
        "productId": "p3",
        "name": "Fresh Vegetables",
        "category": "Vegetables",
        "price": 180,
        "stock": 18,
        "image": "/images/vegetablesbg.jpg"
    },
    {
        "productId": "p4",
        "name": "Milk",
        "category": "Dairy",
        "price": 35,
        "stock": 25,
        "image": "/images/dairybg.jpg"
    },
    {
        "productId": "p5",
        "name": "Curd",
        "category": "Dairy",
        "price": 50,
        "stock": 20,
        "image": "/images/dairybg.jpg"
    },
    {
        "productId": "p6",
        "name": "Bread",
        "category": "Grains",
        "price": 40,
        "stock": 20,
        "image": "/images/grainsbg.jpg"
    },
    {
        "productId": "p7",
        "name": "Rice Bag",
        "category": "Grains",
        "price": 550,
        "stock": 15,
        "image": "/images/grainsbg.jpg"
    }
]

local_orders = []


# ---------------- HELPERS ----------------

def is_valid_phone(phone: str) -> bool:
    return phone.isdigit() and len(phone) == 10


def is_valid_pincode(pincode: str) -> bool:
    return pincode.isdigit() and len(pincode) == 6


def find_product_by_id(product_id: str):
    return next((p for p in local_products if p["productId"] == product_id), None)


# ---------------- PAGE ROUTES ----------------

@app.route("/")
def serve_home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/fruits")
def serve_fruits():
    return send_from_directory(BASE_DIR, "fruits.html")


@app.route("/vegetables")
def serve_vegetables():
    return send_from_directory(BASE_DIR, "vegetables.html")


@app.route("/dairy")
def serve_dairy():
    return send_from_directory(BASE_DIR, "dairy.html")


@app.route("/grains")
def serve_grains():
    return send_from_directory(BASE_DIR, "grains.html")


@app.route("/cart")
def serve_cart():
    return send_from_directory(BASE_DIR, "cart.html")


@app.route("/confirmation")
def serve_confirmation():
    return send_from_directory(BASE_DIR, "confirmation.html")


# ---------------- STATIC FILE ROUTES ----------------

@app.route("/style.css")
def serve_style_css():
    return send_from_directory(BASE_DIR, "style.css")


@app.route("/home.css")
def serve_home_css():
    return send_from_directory(BASE_DIR, "home.css")


@app.route("/fruits.css")
def serve_fruits_css():
    return send_from_directory(BASE_DIR, "fruits.css")


@app.route("/vegetables.css")
def serve_vegetables_css():
    return send_from_directory(BASE_DIR, "vegetables.css")


@app.route("/dairy.css")
def serve_dairy_css():
    return send_from_directory(BASE_DIR, "dairy.css")


@app.route("/grains.css")
def serve_grains_css():
    return send_from_directory(BASE_DIR, "grains.css")


@app.route("/cart.css")
def serve_cart_css():
    return send_from_directory(BASE_DIR, "cart.css")


@app.route("/confirmation.css")
def serve_confirmation_css():
    return send_from_directory(BASE_DIR, "confirmation.css")


@app.route("/app.js")
def serve_app_js():
    return send_from_directory(BASE_DIR, "app.js")


@app.route("/images/<path:filename>")
def serve_images(filename):
    return send_from_directory(os.path.join(BASE_DIR, "images"), filename)


# ---------------- HEALTH ----------------

@app.route("/health")
def health():
    return jsonify({"status": "healthy"}), 200


# ---------------- AUTH ROUTES ----------------

@app.route("/auth/register", methods=["POST"])
def register_user():
    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = data.get("phone", "").strip()
    password = data.get("password", "").strip()

    if not name or not email or not phone or not password:
        return jsonify({"error": "name, email, phone and password are required"}), 400

    if not is_valid_phone(phone):
        return jsonify({"error": "Phone number must be exactly 10 digits"}), 400

    if email in local_users:
        return jsonify({"error": "User already exists"}), 409

    local_users[email] = {
        "name": name,
        "email": email,
        "phone": phone,
        "passwordHash": generate_password_hash(password),
        "createdAt": datetime.utcnow().isoformat()
    }

    return jsonify({
        "message": "Registration successful",
        "user": {
            "name": name,
            "email": email,
            "phone": phone
        }
    }), 201


@app.route("/auth/login", methods=["POST"])
def login_user():
    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "").strip()

    if not email or not password:
        return jsonify({"error": "email and password are required"}), 400

    user = local_users.get(email)
    if not user:
        return jsonify({"error": "User not found"}), 404

    if not check_password_hash(user["passwordHash"], password):
        return jsonify({"error": "Invalid password"}), 401

    return jsonify({
        "message": "Login successful",
        "user": {
            "name": user["name"],
            "email": user["email"],
            "phone": user["phone"]
        }
    }), 200


# ---------------- PRODUCT ROUTES ----------------

@app.route("/products", methods=["GET"])
def get_products():
    category = request.args.get("category", "").strip().lower()

    if category:
        filtered_products = [
            product for product in local_products
            if product["category"].lower() == category
        ]
        return jsonify(filtered_products), 200

    return jsonify(local_products), 200


@app.route("/products/<product_id>", methods=["GET"])
def get_single_product(product_id):
    product = find_product_by_id(product_id)
    if not product:
        return jsonify({"error": "Product not found"}), 404
    return jsonify(product), 200


# ---------------- ORDER ROUTES ----------------

@app.route("/orders", methods=["POST"])
def place_order():
    data = request.get_json() or {}

    customer_name = data.get("customerName", "").strip()
    phone = data.get("phone", "").strip()
    address = data.get("address", "").strip()
    landmark = data.get("landmark", "").strip()
    pincode = data.get("pincode", "").strip()
    payment_method = data.get("paymentMethod", "").strip()
    user_email = data.get("userEmail", "").strip().lower()
    items = data.get("items", [])

    if not customer_name or not phone or not address or not pincode or not payment_method or not items:
        return jsonify({
            "error": "customerName, phone, address, pincode, paymentMethod and items are required"
        }), 400

    if not is_valid_phone(phone):
        return jsonify({"error": "Phone number must be exactly 10 digits"}), 400

    if not is_valid_pincode(pincode):
        return jsonify({"error": "Pincode must be exactly 6 digits"}), 400

    allowed_payment_methods = ["COD", "UPI", "Card"]
    if payment_method not in allowed_payment_methods:
        return jsonify({"error": "Invalid payment method"}), 400

    total_amount = 0
    order_items = []

    for item in items:
        product_id = item.get("productId")
        quantity = int(item.get("quantity", 1))

        if not product_id or quantity <= 0:
            return jsonify({"error": "Invalid productId or quantity"}), 400

        product = find_product_by_id(product_id)
        if not product:
            return jsonify({"error": f"Product not found: {product_id}"}), 404

        if product["stock"] < quantity:
            return jsonify({"error": f"Insufficient stock for {product['name']}"}), 400

        product["stock"] -= quantity
        item_total = product["price"] * quantity
        total_amount += item_total

        order_items.append({
            "productId": product["productId"],
            "name": product["name"],
            "price": product["price"],
            "quantity": quantity,
            "itemTotal": item_total
        })

    order_id = str(uuid.uuid4())
    payment_status = "Pending" if payment_method == "COD" else "Paid"

    order_item = {
        "orderId": order_id,
        "userEmail": user_email,
        "customerName": customer_name,
        "phone": phone,
        "address": address,
        "landmark": landmark,
        "pincode": pincode,
        "paymentMethod": payment_method,
        "paymentStatus": payment_status,
        "items": order_items,
        "totalAmount": total_amount,
        "status": "Placed",
        "createdAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    }

    local_orders.append(order_item)

    return jsonify({
        "message": "Order placed successfully",
        "order": order_item
    }), 201


@app.route("/orders/<order_id>", methods=["GET"])
def get_order(order_id):
    order = next((o for o in local_orders if o["orderId"] == order_id), None)
    if not order:
        return jsonify({"error": "Order not found"}), 404
    return jsonify(order), 200


@app.route("/orders/user/<email>", methods=["GET"])
def get_user_orders(email):
    email = email.strip().lower()

    user_orders = [
        order for order in local_orders
        if order.get("userEmail", "").lower() == email
    ]

    user_orders.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return jsonify(user_orders), 200


# ---------------- START APP ----------------

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)