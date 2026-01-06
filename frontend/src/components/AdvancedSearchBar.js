import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CAR_DATABASE } from "@/data/CarDatabase";

const QUALITIES = [
  { value: "Genuína", label: "OEM (Genuína)" },
  { value: "Primeira Linha", label: "Premium (1ª Linha)" },
  { value: "Segunda Linha", label: "Standard (2ª Linha)" },
  { value: "Ocasião", label: "Used (Ocasião)" }
];

const AdvancedSearchBar = ({ onSearch }) => {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [quality, setQuality] = useState("");
  
  // Get models based on brand
  const models = brand ? (CAR_DATABASE.brands[brand]?.models || []) : [];
  
  // Trigger search on any change (instant refresh)
  useEffect(() => {
    // Debounce slightly for text input
    const timer = setTimeout(() => {
      handleSearch();
    }, 300);
    return () => clearTimeout(timer);
  }, [query, brand, model, year, quality]);

  const handleSearch = () => {
    onSearch({
      q: query,
      car_brand: brand,
      car_model: model,
      car_year: year,
      quality: quality
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4">
      {/* Broad Keyword Search */}
      <div className="relative">
        <Input
          type="text"
          placeholder="What are you looking for? (e.g., 'Air Filter', 'Brake Pads')"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full h-14 pl-6 pr-12 rounded-2xl bg-white/10 border-white/20 text-white placeholder:text-white/50 text-lg backdrop-blur-xl focus:ring-2 focus:ring-blue-500"
        />
        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50">
          🔍
        </div>
      </div>

      {/* Vehicle Fitment Bar & Quality Filter - Conditional Display */}
      {query.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
          {/* Brand */}
          <select
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setModel(""); // Reset model when brand changes
            }}
            className="h-12 px-4 rounded-xl bg-slate-800/80 border border-white/10 text-white focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">Marca (Todos)</option>
            {Object.keys(CAR_DATABASE.brands).map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          {/* Model */}
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={!brand}
            className={`h-12 px-4 rounded-xl border border-white/10 text-white focus:ring-2 focus:ring-blue-500 cursor-pointer ${
              !brand ? 'bg-slate-800/40 text-white/30 cursor-not-allowed' : 'bg-slate-800/80'
            }`}
          >
            <option value="">Modelo (Todos)</option>
            {models.map((m) => (
              <option key={m.name} value={m.name}>{m.name}</option>
            ))}
          </select>

          {/* Year (Simple text or dropdown range) */}
          <Input
            type="text"
            placeholder="Ano (ex: 2020)"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="h-12 bg-slate-800/80 border-white/10 text-white"
          />

          {/* Quality */}
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            className="h-12 px-4 rounded-xl bg-slate-800/80 border border-white/10 text-white focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">Qualidade (Todas)</option>
            {QUALITIES.map((q) => (
              <option key={q.value} value={q.value}>{q.label}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};

export default AdvancedSearchBar;
