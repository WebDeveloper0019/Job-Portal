"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const DEFAULT_COUNTRY = "India";
const DEFAULT_COUNTRY_CODE = "IN";
const fallbackStates = [
  "Andhra Pradesh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
];
const fallbackCitiesByState = {
  Delhi: ["Delhi", "New Delhi"],
  Maharashtra: ["Mumbai", "Pune", "Nagpur", "Nashik"],
  Karnataka: ["Bengaluru", "Mysuru", "Mangaluru"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai"],
  Telangana: ["Hyderabad", "Warangal"],
  Gujarat: ["Ahmedabad", "Surat", "Vadodara", "Rajkot"],
  Rajasthan: ["Jaipur", "Udaipur", "Jodhpur"],
  Haryana: ["Gurugram", "Faridabad", "Panipat"],
  Punjab: ["Ludhiana", "Amritsar", "Chandigarh"],
  "Uttar Pradesh": ["Noida", "Lucknow", "Kanpur", "Agra"],
  "West Bengal": ["Kolkata", "Siliguri"],
  Goa: ["Panaji", "Margao"],
  Kerala: ["Kochi", "Thiruvananthapuram", "Kozhikode"],
  "Madhya Pradesh": ["Indore", "Bhopal"],
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada"],
};

const inputClass =
  "w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:bg-slate-50";

function SuggestionBox({ items, typedValue, onPick, getLabel, getMeta, emptyText }) {
  const normalizedTyped = typedValue.trim().toLowerCase();
  const hasExact = items.some(
    (item) => getLabel(item).trim().toLowerCase() === normalizedTyped
  );

  return (
    <div className="absolute z-30 mt-2 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
      {items.map((item) => (
        <button
          key={`${getLabel(item)}-${getMeta(item)}`}
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(item)}
          className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-orange-50"
        >
          <span className="font-bold text-slate-900">{getLabel(item)}</span>
          {getMeta(item) ? (
            <span className="block text-xs text-slate-500">{getMeta(item)}</span>
          ) : null}
        </button>
      ))}
      {!items.length ? (
        <div className="px-3 py-2 text-sm text-slate-500">
          {emptyText || "No suggestions found."}
        </div>
      ) : null}
      {typedValue.trim() && !hasExact ? (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick({ name: typedValue.trim(), custom: true })}
          className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-orange-600 hover:bg-orange-50"
        >
          Use &quot;{typedValue.trim()}&quot;
        </button>
      ) : null}
    </div>
  );
}

