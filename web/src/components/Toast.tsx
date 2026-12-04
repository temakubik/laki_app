import { useApp } from '../store/AppContext';
import { IconAlert, IconCheckCircle, IconSparkles } from './Icons';

export function Toast() {
  const { toast } = useApp();

  if (!toast) {
    return null;
  }

  const renderIcon = () => {
    switch (toast.tone) {
      case 'success':
        return <IconCheckCircle size={18} />;
      case 'warning':
        return <IconAlert size={18} />;
      case 'info':
      default:
        return <IconSparkles size={18} />;
    }
  };

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div key={toast.id} className={`toast toast-${toast.tone}`}>
        {renderIcon()}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
