# Feature checklist

## Menu

- [ ] Cards rendered from the array (no menu items typed into the HTML).
- [ ] One filter button per category plus All; aria-pressed shows the active one.

## Cart

- [ ] Add, remove, +/- quantity; totals update at once.
- [ ] Rupees formatted with Cart.formatINR.
- [ ] FIRSTBITE works in any letter case.
- [ ] Delivery note shows the gap.
- [ ] Refresh keeps the cart.

## Form

- [ ] Cart.validateEnquiry runs before sending; errors appear next to fields.
- [ ] Focus moves to the first field with an error.

## Quality

- [ ] All 8 tests pass (node --test).
- [ ] Keyboard only: filters, cart buttons and form all work.
- [ ] No errors in the browser console.
