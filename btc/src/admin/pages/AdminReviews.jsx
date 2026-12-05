import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Trash2, BadgeCheck, Star } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { DataTable } from '../components/DataTable';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { adminApi, handleApiError } from '../../services/admin/api';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState('ALL');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await adminApi.getReviews({
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch || undefined,
        status: status !== 'ALL' ? status : undefined,
      });
      setReviews(response.data || []);
      setPagination((prev) => ({ ...prev, total: response.pagination?.total || 0, totalPages: response.pagination?.totalPages || 1 }));
    } catch (err) {
      setError(handleApiError(err).message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, status]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const goToPage = (page) => setPagination((prev) => ({ ...prev, page }));

  const togglePublished = async (review) => {
    try {
      await adminApi.setReviewPublished(review.id, !review.isPublished);
      setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, isPublished: !r.isPublished } : r)));
    } catch (err) {
      setError(handleApiError(err).message || 'Could not update the review');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteReview(deleteTarget.id);
      setDeleteTarget(null);
      fetchReviews();
    } catch (err) {
      setError(handleApiError(err).message || 'Could not delete the review');
    }
  };

  const columns = [
    {
      header: 'Review',
      cell: (row) => (
        <div className="max-w-md">
          <div className="flex items-center gap-1 text-amber-600">
            {Array.from({ length: 5 }, (_, i) => <Star key={i} size={12} fill={i < row.rating ? 'currentColor' : 'none'} />)}
            {row.isVerifiedPurchase && <span className="ml-2 inline-flex items-center gap-1 text-[10px] text-emerald-700"><BadgeCheck size={12} /> Verified</span>}
          </div>
          {row.title && <p className="font-semibold text-gray-900 text-xs mt-1">{row.title}</p>}
          <p className="text-xs text-gray-600 mt-0.5 line-clamp-3 whitespace-pre-line">{row.body}</p>
        </div>
      ),
    },
    {
      header: 'Product',
      cell: (row) => (
        <a href={`/product/${row.product?.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-900 underline">
          {row.product?.name}
        </a>
      ),
    },
    {
      header: 'Customer',
      cell: (row) => (
        <div className="text-xs">
          <p className="text-gray-900">{row.authorName}</p>
          <p className="text-gray-500">{row.user?.email}</p>
          <p className="text-gray-400">{new Date(row.createdAt).toLocaleDateString('en-IN')}</p>
        </div>
      ),
    },
    { header: 'Status', cell: (row) => <StatusBadge status={row.isPublished ? 'Active' : 'Inactive'} /> },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => togglePublished(row)}
            title={row.isPublished ? 'Hide from the store' : 'Publish'}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-900 hover:text-white transition-colors"
          >
            {row.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <button
            onClick={() => setDeleteTarget(row)}
            title="Delete review"
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-rose-600 hover:text-white transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Reviews">
      <p className="text-xs text-gray-500 mb-4">Reviews go live as soon as customers post them. Hide one to remove it from the store (and from the product's rating), or delete it permanently.</p>
      {error && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{error}</div>}
      <DataTable
        columns={columns}
        data={reviews}
        searchPlaceholder="Search reviews, products, names..."
        searchValue={search}
        onSearchChange={setSearch}
        loading={loading}
        filterComponent={
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); goToPage(1); }}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-gray-900"
          >
            <option value="ALL">All reviews</option>
            <option value="Published">Published</option>
            <option value="Hidden">Hidden</option>
          </select>
        }
        pagination={{
          currentPage: pagination.page,
          total: pagination.total,
          limit: pagination.limit,
          totalPages: pagination.totalPages,
          onPageChange: goToPage,
        }}
      />
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete review"
        message="Delete this review permanently? The product's rating will be recalculated. This cannot be undone."
        confirmText="Yes, Delete"
      />
    </AdminLayout>
  );
}
