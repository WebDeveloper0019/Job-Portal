export const focusFirstInvalidField = (root, fieldErrors = {}) => {
  if (typeof window === "undefined") return;

  const scope = root?.querySelector ? root : document;
  const firstField = Object.keys(fieldErrors).find(
    (field) => fieldErrors[field]
  );
  const namedControl = firstField
    ? [...scope.querySelectorAll("input, select, textarea, button")]
      .find((control) => [control.name, control.id].includes(firstField))
    : null;
  namedControl?.focus?.({ preventScroll: true });

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      let invalid = scope.querySelector(
        '[data-validation-error="true"], [aria-invalid="true"]'
      );

      if (!invalid) invalid = namedControl;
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
  });
};
