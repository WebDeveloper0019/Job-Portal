const asText = (value, fallback = "") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

export const formatAdminModuleName = (moduleName) =>
  asText(moduleName)
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export const normalizeAdminRoles = (payload) => {
  const source = payload && typeof payload === "object" ? payload : {};
  const roles = Array.isArray(source.roles) ? source.roles : [];

  return {
    note: asText(source.note, "Live role policy from backend."),
    roles: roles
      .filter((role) => role && typeof role === "object")
      .map((role, index) => {
        // `modules` is the current backend contract. Keep the permissions
        // fallback so a rolling deployment remains compatible with older APIs.
        const modules = Array.isArray(role.modules)
          ? role.modules
          : Array.isArray(role.permissions)
            ? role.permissions
            : [];

        return {
          key: asText(role.key, `role-${index + 1}`),
          name: asText(role.name, "Admin role"),
          description: asText(role.description),
          modules: modules.filter((moduleName) => typeof moduleName === "string" && moduleName.trim()),
        };
      }),
  };
};
