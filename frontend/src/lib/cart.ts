export interface CartItem {
  productId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
}

const CART_KEY = "cs_cart";

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveCart(cart: CartItem[]): void {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event("cs_cart_update"));
}

export function addToCart(item: CartItem): void {
  const cart = getCart();
  const idx = cart.findIndex(x => x.productId === item.productId);
  if (idx >= 0) {
    cart[idx].quantity += item.quantity;
  } else {
    cart.push(item);
  }
  saveCart(cart);
}

export function removeFromCart(productId: number): void {
  saveCart(getCart().filter(x => x.productId !== productId));
}

export function updateQty(productId: number, quantity: number): void {
  if (quantity <= 0) { removeFromCart(productId); return; }
  const cart = getCart();
  const idx = cart.findIndex(x => x.productId === productId);
  if (idx >= 0) cart[idx].quantity = quantity;
  saveCart(cart);
}

export function clearCart(): void {
  saveCart([]);
}

export function cartTotal(cart: CartItem[]): number {
  return cart.reduce((s, item) => s + item.price * item.quantity, 0);
}
