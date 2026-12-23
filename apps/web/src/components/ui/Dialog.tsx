import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** <dialog> nativo: atrapa el foco, cierra con Esc y devuelve el foco al disparador. */
export function Dialog({ open, title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dlg-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto w-[min(92vw,28rem)] rounded-xl p-0 shadow-xl"
    >
      {open && (
        <div className="space-y-4 p-6">
          <h2 id="dlg-title" className="text-lg font-bold">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
