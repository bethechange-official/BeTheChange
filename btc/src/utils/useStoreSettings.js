import { useEffect, useState } from 'react';
import { settingsService } from '../services/settingsService';

// One request per page load, shared by every component that needs the public store settings.
let cached = null;
const load = () => {
  cached ??= settingsService.getPublicSettings()
    .then((r) => r?.data || {})
    .catch(() => {
      cached = null;
      return {};
    });
  return cached;
};

export const STORE_FALLBACK = {
  name: 'Be The Change',
  email: 'contact@bethechange.com',
  phone: '+91 63008 36017',
  address: '12 Botanical Avenue, Jubilee Hills, Hyderabad, Telangana 500033',
};

/** Public store settings: shipping rules, announcement, social links and business contact details. */
export function useStoreSettings() {
  const [settings, setSettings] = useState({});
  useEffect(() => {
    let active = true;
    load().then((data) => { if (active) setSettings(data); });
    return () => { active = false; };
  }, []);
  return {
    ...settings,
    store: { ...STORE_FALLBACK, ...(settings.store || {}) },
    social: settings.social || {},
  };
}