export default function ConnectedLocationFields({
  value = {},
  onChange,
  errors = {},
  disabled = false,
}) {
  const [countryQuery, setCountryQuery] = useState(value.country || DEFAULT_COUNTRY);
  const [stateQuery, setStateQuery] = useState(value.state || "");
  const [cityQuery, setCityQuery] = useState(value.city || "");
  const [countries, setCountries] = useState([]);
  const [stateSuggestions, setStateSuggestions] = useState([]);
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [open, setOpen] = useState("");
  const timersRef = useRef({});

  const location = useMemo(
    () => ({
      country: value.country || DEFAULT_COUNTRY,
      countryCode: value.countryCode || DEFAULT_COUNTRY_CODE,
      state: value.state || "",
      city: value.city || "",
    }),
    [value]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setCountryQuery(value.country || DEFAULT_COUNTRY), 0);
    return () => window.clearTimeout(timer);
  }, [value.country]);

  useEffect(() => {
    const timer = window.setTimeout(() => setStateQuery(value.state || ""), 0);
    return () => window.clearTimeout(timer);
  }, [value.state]);

  useEffect(() => {
    const timer = window.setTimeout(() => setCityQuery(value.city || ""), 0);
    return () => window.clearTimeout(timer);
  }, [value.city]);

  useEffect(() => {
    let active = true;
    const timers = timersRef.current;
    const loadCountries = async () => {
      try {
        const response = await apiFetch("/master-data/countries", { cache: "default" });
        const result = await readApiJson(response, "Unable to load countries.");
        if (active) setCountries(result.data?.countries || []);
      } catch {
        if (active) {
          setCountries([
            { name: "India", countryCode: "IN" },
            { name: "United Arab Emirates", countryCode: "AE" },
          ]);
        }
      }
    };
    loadCountries();
    return () => {
      active = false;
      Object.values(timers).forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const update = (patch) => onChange?.({ ...location, ...patch });

  const searchMaster = (key, params, setter) => {
    window.clearTimeout(timersRef.current[key]);
    timersRef.current[key] = window.setTimeout(async () => {
      try {
        const response = await apiFetch(`/master-data/search?${params.toString()}`, {
          cache: "default",
        });
        const result = await readApiJson(response, "Unable to load location suggestions.");
        setter(result.data?.suggestions || []);
      } catch {
        setter([]);
      }
    }, 180);
  };

  const searchCountries = (query) => {
    setCountryQuery(query);
    setOpen("country");
    update({
      country: query,
      countryCode: "",
      state: "",
      city: "",
    });
  };

  const searchStates = (query) => {
    setStateQuery(query);
    setOpen("state");
    update({ state: query, city: "" });
    setStateSuggestions(
      fallbackStates
        .filter((state) => state.toLowerCase().includes(query.trim().toLowerCase()))
        .map((state) => ({
          name: state,
          state,
          country: location.country || DEFAULT_COUNTRY,
          countryCode: location.countryCode || DEFAULT_COUNTRY_CODE,
        }))
        .slice(0, 12)
    );
    const params = new URLSearchParams({
      type: "state",
      q: query.trim(),
      country: location.country || DEFAULT_COUNTRY,
      limit: "25",
    });
    searchMaster("state", params, setStateSuggestions);
  };

  const searchCities = (query) => {
    setCityQuery(query);
    setOpen("city");
    update({ city: query });
    const fallbackCities = (
      fallbackCitiesByState[location.state] ||
      Object.values(fallbackCitiesByState).flat()
    )
      .filter((city) => city.toLowerCase().includes(query.trim().toLowerCase()))
      .map((city) => ({
        name: city,
        city,
        state: location.state || "",
        country: location.country || DEFAULT_COUNTRY,
        countryCode: location.countryCode || DEFAULT_COUNTRY_CODE,
      }))
      .slice(0, 12);
    setCitySuggestions(fallbackCities);
    const params = new URLSearchParams({
      type: "city",
      q: query.trim(),
      country: location.country || DEFAULT_COUNTRY,
      state: location.state || "",
      limit: "25",
    });
    searchMaster("city", params, setCitySuggestions);
  };

  const countrySuggestions = countries.filter((country) =>
    country.name.toLowerCase().includes(countryQuery.trim().toLowerCase())
  );

  const selectCountry = (country) => {
    const name = country.name || "";
    setCountryQuery(name);
    setStateQuery("");
    setCityQuery("");
    setOpen("");
    setStateSuggestions([]);
    setCitySuggestions([]);
    update({
      country: name,
      countryCode: country.countryCode || country.code || "",
      state: "",
      city: "",
    });
  };

  const selectState = (state) => {
    const name = state.name || state.state || "";
    const country = state.country || location.country || DEFAULT_COUNTRY;
    const countryCode = state.countryCode || location.countryCode || DEFAULT_COUNTRY_CODE;
    setStateQuery(name);
    setCityQuery("");
    setOpen("");
    setCitySuggestions([]);
    update({ state: name, country, countryCode, city: "" });
  };

  const selectCity = (city) => {
    const name = city.name || city.city || "";
    const state = city.state || location.state || "";
    const country = city.country || location.country || DEFAULT_COUNTRY;
    const countryCode = city.countryCode || location.countryCode || DEFAULT_COUNTRY_CODE;
    setCityQuery(name);
    setStateQuery(state);
    setCountryQuery(country);
    setOpen("");
    update({ city: name, state, country, countryCode });
  };

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <label className="relative block">
        <span className="mb-2 block text-sm font-semibold text-slate-800">Country</span>
        <input
          value={countryQuery}
          onFocus={() => setOpen("country")}
          onBlur={() => window.setTimeout(() => setOpen(""), 120)}
          onChange={(event) => searchCountries(event.target.value)}
          disabled={disabled}
          placeholder="Search country"
          className={inputClass}
        />
        {open === "country" ? (
          <SuggestionBox
            items={countrySuggestions}
            typedValue={countryQuery}
            onPick={selectCountry}
            getLabel={(country) => country.name || ""}
            getMeta={(country) => country.countryCode || country.phoneCode || ""}
          />
        ) : null}
      </label>

      <label className="relative block">
        <span className="mb-2 block text-sm font-semibold text-slate-800">State</span>
        <input
          value={stateQuery}
          onFocus={() => {
            setOpen("state");
            searchStates(stateQuery);
          }}
          onBlur={() => window.setTimeout(() => setOpen(""), 120)}
          onChange={(event) => searchStates(event.target.value)}
          disabled={disabled || !location.country}
          placeholder="Search state"
          className={inputClass}
        />
        {errors.state ? <span className="mt-1 block text-xs font-semibold text-red-600">{errors.state}</span> : null}
        {open === "state" ? (
          <SuggestionBox
            items={stateSuggestions}
            typedValue={stateQuery}
            onPick={selectState}
            getLabel={(state) => state.name || state.state || ""}
            getMeta={(state) => state.country || ""}
            emptyText="Type a state name, or use your typed value."
          />
        ) : null}
      </label>

      <label className="relative block">
        <span className="mb-2 block text-sm font-semibold text-slate-800">City</span>
        <input
          value={cityQuery}
          onFocus={() => {
            setOpen("city");
            searchCities(cityQuery);
          }}
          onBlur={() => window.setTimeout(() => setOpen(""), 120)}
          onChange={(event) => searchCities(event.target.value)}
          disabled={disabled || !location.country}
          placeholder={location.state ? "Search city" : "Select state or search city"}
          className={inputClass}
        />
        {errors.city ? <span className="mt-1 block text-xs font-semibold text-red-600">{errors.city}</span> : null}
        {open === "city" ? (
          <SuggestionBox
            items={citySuggestions}
            typedValue={cityQuery}
            onPick={selectCity}
            getLabel={(city) => city.name || city.city || ""}
            getMeta={(city) => [city.state, city.country].filter(Boolean).join(", ")}
            emptyText="Type a city name, or use your typed value."
          />
        ) : null}
      </label>
    </div>
  );
}
