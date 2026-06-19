import React from "react";

const Badge = ({
  variant = "light",
  color = "primary",
  size = "md",
  startIcon,
  endIcon,
  children,
}) => {
  const baseStyles =
    "inline-flex items-center justify-center gap-1 rounded-full px-2.5 py-0.5 font-medium";

  const sizeStyles = {
    sm: "text-xs",
    md: "text-sm",
  };

  const variants = {
    light: {
      primary:
        "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",

      success:
        "bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-400",

      error:
        "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400",

      warning:
        "bg-yellow-50 text-yellow-600 dark:bg-yellow-500/15 dark:text-yellow-400",

      info:
        "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400",

      light:
        "bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80",

      dark:
        "bg-gray-600 text-white dark:bg-gray-700 dark:text-white",
    },

    solid: {
      primary: "bg-blue-600 text-white",

      success: "bg-green-600 text-white",

      error: "bg-red-600 text-white",

      warning: "bg-yellow-500 text-white",

      info: "bg-cyan-600 text-white",

      light: "bg-gray-400 text-white",

      dark: "bg-gray-800 text-white",
    },
  };

  const sizeClass = sizeStyles[size];
  const colorClass = variants[variant]?.[color];

  return (
    <span
      className={`${baseStyles} ${sizeClass} ${colorClass}`}
    >
      {startIcon && (
        <span className="mr-1">
          {startIcon}
        </span>
      )}

      {children}

      {endIcon && (
        <span className="ml-1">
          {endIcon}
        </span>
      )}
    </span>
  );
};

export default Badge;
