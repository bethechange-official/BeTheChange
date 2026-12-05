import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { DataTable } from '../components/DataTable';
import { StatusBadge } from '../components/StatusBadge';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { adminApi, handleApiError } from '../../services/admin/api';

export default function AdminSubscribers() {
  const [rows, setRows] = useState([]);
  const [subscribedCount, setSubscribedCount] = useState(0);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState('ALL');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const filters = { search: debouncedSearch || undefined, status: status !== 'ALL' ? status : undefined };

  const fetchRows = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await adminApi.getSubscribers({ page: pagination.page, limit: pagination.limit, search: debouncedSearch || undefined, status: status !== 'ALL' ? status : undefined });
      setRows(response.data?.subscribers || []);
      setSubscribedCount(response.data?.subscribedCount || 0);
      setPagination((prev) => ({ ...prev, total: response.pagination?.total || 0, totalPages: response.pagination?.totalPages || 1 }));
    } catch (err) {
      setError(handleApiError(err).message || 'Failed to load subscribers');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, status]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const goToPage = (page) => setPagination((prev) => ({ ...prev, page }));

  const exportCsv = async () => {
    try {
      await adminApi.downloadSubscribersCsv(filters);
    } catch (err) {
      setError(err.message || 'Could not export subscribers');
    }
  };

  const columns = [
    { header: 'Email', cell: (row) => <span className="text-xs text-gray-900">{row.email}</span> },
    { header: 'Status', cell: (row) => <StatusBadge status={row.isSubscribed ? 'Active' : 'Inactive'} /> },
    { header: 'Source', cell: (row) => <span className="text-xs text-gray-600 capitalize">{row.source || '—'}</span> },
    { header: 'Signed up', cell: (row) => <span className="text-xs text-gray-600">{new Date(row.createdAt).toLocaleDateString('en-IN')}</span> },
  ];

  return (
    <AdminLayout title="Newsletter Subscribers">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-xs text-gray-500">
          <strong className="text-gray-900">{subscribedCount}</strong> active subscribers from the storefront footer. Export the CSV to send campaigns
          from an email tool (Mailchimp, Brevo…); it includes each person's unsubscribe link.
        </p>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 bg-gray-900 text-white rounded-lg px-4 py-2 text-xs font-semibold">
          <Download size={14} /> Export CSV
        </button>
      </div>
      {error && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{error}</div>}
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search email..."
        searchValue={search}
        onSearchChange={setSearch}
        loading={loading}
        filterComponent={
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); goToPage(1); }}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-gray-900"
          >
            <option value="ALL">All</option>
            <option value="Subscribed">Subscribed</option>
            <option value="Unsubscribed">Unsubscribed</option>
          </select>
        }
        pagination={{ currentPage: pagination.page, total: pagination.total, limit: pagination.limit, totalPages: pagination.totalPages, onPageChange: goToPage }}
      />
    </AdminLayout>
  );
}
