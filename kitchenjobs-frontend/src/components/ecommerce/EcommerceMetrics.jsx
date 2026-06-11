"use client";

import React from "react";
import Badge from "../ui/badge/Badge";
import {
  Users,
  BriefcaseBusiness,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

export const EcommerceMetrics = () => {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
          <Users size={24} className="text-gray-800 dark:text-white/90" />
        </div>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Total Applications
            </span>
            <h4 className="mt-2 text-2xl font-bold text-gray-800 dark:text-white/90">
              3,782
            </h4>
          </div>

          <Badge color="success">
            <TrendingUp size={14} />
            11.01%
          </Badge>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
          <BriefcaseBusiness size={24} className="text-gray-800 dark:text-white/90" />
        </div>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Active Jobs
            </span>
            <h4 className="mt-2 text-2xl font-bold text-gray-800 dark:text-white/90">
              59
            </h4>
          </div>

          <Badge color="error">
            <TrendingDown size={14} />
            9.05%
          </Badge>
        </div>
      </div>
    </div>
  );
};