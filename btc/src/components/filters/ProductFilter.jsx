import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import { sortCategories } from '../../utils/categories';

// Loaded from the API so the filter always matches the categories managed in admin.
function useCategoryOptions() {
  const [names, setNames] = useState([]);
  useEffect(() => {
    let active = true;
    categoryService.getCategories()
      .then((res) => active && setNames(sortCategories(res.data || []).map((c) => c.name)))
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return ['All', ...names];
}

// Loaded from active products so shoppers only see concerns that actually have products.
function useConcernOptions() {
  const [concerns, setConcerns] = useState([]);
  useEffect(() => {
    let active = true;
    productService.getConcerns()
      .then((res) => active && setConcerns(res.data?.concerns || []))
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return concerns;
}

// "min-max" in rupees; an empty side means no limit.
const PRICE_OPTIONS = [
  { value: '', label: 'Any price' },
  { value: '-499', label: 'Under ₹500' },
  { value: '500-999', label: '₹500 – ₹999' },
  { value: '1000-1999', label: '₹1,000 – ₹1,999' },
  { value: '2000-', label: '₹2,000 & above' },
];
const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
];

export function ProductFilter({ filters, onChange }) {
  const categories = useCategoryOptions();
  const concerns = useConcernOptions();
  const concernOptions = ['All', ...concerns, ...(filters.concern !== 'All' && !concerns.includes(filters.concern) ? [filters.concern] : [])];
  return (
    <div className="flex flex-wrap items-center gap-4">
      <FilterSelect
        label="Category"
        value={filters.category}
        options={categories.includes(filters.category) ? categories : [...categories, filters.category]}
        onChange={v => onChange({ ...filters, category: v })}
      />
      {(concerns.length > 0 || filters.concern !== 'All') && (
        <FilterSelect
          label="Skin Concern"
          value={filters.concern}
          options={concernOptions}
          onChange={v => onChange({ ...filters, concern: v })}
        />
      )}
      <FilterSelect
        label="Price"
        value={`${filters.minPrice || ''}${filters.minPrice || filters.maxPrice ? '-' : ''}${filters.maxPrice || ''}`}
        options={PRICE_OPTIONS.map(o => o.label)}
        values={PRICE_OPTIONS.map(o => o.value)}
        onChange={v => {
          const [minPrice = '', maxPrice = ''] = v ? v.split('-') : [];
          onChange({ ...filters, minPrice, maxPrice });
        }}
      />
      <div className="ml-auto">
        <FilterSelect
          label="Sort"
          value={filters.sort}
          options={SORT_OPTIONS.map(o => o.label)}
          values={SORT_OPTIONS.map(o => o.value)}
          onChange={v => onChange({ ...filters, sort: v })}
        />
      </div>
    </div>
  );
}

function FilterSelect({ label, value, options, values, onChange }) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="appearance-none bg-transparent border border-[#E4DDD2] text-[11px] tracking-widest uppercase text-[#1F1A16] pl-4 pr-8 py-2.5 focus:outline-none focus:border-[#1F1A16] cursor-pointer hover:border-[#1F1A16] transition-colors"
      >
        {options.map((opt, i) => (
          <option key={opt} value={values ? values[i] : opt}>{opt}</option>
        ))}
      </select>
      <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C8178] pointer-events-none" />
    </div>
  );
}
