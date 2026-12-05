import { useState } from 'react';
import { Truck, Loader2 } from 'lucide-react';
import { adminOrderService } from '../../services/admin/orderService';

/** Courier + tracking number for an order. Shown to the customer on order tracking and in the "shipped" email. */
export function ShipmentForm({ order, onSaved }) {
  const [form, setForm] = useState({
    courierName: order.courierName || '',
    trackingNumber: order.trackingNumber || '',
    trackingUrl: order.trackingUrl || '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const response = await adminOrderService.updateShipment(order.id, form);
      onSaved?.(response.data);
      setMessage({ ok: true, text: 'Shipment details saved' });
    } catch (err) {
      setMessage({ ok: false, text: err.message || 'Could not save shipment details' });
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-gray-900';

  return (
    <form onSubmit={save} className="bg-gray-50/70 p-4 rounded-xl border border-gray-100 space-y-3 text-xs print:hidden">
      <div className="flex items-center gap-2 font-bold text-gray-900 uppercase tracking-wider text-[11px] border-b border-gray-200/60 pb-1.5">
        <Truck size={14} className="text-gray-500" />
        <span>Shipment</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input className={input} placeholder="Courier (e.g. Delhivery)" value={form.courierName} onChange={(e) => setForm((f) => ({ ...f, courierName: e.target.value }))} aria-label="Courier" />
        <input className={input} placeholder="Tracking / AWB number" value={form.trackingNumber} onChange={(e) => setForm((f) => ({ ...f, trackingNumber: e.target.value }))} aria-label="Tracking number" />
        <input className={input} placeholder="Tracking link (optional)" value={form.trackingUrl} onChange={(e) => setForm((f) => ({ ...f, trackingUrl: e.target.value }))} aria-label="Tracking link" />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 bg-gray-900 text-white rounded-lg px-3 py-1.5 font-semibold disabled:opacity-50">
          {saving && <Loader2 size={12} className="animate-spin" />} Save shipment
        </button>
        <span className="text-gray-500">Add these before marking the order Shipped, so the customer's email includes them.</span>
      </div>
      {message && <p className={message.ok ? 'text-emerald-700' : 'text-rose-700'}>{message.text}</p>}
    </form>
  );
}
