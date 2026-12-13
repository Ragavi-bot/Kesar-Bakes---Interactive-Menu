# Cart rules (agreed with the client for this exercise)

| Rule | Detail |
|---|---|
| Prices | Whole rupees, from the menu. Shown with Indian grouping: ₹1,25,000. |
| Custom birthday cake | Not added to the cart. Its button says "Enquire" and opens the enquiry form with the cake selected. |
| Quantity | 1 to 20 per item. 0 removes the line. |
| FIRSTBITE | 10% off the subtotal, rounded to the nearest rupee. Code is not case-sensitive. One code only. |
| Free delivery | When the amount to pay (after the discount) is above ₹800, within 5 km. Otherwise show how much more to add. |
| Saving | The cart is saved in localStorage after every change and loaded on page open. Bad saved data is ignored, not shown as an error. |
| Messages | Adding an item is announced to screen readers (polite live region). |

The bakery has not set a delivery fee for orders under ₹800. Do not invent one; show the "add more" message instead.
