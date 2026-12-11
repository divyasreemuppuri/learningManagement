import { useCallback, useEffect, useState } from 'react';
import { Check, Eye, Search, UserCheck, UserX, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import adminService from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage, statusBadgeClass } from '../../utils/formatters';

const ManageUsers = () => {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await adminService.getUsers(params);
      setUsers(res.data?.users || []);
      setPagination(res.data?.pagination || { totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter, toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleViewDetails = async (userId) => {
    setDetailLoading(true);
    try {
      const res = await adminService.getUserById(userId);
      setSelectedUser(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load user details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'STATUS') {
        await adminService.updateUserStatus(confirmState.user._id, confirmState.nextStatus);
        toast.success(
          `User ${confirmState.nextStatus === 'ACTIVE' ? 'activated' : 'deactivated'}.`
        );
      } else if (confirmState.type === 'APPROVAL') {
        await adminService.approveInstructor(confirmState.user._id, confirmState.decision);
        toast.success(
          `Instructor ${confirmState.decision === 'APPROVE' ? 'approved' : 'rejected'}.`
        );
      }
      setConfirmState(null);
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Action failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <DashboardLayout title="Manage Users" subtitle="Search users, review details, and approve instructors">
      {/* Filters */}
      <div className="card mb-6 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email..."
              className="input-field pl-10"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="">All Roles</option>
              <option value="STUDENT">Students</option>
              <option value="INSTRUCTOR">Instructors</option>
              <option value="ADMIN">Admins</option>
            </select>
          </div>
          <div className="md:col-span-4">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending Approval</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading users..." />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try adjusting your search or filter criteria." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                      {u.role}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                          u.status
                        )}`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewDetails(u._id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {u.role === 'INSTRUCTOR' && u.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  type: 'APPROVAL',
                                  user: u,
                                  decision: 'APPROVE',
                                  title: 'Approve Instructor',
                                  message: `Approve ${u.name} (${u.email}) to create and publish courses?`,
                                  danger: false,
                                })
                              }
                              className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                              title="Approve Instructor"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  type: 'APPROVAL',
                                  user: u,
                                  decision: 'REJECT',
                                  title: 'Reject Instructor',
                                  message: `Reject instructor registration for ${u.name}?`,
                                  danger: true,
                                })
                              }
                              className="rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-700"
                              title="Reject Instructor"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}

                        {u.role !== 'ADMIN' && u.status !== 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextStatus = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
                              setConfirmState({
                                type: 'STATUS',
                                user: u,
                                nextStatus,
                                title:
                                  nextStatus === 'ACTIVE' ? 'Activate User' : 'Deactivate User',
                                message: `Are you sure you want to set ${u.name} as ${nextStatus}?`,
                                danger: nextStatus === 'INACTIVE',
                              });
                            }}
                            className={`rounded-lg p-1.5 ${
                              u.status === 'ACTIVE'
                                ? 'border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900'
                                : 'border border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900'
                            }`}
                            title={u.status === 'ACTIVE' ? 'Deactivate User' : 'Activate User'}
                          >
                            {u.status === 'ACTIVE' ? (
                              <UserX className="h-4 w-4" />
                            ) : (
                              <UserCheck className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs dark:border-slate-800">
              <span>Total: {pagination.total} user(s)</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* User Details Modal */}
      <Modal
        open={Boolean(selectedUser) || detailLoading}
        onClose={() => setSelectedUser(null)}
        title="User Account Details"
      >
        {detailLoading ? (
          <Spinner />
        ) : selectedUser ? (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {selectedUser.user.name}
              </p>
              <p className="text-slate-500">{selectedUser.user.email}</p>
            </div>
            <div className="flex gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold dark:bg-slate-800">
                Role: {selectedUser.user.role}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass(
                  selectedUser.user.status
                )}`}
              >
                {selectedUser.user.status}
              </span>
            </div>
            {selectedUser.user.bio && (
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {selectedUser.user.bio}
              </p>
            )}
            {selectedUser.enrollments && (
              <div>
                <p className="font-semibold">
                  Enrolled Courses ({selectedUser.enrollmentCount})
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {selectedUser.enrollments.map((e) => (
                    <li key={e._id}>• {e.course?.title}</li>
                  ))}
                </ul>
              </div>
            )}
            {selectedUser.courses && (
              <div>
                <p className="font-semibold">
                  Created Courses ({selectedUser.courseCount})
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {selectedUser.courses.map((c) => (
                    <li key={c._id}>
                      • {c.title} ({c.status})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirmAction}
        title={confirmState?.title}
        message={confirmState?.message}
        danger={confirmState?.danger}
        loading={actionLoading}
      />
    </DashboardLayout>
  );
};

export default ManageUsers;
