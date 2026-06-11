"use client";

import dynamic from "next/dynamic";
import { MoreHorizontal } from "lucide-react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { useState } from "react";
import { DropdownItem } from "../ui/dropdown/DropdownItem";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

export default function MonthlyTarget() {
  const series = [75.55];

  const options = {
    colors: ["#f97316"],
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "radialBar",
      height: 330,
      sparkline: { enabled: true },
    },
    plotOptions: {
      radialBar: {
        startAngle: -85,
        endAngle: 85,
        hollow: { size: "80%" },
        track: {
          background: "#E4E7EC",
          strokeWidth: "100%",
          margin: 5,
        },
        dataLabels: {
          name: { show: false },
          value: {
            fontSize: "36px",
            fontWeight: "600",
            offsetY: -40,
            color: "#1D2939",
            formatter: (val) => `${val}%`,
          },
        },
      },
    },
    fill: {
      type: "solid",
      colors: ["#f97316"],
    },
    stroke: { lineCap: "round" },
    labels: ["Progress"],
  };

  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="rounded-2xl bg-white px-5 pb-11 pt-5 shadow-sm dark:bg-gray-900 sm:px-6 sm:pt-6">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Monthly Hiring Target
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Target set for this month
            </p>
          </div>

          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="dropdown-toggle"
            >
              <MoreHorizontal
                size={22}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
              />
            </button>

            <Dropdown
              isOpen={isOpen}
              onClose={() => setIsOpen(false)}
              className="w-40 p-2"
            >
              <DropdownItem onItemClick={() => setIsOpen(false)}>
                View More
              </DropdownItem>
              <DropdownItem onItemClick={() => setIsOpen(false)}>
                Export
              </DropdownItem>
            </Dropdown>
          </div>
        </div>

        <div className="relative">
          <div className="max-h-[330px]">
            <ReactApexChart
              options={options}
              series={series}
              type="radialBar"
              height={330}
            />
          </div>

          <span className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-[95%] rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-600">
            +10%
          </span>
        </div>

        <p className="mx-auto mt-10 max-w-[380px] text-center text-sm text-gray-500 sm:text-base">
          You reached 75% of your monthly hiring target. Keep posting quality
          jobs to get more applications.
        </p>
      </div>

      <div className="flex items-center justify-center gap-5 px-6 py-3.5 sm:gap-8 sm:py-5">
        <div>
          <p className="mb-1 text-center text-xs text-gray-500">Target</p>
          <p className="text-center text-base font-semibold text-gray-800 dark:text-white/90">
            20 Hires
          </p>
        </div>

        <div className="h-7 w-px bg-gray-200 dark:bg-gray-800" />

        <div>
          <p className="mb-1 text-center text-xs text-gray-500">Completed</p>
          <p className="text-center text-base font-semibold text-gray-800 dark:text-white/90">
            15 Hires
          </p>
        </div>

        <div className="h-7 w-px bg-gray-200 dark:bg-gray-800" />

        <div>
          <p className="mb-1 text-center text-xs text-gray-500">Today</p>
          <p className="text-center text-base font-semibold text-gray-800 dark:text-white/90">
            3 Interviews
          </p>
        </div>
      </div>
    </div>
  );
}