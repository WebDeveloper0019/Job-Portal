import Link from "next/link";
import { AlertCircle, Inbox, ShieldAlert, WifiOff } from "lucide-react";
import SimpleLoader from "./SimpleLoader";

const stateConfig = {
  empty: {
    icon: Inbox,
    className: "kj-empty-state",
  },
  error: {
    icon: AlertCircle,
    className: "kj-error-state",
  },
  offline: {
    icon: WifiOff,
    className: "kj-error-state",
  },
  permission: {
    icon: ShieldAlert,
    className: "kj-error-state",
  },
};

export default function StateMessage({
  type = "empty",
  title,
  description,
  actionLabel,
  actionHref,
  action,
  className = "",
}) {
  if (type === "loading") {
    return (
      <SimpleLoader
        label={title || description || "Loading..."}
        className={className || "rounded-3xl border border-orange-100 bg-white shadow-sm"}
      />
    );
  }

  const config = stateConfig[type] || stateConfig.empty;
  const Icon = config.icon;

  return (
    <div
      className={`${config.className} ${className}`.trim()}
      role={["error", "offline", "permission"].includes(type) ? "alert" : "status"}
    >
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-orange-500 shadow-sm">
        <Icon size={22} />
      </div>

      {title ? <h3 className="kj-heading mt-4 text-lg">{title}</h3> : null}

      {description ? (
        <p className="kj-body mx-auto mt-2 max-w-md text-sm text-gray-500">
          {description}
        </p>
      ) : null}

      {action ? <div className="mt-5">{action}</div> : null}

      {!action && actionLabel && actionHref ? (
        <Link href={actionHref} className="kj-button-primary mt-5">
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
