import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

const inputClass = 'w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-2.5 py-1.5 text-sm text-gray-900 focus:outline-none';

const blankVariant = () => ({ key: crypto.randomUUID(), name: '', sku: '', price: '', originalPrice: '', stock: '', isActive: true });

/** Editable rows from the API's variants (each row gets a stable key for React). */
export const variantsToRows = (variants = []) => variants.map((v) => ({
  key: v.id,
  id: v.id,
  name: v.name,
  sku: v.sku || '',
  price: String(v.price),
  originalPrice: v.originalPrice ? String(v.originalPrice) : '',
  stock: String(v.stock),
  isActive: v.isActive,
}));

/** Checks the rows and turns them into the API payload. Returns { error } or { variants }. */
export function rowsToVariants(rows) {
  const names = new Set();
  const variants = [];
  for (const [index, row] of rows.entries()) {
    const name = row.name.trim();
    const label = name || `Option ${index + 1}`;
    if (!name) return { error: `${label}: enter a name (e.g. 50 ml, Large, Rose)` };
    if (names.has(name.toLowerCase())) return { error: `"${name}" is listed twice` };
    names.add(name.toLowerCase());
    const price = Number(row.price);
    const stock = Number(row.stock);
    const originalPrice = row.originalPrice === '' ? null : Number(row.originalPrice);
    if (!(price > 0)) return { error: `${label}: enter a price above 0` };
    if (!Number.isInteger(stock) || stock < 0 || row.stock === '') return { error: `${label}: enter a stock of 0 or more` };
    if (originalPrice !== null && !(originalPrice > 0)) return { error: `${label}: the original price must be above 0` };
    variants.push({ ...(row.id ? { id: row.id } : {}), name, sku: row.sku.trim() || null, price, originalPrice, stock, isActive: row.isActive });
  }
  return { variants };
}

/**
 * Product options (Shopify-style variants with a single option, e.g. Size). Each option has its own price,
 * compare-at price, stock and SKU; the product's own price and stock then follow its options.
 */
export function VariantEditor({ optionName, rows, onOptionNameChange, onRowsChange }) {
  const update = (key, patch) => onRowsChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (index, delta) => {
    const next = [...rows];
    const [row] = next.splice(index, 1);
    next.splice(index + delta, 0, row);
    onRowsChange(next);
  };

  return (
    <div className="bg-white border border-gray-200/80 rounded-xl p-6 shadow-2xs space-y-4">
      <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-gray-900 font-serif">Options</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Sell this product in several sizes, shades or scents, each with its own price and stock. Leave empty for a single version.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRowsChange([...rows, blankVariant()])}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800"
        >
          <Plus size={14} /> Add option
        </button>
      </div>

      {rows.length > 0 && (
        <>
          <div className="max-w-xs">
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">Option name</label>
            <input
              type="text"
              maxLength={40}
              value={optionName}
              onChange={(e) => onOptionNameChange(e.target.value)}
              placeholder="Size"
              className={inputClass}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-gray-500 uppercase tracking-wider">
                  <th className="py-2 pr-2 font-semibold">Name *</th>
                  <th className="py-2 px-2 font-semibold w-28">Price (₹) *</th>
                  <th className="py-2 px-2 font-semibold w-28">Original (₹)</th>
                  <th className="py-2 px-2 font-semibold w-24">Stock *</th>
                  <th className="py-2 px-2 font-semibold w-32">SKU</th>
                  <th className="py-2 px-2 font-semibold w-16 text-center">On sale</th>
                  <th className="py-2 pl-2 w-24" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.key} className={`border-t border-gray-100 ${row.isActive ? '' : 'opacity-60'}`}>
                    <td className="py-2 pr-2">
                      <input aria-label="Option name" className={inputClass} maxLength={80} value={row.name} placeholder="50 ml" onChange={(e) => update(row.key, { name: e.target.value })} />
                    </td>
                    <td className="py-2 px-2">
                      <input aria-label="Price" type="number" min="0" step="0.01" className={inputClass} value={row.price} onChange={(e) => update(row.key, { price: e.target.value })} />
                    </td>
                    <td className="py-2 px-2">
                      <input aria-label="Original price" type="number" min="0" step="0.01" className={inputClass} value={row.originalPrice} onChange={(e) => update(row.key, { originalPrice: e.target.value })} />
                    </td>
                    <td className="py-2 px-2">
                      <input aria-label="Stock" type="number" min="0" step="1" className={inputClass} value={row.stock} onChange={(e) => update(row.key, { stock: e.target.value })} />
                    </td>
                    <td className="py-2 px-2">
                      <input aria-label="SKU" className={inputClass} maxLength={60} value={row.sku} onChange={(e) => update(row.key, { sku: e.target.value })} />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <input aria-label="On sale" type="checkbox" checked={row.isActive} onChange={(e) => update(row.key, { isActive: e.target.checked })} className="w-4 h-4" />
                    </td>
                    <td className="py-2 pl-2">
                      <div className="flex items-center justify-end gap-1 text-gray-500">
                        <button type="button" disabled={index === 0} onClick={() => move(index, -1)} className="p-1 hover:text-gray-900 disabled:opacity-30" aria-label="Move up"><ArrowUp size={14} /></button>
                        <button type="button" disabled={index === rows.length - 1} onClick={() => move(index, 1)} className="p-1 hover:text-gray-900 disabled:opacity-30" aria-label="Move down"><ArrowDown size={14} /></button>
                        <button type="button" onClick={() => onRowsChange(rows.filter((r) => r.key !== row.key))} className="p-1 hover:text-rose-600" aria-label="Remove option"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-gray-500">
            The product's price becomes the lowest option price and its stock the total of all options on sale. Removing an option takes it out of customers' bags; past orders keep its name.
          </p>
        </>
      )}
    </div>
  );
}
