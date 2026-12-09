import { createContext, useCallback, useContext, useState } from 'react';
import { CircleCheck } from 'lucide-react';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((message) => {
    const id = crypto.randomUUID();
    setToasts((list) => [...list, { id, message }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <p key={t.id} className="rise flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-bg shadow-lg">
            <CircleCheck size={18} /> {t.message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
