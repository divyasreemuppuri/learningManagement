import Modal from './Modal';

const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  danger = true,
  loading = false,
}) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
    <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
    <div className="mt-6 flex justify-end gap-3">
      <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={loading}
        className={danger ? 'btn-danger' : 'btn-primary'}
      >
        {loading ? 'Processing...' : confirmLabel}
      </button>
    </div>
  </Modal>
);

export default ConfirmDialog;
