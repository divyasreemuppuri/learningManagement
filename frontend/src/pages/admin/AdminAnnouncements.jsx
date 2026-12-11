import { useCallback, useEffect, useState } from 'react';
import { Edit, Megaphone, Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import adminService from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';

const AdminAnnouncements = () => {
  const toast = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetAudience, setTargetAudience] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getAnnouncements();
      setAnnouncements(res.data?.announcements || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load announcements.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setMessage('');
    setTargetAudience('ALL');
    setModalOpen(true);
  };

  const openEdit = (ann) => {
    setEditing(ann);
    setTitle(ann.title);
    setMessage(ann.message);
    setTargetAudience(ann.targetAudience || 'ALL');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await adminService.updateAnnouncement(editing._id, { title, message, targetAudience });
        toast.success('Announcement updated.');
      } else {
        await adminService.createAnnouncement({ title, message, targetAudience });
        toast.success('Announcement published.');
      }
      setModalOpen(false);
      await loadAnnouncements();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save announcement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteAnnouncement(deleteTarget._id);
      toast.success('Announcement deleted.');
      setDeleteTarget(null);
      await loadAnnouncements();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete announcement.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout title="Announcements" subtitle="Publish platform updates for students and instructors">
      <div className="mb-6 flex justify-end">
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Announcement
        </button>
      </div>

      {loading ? (
        <Spinner label="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Create an announcement to notify learners and instructors."
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => (
            <div key={ann._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {ann.title}
                    </h3>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                      {ann.targetAudience}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                    {ann.message}
                  </p>
                  <p className="mt-3 text-xs text-slate-400">
                    Published {formatDate(ann.createdAt)} by {ann.createdBy?.name || 'Admin'}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(ann)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ann)}
                    className="btn-danger py-1.5 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Announcement' : 'Publish Announcement'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement headline"
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">Target Audience</label>
            <select
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="input-field"
            >
              <option value="ALL">All Users</option>
              <option value="STUDENTS">Students Only</option>
              <option value="INSTRUCTORS">Instructors Only</option>
            </select>
          </div>
          <div>
            <label className="label-text">Message</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement message..."
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update' : 'Publish'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Announcement"
        message={`Delete "${deleteTarget?.title}"?`}
        loading={deleting}
      />
    </DashboardLayout>
  );
};

export default AdminAnnouncements;
