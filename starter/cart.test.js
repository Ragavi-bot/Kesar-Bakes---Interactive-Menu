// node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./cart.js');
const MENU = require('./menu.json').items;

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, removeItem: (k) => { delete data[k]; }, data };
}

test('formatINR uses Indian grouping and no paise', () => {
  assert.equal(C.formatINR(1370), '\u20b91,370');
  assert.equal(C.formatINR(125000), '\u20b91,25,000');
  assert.equal(C.formatINR(0), '\u20b90');
});

test('add, merge and cap quantities without changing the old cart', () => {
  const empty = [];
  const one = C.addItem(empty, 'eggless-brownies');
  assert.deepEqual(empty, []);
  assert.deepEqual(one, [{ id: 'eggless-brownies', qty: 1 }]);
  const two = C.addItem(one, 'eggless-brownies', 2);
  assert.deepEqual(two, [{ id: 'eggless-brownies', qty: 3 }]);
  assert.deepEqual(C.addItem(two, 'eggless-brownies', 50), [{ id: 'eggless-brownies', qty: C.MAX_QTY }]);
  assert.throws(() => C.addItem([], 'banana-bread', 0), RangeError);
  assert.throws(() => C.addItem([], 'banana-bread', 1.5), RangeError);
});

test('setQuantity and removeItem', () => {
  let cart = C.addItem(C.addItem([], 'banana-bread'), 'millet-crackers', 2);
  assert.deepEqual(C.setQuantity(cart, 'banana-bread', 4), [{ id: 'banana-bread', qty: 4 }, { id: 'millet-crackers', qty: 2 }]);
  assert.deepEqual(C.setQuantity(cart, 'banana-bread', 0), [{ id: 'millet-crackers', qty: 2 }]);
  assert.deepEqual(C.setQuantity(cart, 'banana-bread', 99)[0].qty, C.MAX_QTY);
  assert.throws(() => C.setQuantity(cart, 'banana-bread', -1), RangeError);
  assert.deepEqual(C.removeItem(cart, 'millet-crackers'), [{ id: 'banana-bread', qty: 1 }]);
  assert.deepEqual(C.setQuantity(cart, 'no-such-item', 3), cart);
});

test('lines and subtotal use menu prices and skip items you cannot order', () => {
  let cart = C.addItem([], 'kesar-pista-cake');
  cart = C.addItem(cart, 'eggless-brownies', 2);
  cart = C.addItem(cart, 'custom-birthday-cake');
  const lines = C.cartLines(cart, MENU);
  assert.deepEqual(lines.map((l) => [l.id, l.lineTotal]), [['kesar-pista-cake', 650], ['eggless-brownies', 720]]);
  assert.equal(C.subtotal(cart, MENU), 1370);
});

test('FIRSTBITE gives 10% rounded to the rupee', () => {
  assert.equal(C.discountFor(1370, 'FIRSTBITE'), 137);
  assert.equal(C.discountFor(1370, '  firstbite '), 137);
  assert.equal(C.discountFor(285, 'FIRSTBITE'), 29);
  assert.equal(C.discountFor(1370, 'FREECAKE'), 0);
});

test('free delivery needs more than 800 to pay', () => {
  assert.equal(C.freeDeliveryGap(400), 401);
  assert.equal(C.freeDeliveryGap(800), 1);
  assert.equal(C.freeDeliveryGap(801), 0);
  assert.equal(C.freeDeliveryGap(1233), 0);
});

test('cart survives a refresh, and bad saved data is ignored', () => {
  const store = fakeStorage();
  const cart = C.addItem([], 'rose-milk-cupcakes', 2);
  C.saveCart(store, cart);
  assert.deepEqual(C.loadCart(store), cart);
  assert.deepEqual(C.loadCart(fakeStorage()), []);
  assert.deepEqual(C.loadCart(fakeStorage({ [C.STORAGE_KEY]: '{not json' })), []);
  assert.deepEqual(C.loadCart(fakeStorage({ [C.STORAGE_KEY]: '{"id":"x"}' })), []);
  const mixed = JSON.stringify([{ id: 'banana-bread', qty: 2 }, { id: 'banana-bread' }, { id: 7, qty: 1 }, { id: 'millet-crackers', qty: -3 }]);
  assert.deepEqual(C.loadCart(fakeStorage({ [C.STORAGE_KEY]: mixed })), [{ id: 'banana-bread', qty: 2 }]);
});

test('enquiry form rules', () => {
  const good = { name: 'Asha Verma', phone: '+91 10000 00001', item: 'kesar-pista-cake', quantity: '1', date: '2026-12-08', method: 'pickup', address: '' };
  assert.deepEqual(C.validateEnquiry(good, '2026-12-07', MENU), { ok: true, errors: {} });
  const bad = C.validateEnquiry({ ...good, name: 'A', phone: '12345', quantity: '0', date: '2026-12-06', method: '' }, '2026-12-07', MENU);
  assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['date', 'method', 'name', 'phone', 'quantity']);
  assert.equal(C.validateEnquiry({ ...good, item: 'custom-birthday-cake', date: '2026-12-07' }, '2026-12-07', MENU).errors.date, "Custom cakes need 24 hours' notice.");
  assert.equal(C.validateEnquiry({ ...good, item: 'custom-birthday-cake' }, '2026-12-07', MENU).ok, true);
  assert.equal(C.validateEnquiry({ ...good, method: 'delivery', address: 'short' }, '2026-12-07', MENU).errors.address !== undefined, true);
  assert.equal(C.validateEnquiry({ ...good, item: 'pizza' }, '2026-12-07', MENU).errors.item !== undefined, true);
});
