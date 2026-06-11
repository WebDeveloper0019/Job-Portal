import React, { useState } from "react";

const MultiSelect = ({
  label,
  options,
  defaultSelected = [],
  onChange,
  disabled = false,
}) => {
  const [selectedOptions, setSelectedOptions] = useState(defaultSelected);
  const [isOpen, setIsOpen] = useState(false);

  const toggleDropdown = () => {
    if (disabled) return;
    setIsOpen((prev) => !prev);
  };

  const handleSelect = (optionValue) => {
    const newSelectedOptions = selectedOptions.includes(optionValue)
      ? selectedOptions.filter((value) => value !== optionValue)
      : [...selectedOptions, optionValue];

    setSelectedOptions(newSelectedOptions);

    if (onChange) {
      onChange(newSelectedOptions);
    }
  };

  const removeOption = (value) => {
    const newSelectedOptions = selectedOptions.filter((opt) => opt !== value);

    setSelectedOptions(newSelectedOptions);

    if (onChange) {
      onChange(newSelectedOptions);
    }
  };

  const selectedValuesText = selectedOptions.map(
    (value) => options.find((option) => option.value === value)?.text || ""
  );

  return (
    <div className="w-full">
      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
        {label}
      </label>

      <div className="relative z-20 inline-block w-full">
        <div className="relative flex flex-col items-center">
          <div onClick={toggleDropdown} className="w-full">
            <div className="mb-2 flex min-h-11 rounded-lg border border-gray-300 py-1.5 pl-3 pr-3 shadow-theme-xs transition focus:border-brand-300 dark:border-gray-700 dark:bg-gray-900">
              <div className="flex flex-auto flex-wrap gap-2">
                {selectedValuesText.length > 0 ? (
                  selectedValuesText.map((text, index) => (
                    <div
                      key={index}
                      className="group flex items-center justify-center rounded-full border border-transparent bg-gray-100 py-1 pl-2.5 pr-2 text-sm text-gray-800 hover:border-gray-200 dark:bg-gray-800 dark:text-white/90"
                    >
                      <span>{text}</span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeOption(selectedOptions[index]);
                        }}
                        className="pl-2 text-gray-500 group-hover:text-gray-400 dark:text-gray-400"
                      >
                        ×
                      </button>
                    </div>
                  ))
                ) : (
                  <input
                    placeholder="Select option"
                    className="h-full w-full border-0 bg-transparent p-1 pr-2 text-sm outline-none placeholder:text-gray-800 dark:placeholder:text-white/90"
                    readOnly
                  />
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleDropdown();
                }}
                className="flex h-5 w-5 items-center justify-center text-gray-700 dark:text-gray-400"
              >
                <svg
                  className={`stroke-current transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path
                    d="M4.79175 7.39551L10.0001 12.6038L15.2084 7.39551"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          {isOpen && (
            <div className="absolute left-0 top-full z-40 max-h-60 w-full overflow-y-auto rounded-lg bg-white shadow-sm dark:bg-gray-900">
              <div className="flex flex-col">
                {options.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    className={`w-full cursor-pointer border-b border-gray-200 p-2 text-left hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/5 ${
                      selectedOptions.includes(option.value)
                        ? "bg-gray-100 dark:bg-gray-800"
                        : ""
                    }`}
                  >
                    <span className="mx-2 leading-6 text-gray-800 dark:text-white/90">
                      {option.text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MultiSelect;