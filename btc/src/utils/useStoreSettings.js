import { useEffect, useState } from 'react';
import { settingsService } from '../services/settingsService';
import { whatsappDigits } from './whatsapp';

// One request per page load, shared across Header, CartContext, Contact, Policy, Footer and OrderSuccess.
let cached = null;
let currentData = null;
const listeners = new Set();

const notify = (data) => {
  currentData = data;
  listeners.forEach((fn) => fn(data));
};

const load = () => {
  cached ??= settingsService.getPublicSettings()
    .then((r) => {
      const data = r?.data || {};
      notify(data);
      return data;
    })
    .catch(() => {
      cached = null;
      return {};
    });
  return cached;
};

export const invalidateStoreSettingsCache = () => {
  cached = null;
  if (listeners.size > 0) load();
};

export const STORE_FALLBACK = {
  name: 'Be The Change',
  email: 'contact@bethechange.com',
  phone: '+91 63008 36017',
  address: '12 Botanical Avenue, Jubilee Hills, Hyderabad, Telangana 500033',
};

/** Public store settings: shipping rules, announcement, social links and business contact details. */
export function useStoreSettings() {
  const [settings, setSettings] = useState(currentData);
  useEffect(() => {
    let active = true;
    const onUpdate = (data) => { if (active) setSettings(data); };
    listeners.add(onUpdate);
    load().then((data) => { if (active) setSettings(data); });
    return () => {
      active = false;
      listeners.delete(onUpdate);
    };
  }, []);
  const data = settings || {};
  const store = { ...STORE_FALLBACK, ...(data.store || {}) };
  return {
    ...data,
    loaded: settings !== null,
    store,
    social: data.social || {},
    // WhatsApp number orders are sent to (digits with country code); falls back to the store phone.
    whatsapp: data.whatsapp || whatsappDigits(store.phone) || null,
  };
}
