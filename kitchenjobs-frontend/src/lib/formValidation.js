export const focusFirstInvalidField = (root) => {
  if (typeof window === "undefined") return;

  window.requestAnimationFrame(() => {
    const scope = root?.querySelector ? root : document;
    const invalid = scope.querySelector(
      '[data-validation-error="true"], [aria-invalid="true"]'
    );
    if (!invalid) return;

    const container = invalid.matches('[data-validation-error="true"]')
      ? invalid
      : invalid.closest("[data-validation-field]") || invalid;
    const control = invalid.matches("input, select, textarea, button, [contenteditable='true']")
      ? invalid
      : container.querySelector("input, select, textarea, button, [contenteditable='true']");

    container.scrollIntoView({ behavior: "smooth", block: "center" });
    control?.focus?.({ preventScroll: true });
  });
};
