import { useState, useEffect } from 'react';
import { Save, CheckCircle2, Store, Truck, ShieldAlert, Loader2, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { adminSettingsService } from '../../services/admin/settingsService';
import { invalidateStoreSettingsCache } from '../../utils/useStoreSettings';
import { whatsappDigits } from '../../utils/whatsapp';

const defaultSettings = {
  storeName: 'Be The Change (BTC)',
  storeEmail: 'contact@bethechange.com',
  storePhone: '+91 63008 36017',
  whatsappNumber: '',
  storeAddress: '12 Botanical Avenue, Jubilee Hills, Hyderabad, Telangana 500033',
  shippingFee: 50,
  freeShippingThreshold: 999,
  lowStockAlertThreshold: 5,
  currency: 'INR',
  announcementText: 'Free shipping on orders above {threshold}',
  instagramUrl: '',
  facebookUrl: '',
  pinterestUrl: '',
};

const socialFields = [
  { key: 'instagramUrl', label: 'Instagram', placeholder: 'https://instagram.com/yourbrand' },
  { key: 'facebookUrl', label: 'Facebook', placeholder: 'https://facebook.com/yourbrand' },
  { key: 'pinterestUrl', label: 'Pinterest', placeholder: 'https://pinterest.com/yourbrand' },
];

export default function AdminSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [toastMsg, setToastMsg] = useState('');
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await adminSettingsService.getAll();
        if (response.success) {
          setSettings({ ...defaultSettings, ...response.data });
        }
      } catch (err) {
        setError(err.message || 'Failed to load settings');
      } finally {
        setFetching(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (fetching) return;
    setLoading(true);
    setError('');
    setToastMsg('');

    try {
      const response = await adminSettingsService.update(settings);
      if (response.success) {
        if (response.data) setSettings({ ...defaultSettings, ...response.data });
        invalidateStoreSettingsCache();
        setToastMsg('Store settings saved successfully!');
        setTimeout(() => setToastMsg(''), 3000);
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const activeWhatsapp = whatsappDigits(settings.whatsappNumber) || whatsappDigits(settings.storePhone);
  const busy = fetching || loading;

  return (
    <AdminLayout title="Store Settings">
      <div className="max-w-4xl mx-auto">
        {error && (
          <div className="mb-6 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2">
            <X size={16} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {toastMsg && (
          <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{toastMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* General Store Information */}
          <div className="bg-white border border-gray-200/80 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Store size={18} className="text-gray-700" />
              <h3 className="text-base font-bold text-gray-900 font-serif">General Store Information</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Store Name *</label>
                <input
                  type="text"
                  required
                  value={settings.storeName}
                  onChange={(e) => setSettings(prev => ({ ...prev, storeName: e.target.value }))}
                  disabled={busy}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Store Email *</label>
                <input
                  type="email"
                  required
                  value={settings.storeEmail}
                  onChange={(e) => setSettings(prev => ({ ...prev, storeEmail: e.target.value }))}
                  disabled={busy}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Store Phone *</label>
                <input
                  type="text"
                  required
                  value={settings.storePhone}
                  onChange={(e) => setSettings(prev => ({ ...prev, storePhone: e.target.value }))}
                  disabled={busy}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">WhatsApp Number for Orders</label>
                <input
                  type="tel"
                  value={settings.whatsappNumber || ''}
                  onChange={(e) => setSettings(prev => ({ ...prev, whatsappNumber: e.target.value }))}
                  placeholder="Same as store phone"
                  disabled={busy}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  Customers are sent here to confirm their orders. Leave empty to use Store Phone.
                  {activeWhatsapp && (
                    <> Active WhatsApp link: <span className="font-mono text-gray-800">wa.me/{activeWhatsapp}</span></>
                  )}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Currency Code</label>
                <input
                  type="text"
                  required
                  value={settings.currency}
                  onChange={(e) => setSettings(prev => ({ ...prev, currency: e.target.value }))}
                  disabled={busy}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none font-mono text-xs disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Store Address</label>
              <textarea
                rows={2}
                value={settings.storeAddress}
                onChange={(e) => setSettings(prev => ({ ...prev, storeAddress: e.target.value }))}
                disabled={busy}
                className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg p-3 text-xs text-gray-900 focus:outline-none disabled:opacity-50"
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Announcement Text</label>
              <input
                type="text"
                value={settings.announcementText}
                onChange={(e) => setSettings(prev => ({ ...prev, announcementText: e.target.value }))}
                disabled={busy}
                placeholder="E.g., Free shipping on orders above {threshold}"
                className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
              />
              <p className="text-[11px] text-gray-500 mt-1">Write {'{threshold}'} to show the free-shipping amount above. In a free-shipping message, any ₹ amount is updated to it automatically.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Social links (footer)</label>
              <p className="text-[11px] text-gray-500 mb-2">Leave empty to hide an icon.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {socialFields.map(({ key, label, placeholder }) => (
                  <input
                    key={key}
                    type="url"
                    aria-label={label}
                    value={settings[key] || ''}
                    onChange={(e) => setSettings(prev => ({ ...prev, [key]: e.target.value }))}
                    disabled={busy}
                    placeholder={placeholder}
                    className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Shipping & Fulfillment */}
          <div className="bg-white border border-gray-200/80 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Truck size={18} className="text-gray-700" />
              <h3 className="text-base font-bold text-gray-900 font-serif">Shipping & Logistics Config</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Flat Shipping Fee (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={settings.shippingFee}
                  onChange={(e) => setSettings(prev => ({ ...prev, shippingFee: Number(e.target.value) }))}
                  disabled={busy}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Free Shipping Minimum Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={settings.freeShippingThreshold}
                  onChange={(e) => setSettings(prev => ({ ...prev, freeShippingThreshold: Number(e.target.value) }))}
                  disabled={busy}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Inventory Alerts Config */}
          <div className="bg-white border border-gray-200/80 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <ShieldAlert size={18} className="text-gray-700" />
              <h3 className="text-base font-bold text-gray-900 font-serif">Inventory & System Alerts</h3>
            </div>

            <div className="max-w-xs">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">Low Stock Alert Quantity</label>
              <input
                type="number"
                required
                min="1"
                value={settings.lowStockAlertThreshold}
                onChange={(e) => setSettings(prev => ({ ...prev, lowStockAlertThreshold: Number(e.target.value) }))}
                disabled={busy}
                className="w-full bg-gray-50 border border-gray-200 focus:border-gray-900 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none disabled:opacity-50"
              />
              <p className="text-[10px] text-gray-400 mt-1">Products with stock at or below this count will trigger dashboard warnings.</p>
            </div>
          </div>

          {/* Save Action */}
          <div className="flex flex-wrap items-center justify-end gap-4">
            {error && (
              <p className="text-xs font-semibold text-rose-700 mr-auto">{error}</p>
            )}
            {toastMsg && (
              <p className="text-xs font-semibold text-emerald-700 mr-auto">{toastMsg}</p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 bg-gray-900 hover:bg-black text-white px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all shadow-md active:scale-[0.99] disabled:opacity-50"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              <span>{fetching ? 'Loading...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}