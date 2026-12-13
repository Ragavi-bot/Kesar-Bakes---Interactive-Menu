// Kesar Bakes menu and cart. menu-data.js gives MENU; cart.js gives Cart.
'use strict';

const els = {
  filters: document.querySelector('.filters'),
  menu: document.getElementById('menu'),
  lines: document.getElementById('cart-lines'),
  empty: document.getElementById('cart-empty'),
  code: document.getElementById('code'),
  subtotal: document.getElementById('subtotal'),
  discount: document.getElementById('discount'),
  payable: document.getElementById('payable'),
  note: document.getElementById('delivery-note'),
  live: document.getElementById('cart-live'),
};

let cart = Cart.loadCart(window.localStorage);
let category = 'All';


function renderFilters() {
  const categories = ['All', ...new Set(MENU.map((item) => item.category))];

  els.filters.replaceChildren();

  categories.forEach((name) => {
    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = name;
    button.setAttribute('aria-pressed', String(category === name));

    button.addEventListener('click', () => {
      category = name;
      renderFilters();
      renderMenu();
    });

    els.filters.appendChild(button);
  });
}



function renderMenu() {
  els.menu.replaceChildren();

  const items = category === 'All'
    ? MENU
    : MENU.filter(item => item.category === category);

  items.forEach(item => {
    const card = document.createElement('article');
    card.className = 'menu-card';

    const image = document.createElement('img');
    image.src = item.image;
    image.alt = item.name;
    image.width = 800;
    image.height = 600;
    image.loading = 'lazy';

    const name = document.createElement('h3');
    name.textContent = item.name;

    const description = document.createElement('p');
    description.textContent = item.description;

    const price = document.createElement('p');
    price.textContent = item.priceNote ||
      Cart.formatINR(item.price);

    const button = document.createElement('button');
    button.type = 'button';

    if (item.orderable === false) {
      button.textContent = 'Enquire';
button.addEventListener('click', () => {
  const enquirySection = document.getElementById('enquiry');
  const enquiryForm = document.getElementById('enquiry-form');
  const itemSelect = enquiryForm.querySelector('select');

  itemSelect.value = item.id;
itemSelect.dispatchEvent(new Event('change', { bubbles: true }));

  enquirySection.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
});
    } else {
      button.textContent = 'Add to cart';
      button.addEventListener('click', () => {
        update(Cart.addItem(cart, item.id));
        els.live.textContent = `Added ${item.name}`;
      });
    }

    card.append(image, name, description, price, button);
    els.menu.appendChild(card);
  });
}



function renderCart() {
  els.lines.replaceChildren();

  const lines = Cart.cartLines(cart, MENU);

  lines.forEach(item => {
    const row = document.createElement('div');
    row.className = 'cart-line';

    const name = document.createElement('h3');
    name.textContent = item.name;

    const quantity = document.createElement('span');
    quantity.textContent = `Quantity: ${item.qty}`;

    const total = document.createElement('p');
    total.textContent = Cart.formatINR(item.lineTotal);

    const decrease = document.createElement('button');
    decrease.type = 'button';
    decrease.textContent = '-';
    decrease.setAttribute('aria-label', `Decrease ${item.name}`);
    decrease.disabled = item.qty <= 1;
    decrease.addEventListener('click', () => {
      update(Cart.setQuantity(cart, item.id, item.qty - 1));
    });

    const increase = document.createElement('button');
    increase.type = 'button';
    increase.textContent = '+';
    increase.setAttribute('aria-label', `Increase ${item.name}`);
    increase.disabled = item.qty >= Cart.MAX_QTY;
    increase.addEventListener('click', () => {
      update(Cart.setQuantity(cart, item.id, item.qty + 1));
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.addEventListener('click', () => {
      update(Cart.removeItem(cart, item.id));
    });

    row.append(name, quantity, decrease, increase, remove, total);
    els.lines.appendChild(row);
  });

  els.empty.hidden = lines.length > 0;

  const amount = Cart.subtotal(cart, MENU);
  const discount = Cart.discountFor(amount, els.code.value);
  const payable = amount - discount;
  const gap = Cart.freeDeliveryGap(payable);

  els.subtotal.textContent = Cart.formatINR(amount);
  els.discount.textContent = Cart.formatINR(discount);
  els.payable.textContent = Cart.formatINR(payable);

  els.note.textContent = gap > 0
    ? `Add ${Cart.formatINR(gap)} more for free delivery (within 5 km).`
    : 'Free delivery within 5 km.';

  Cart.saveCart(window.localStorage, cart);
}


function update(newCart) {
  cart = newCart;
  renderCart();
}


const enquiryForm = document.getElementById('enquiry-form');
const formMessage = document.getElementById('form-message');
const itemSelect = document.getElementById('item');

// Add menu items to the enquiry dropdown.
MENU.forEach(item => {
  const option = document.createElement('option');
  option.value = item.id;
  option.textContent = item.name;
  itemSelect.appendChild(option);
});

// Validate the enquiry form.
enquiryForm.addEventListener('submit', event => {
  event.preventDefault();

  const data = {
    name: enquiryForm.elements.name.value.trim(),
    phone: enquiryForm.elements.phone.value.trim(),
    item: itemSelect.value,
    quantity: Number(enquiryForm.elements.quantity.value),
    date: enquiryForm.elements.date.value,
    method: enquiryForm.elements.method.value,
    address: enquiryForm.elements.address.value.trim()
  };

  const today = new Date().toISOString().slice(0, 10);
 
const result = Cart.validateEnquiry(data, today, MENU);
const firstError = Object.values(result.errors)[0];

if (!result.ok) {
  formMessage.textContent = firstError;
  return;
}


  formMessage.textContent = 'Your enquiry details are valid!';
  enquiryForm.reset();
});

els.code.addEventListener('input', renderCart);
renderFilters();
renderMenu();
renderCart();
