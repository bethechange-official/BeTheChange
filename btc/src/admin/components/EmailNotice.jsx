import { useState } from 'react';
import { Mail, RefreshCw } from 'lucide-react';
import { adminOrderService } from '../../services/admin/orderService';

const STYLES = {
  SENT: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  FAILED: 'bg-rose-50 border-rose-200 text-rose-800',
  NOT_CONFIGURED: 'bg-amber-50 border-amber-200 text-amber-800',
  NOT_SENT: 'bg-gray-50 border-gray-200 text-gray-700',
};

/** Shows whether the admin email alert for this order went out, with a Resend button. */
export function EmailNotice({ order, onChange }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  // No status = never attempted (e.g. orders placed before email alerts existed).
  const status = order.emailStatus || 'NOT_SENT';

  const resend = async () => {
    setSending(true);
    setError('');
    try {
      const response = await adminOrderService.resendEmail(order.id);
      onChange(response.data);
    } catch (err) {
      setError(err.message || 'Could not send the order email');
      onChange({ emailStatus: /not set up|GMAIL_|ADMIN_NOTIFY_EMAIL/i.test(err.message || '') ? 'NOT_CONFIGURED' : 'FAILED', emailError: err.message });
    } finally {
      setSending(false);
    }
  };

  const label = {
    SENT: `Emailed to admin${order.emailSentAt ? ` · ${new Date(order.emailSentAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}`,
    FAILED: 'Order email failed',
    NOT_CONFIGURED: 'Not emailed: email not set up',
    NOT_SENT: 'Order email not sent',
  }[status] || status;
  const action = { SENT: 'Resend', NOT_SENT: 'Send now' }[status] || 'Retry';

  return (
    <div className={`text-xs border rounded-lg px-3 py-2 max-w-xs ${STYLES[status] || STYLES.NOT_SENT}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 font-semibold">
          <Mail size={13} /> {label}
        </span>
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          className="flex items-center gap-1 underline disabled:opacity-50 flex-shrink-0"
        >
          <RefreshCw size={11} className={sending ? 'animate-spin' : ''} /> {sending ? 'Sending…' : action}
        </button>
      </div>
      {(error || (status !== 'SENT' && order.emailError)) && (
        <p className="mt-1 font-normal break-words">{error || order.emailError}</p>
      )}
    </div>
  );
}
