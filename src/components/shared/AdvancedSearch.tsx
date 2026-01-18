import React, { useState } from "react";
import { Input, Select, Button } from "../ui";
import { Tooltip } from "../ui/Tooltip";

export interface FilterOption {
  field: string;
  label: string;
  type: "text" | "select" | "date" | "number";
  options?: Array<{ value: string; label: string }>;
}

export interface AdvancedSearchProps {
  filters: FilterOption[];
  onSearch: (filters: Record<string, any>) => void;
  onReset?: () => void;
  className?: string;
}

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({
  filters,
  onSearch,
  onReset,
  className = "",
}) => {
  const [filterValues, setFilterValues] = useState<Record<string, any>>({});
  const [isExpanded, setIsExpanded] = useState(false);

  const handleFilterChange = (field: string, value: any) => {
    setFilterValues((prev) => ({
      ...prev,
      [field]: value || undefined,
    }));
  };

  const handleSearch = () => {
    const activeFilters = Object.fromEntries(
      Object.entries(filterValues).filter(([_, value]) => value !== undefined && value !== "")
    );
    onSearch(activeFilters);
  };

  const handleReset = () => {
    setFilterValues({});
    onReset?.();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-2">
        <Button
          onClick={() => setIsExpanded(!isExpanded)}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          Filtres avancés
        </Button>
        {isExpanded && (
          <>
            <Button onClick={handleSearch} size="sm">
              Rechercher
            </Button>
            <Button onClick={handleReset} variant="outline" size="sm">
              Réinitialiser
            </Button>
          </>
        )}
      </div>

      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-neutral-800/50 border border-neutral-700 rounded-lg animate-fade-in">
          {filters.map((filter) => (
            <div key={filter.field}>
              {filter.type === "text" && (
                <Input
                  label={filter.label}
                  value={filterValues[filter.field] || ""}
                  onChange={(e) => handleFilterChange(filter.field, e.target.value)}
                  placeholder={`Rechercher ${filter.label.toLowerCase()}...`}
                />
              )}
              {filter.type === "select" && filter.options && (
                <Select
                  label={filter.label}
                  value={filterValues[filter.field] || ""}
                  onChange={(e) => handleFilterChange(filter.field, e.target.value)}
                  options={[{ value: "", label: "Tous" }, ...filter.options]}
                />
              )}
              {filter.type === "date" && (
                <Input
                  type="date"
                  label={filter.label}
                  value={filterValues[filter.field] || ""}
                  onChange={(e) => handleFilterChange(filter.field, e.target.value)}
                />
              )}
              {filter.type === "number" && (
                <Input
                  type="number"
                  label={filter.label}
                  value={filterValues[filter.field] || ""}
                  onChange={(e) => handleFilterChange(filter.field, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
