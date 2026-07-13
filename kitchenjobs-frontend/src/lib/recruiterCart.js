export const RECRUITER_CART_KEY = "kitchenjobs_recruiter_cart";

export const readRecruiterCart = () => {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(RECRUITER_CART_KEY) || "[]");
    return Array.isArray(value) ? value.slice(0, 4) : [];
  } catch {
    return [];
  }
};

export const saveRecruiterCart = (items) => {
  const next = Array.isArray(items) ? items.slice(0, 4) : [];
  window.localStorage.setItem(RECRUITER_CART_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("recruiter-cart-updated"));
  return next;
};

export const addRecruiterCartItem = (item) => {
  const current = readRecruiterCart().filter((entry) => entry.type !== item.type);
  return saveRecruiterCart([...current, item]);
};

export const clearRecruiterCart = () => saveRecruiterCart([]);
