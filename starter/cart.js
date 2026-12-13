/* Cart and form logic for Kesar Bakes: plain functions, no DOM, so Node can test them.
   Browser: <script src="cart.js"> gives window.Cart.   Tests: node --test   (Node 22.13+)

   A cart is an array of lines: [{ id: "eggless-brownies", qty: 2 }, ...] in the order items were added.
   Every function returns a NEW cart; never change the one you were given. */
(function (root) {
  'use strict';

  const MAX_QTY = 20;
  const FREE_DELIVERY_ABOVE = 800;    // "Free delivery within 5 km on orders above Rs 800"
  const CODE = 'FIRSTBITE';           // 10% off the first order
  const STORAGE_KEY = 'kesar-cart';

  /** "Rs" formatting with Indian digit grouping and no paise: 125000 -> "\u20b91,25,000". Use Intl.NumberFormat("en-IN"). */
  
function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}


  /** Add qty (a whole number >= 1, otherwise throw a RangeError). Same id again adds to its line. Never above MAX_QTY. */
 
function addItem(cart, id, qty = 1) {
  if (!Number.isInteger(qty) || qty < 1) {
    throw new RangeError("Quantity must be a whole number of at least 1");
  }

  const existing = cart.find(item => item.id === id);

  if (existing) {
    return cart.map(item =>
      item.id === id
        ? { ...item, qty: Math.min(item.qty + qty, MAX_QTY) }
        : { ...item }
    );
  }

  return [...cart.map(item => ({ ...item })), {
    id: id,
    qty: Math.min(qty, MAX_QTY)
  }];
}


  /** Remove the whole line. */
 
function removeItem(cart, id) {
  return cart
    .filter(item => item.id !== id)
    .map(item => ({ ...item }));
}


  /** qty 0 removes the line; above MAX_QTY becomes MAX_QTY; negative or not whole -> RangeError. Unknown id: unchanged copy. */

function setQuantity(cart, id, qty) {
  if (!Number.isInteger(qty) || qty < 0) {
    throw new RangeError("Quantity must be a non-negative whole number");
  }

  if (qty === 0) {
    return removeItem(cart, id);
  }

  return cart.map(item =>
    item.id === id
      ? { ...item, qty: Math.min(qty, MAX_QTY) }
      : { ...item }
  );
}


  /** [{ id, name, price, qty, lineTotal }] for lines whose item is in the menu AND orderable. */
 
function cartLines(cart, menu) {
  return cart.flatMap(line => {
    const product = menu.find(item => item.id === line.id);

    if (!product || product.orderable === false) {
      return [];
    }

    return [{
      id: line.id,
      name: product.name,
      price: product.price,
      qty: line.qty,
      lineTotal: product.price * line.qty
    }];
  });
}


  /** Sum of the line totals. */
  
function subtotal(cart, menu) {
  return cartLines(cart, menu).reduce(
    (total, item) => total + item.lineTotal,
    0
  );
}


  /** 10% of the subtotal, rounded to the nearest rupee, if code is FIRSTBITE (ignore case and spaces); else 0. */
 
function discountFor(amount, code) {
  const normalizedCode = String(code || "").trim().toUpperCase();

  if (normalizedCode === CODE) {
    return Math.round(amount * 0.10);
  }

  return 0;
}


  /** How much more the customer must add to get free delivery. Payable must be ABOVE 800, so 800 needs 1 more. */
 
function freeDeliveryGap(payable) {
  return Math.max(0, FREE_DELIVERY_ABOVE + 1 - payable);
}


  /** Read the cart from storage (localStorage in the browser). Bad or missing data -> []. Keep only valid lines. */
  
function loadCart(storage) {
  try {
    const saved = storage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(item =>
      item &&
      typeof item.id === "string" &&
      item.id.trim() !== "" &&
      Number.isInteger(item.qty) &&
      item.qty >= 1
    ).map(item => ({
      id: item.id,
      qty: Math.min(item.qty, MAX_QTY)
    }));
  } catch (error) {
    return [];
  }
}


 
function saveCart(storage, cart) {
  storage.setItem(STORAGE_KEY, JSON.stringify(cart));
}


  /**
   * data = { name, phone, item, quantity, date, method, address }   today = "YYYY-MM-DD"
   * returns { ok, errors: { field: message } } with the messages from enquiry_form_spec.md:
   *   name 2-60 characters; phone 10 digits after removing spaces, dashes and a leading +91;
   *   item must be a menu id; quantity whole number 1-20; date "YYYY-MM-DD", not before today,
   *   and after today for "custom-birthday-cake"; method "delivery" or "pickup"; address 10-200 characters for delivery.
   */
  
function validateEnquiry(data, today, menu) {
  const errors = {};

  const name = String(data.name || "").trim();
  const phone = String(data.phone || "").trim();
  const item = String(data.item || "").trim();
  const quantity = Number(data.quantity);
  const date = String(data.date || "").trim();
  const method = String(data.method || "").trim();
  const address = String(data.address || "").trim();

  // Name validation
  if (name.length < 2 || name.length > 60) {
    errors.name = "Name must be 2-60 characters.";
  }

  // Phone validation
  const normalizedPhone = phone
    .replace(/[\s-]/g, "")
    .replace(/^\+91/, "");

  if (!/^\d{10}$/.test(normalizedPhone)) {
    errors.phone = "Enter a valid 10-digit phone number.";
  }

  // Menu item validation
  const selectedItem = menu.find(product => product.id === item);

  if (!selectedItem) {
    errors.item = "Please select a valid menu item.";
  }

  // Quantity validation
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
    errors.quantity = "Quantity must be between 1 and 20.";
  }

  // Date validation
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const parsedDate = new Date(date + "T00:00:00Z");

  const realDate = validDate &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date;

  if (!realDate || date < today) {
    errors.date = "Please select a valid date that is not in the past.";
  
} else if (item === "custom-birthday-cake") {
  const todayDate = new Date(today + "T00:00:00Z");
  const selectedDate = new Date(date + "T00:00:00Z");

  const hoursDifference =
    (selectedDate - todayDate) / (1000 * 60 * 60);

  if (hoursDifference < 24) {
    errors.date = "Custom cakes need 24 hours' notice.";
  }
}

  // Method validation
  if (!["delivery", "pickup"].includes(method)) {
    errors.method = "Please select delivery or pickup.";
  }

  // Address validation
  if (method === "delivery" && (address.length < 10 || address.length > 200)) {
    errors.address = "Address must be 10-200 characters.";
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors
  };
}


  const api = { MAX_QTY, FREE_DELIVERY_ABOVE, CODE, STORAGE_KEY, formatINR, addItem, removeItem, setQuantity, cartLines,
    subtotal, discountFor, freeDeliveryGap, loadCart, saveCart, validateEnquiry };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Cart = api;
})(this);
