import { X } from 'lucide-react';

interface ControlsModalProps {
  onClose: () => void;
}

export function ControlsModal({ onClose }: ControlsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Oculus Quest and Desktop Controls"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-700/80 bg-[#0b111e] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="font-display text-lg font-bold tracking-wide text-white">
            Oculus Quest &amp; Browser Controls
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close controls guide"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6 text-sm">
          <div>
            <h3 className="font-semibold text-sky-300">Oculus Quest / Meta Quest (WebXR)</h3>
            <dl className="mt-2.5 space-y-2 text-slate-300">
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Thumbstick forward → release</dt>
                <dd className="text-right font-medium text-white">Magnetic teleport to deck pads &amp; seats</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Right thumbstick left / right</dt>
                <dd className="text-right font-medium text-white">Comfortable 30° snap turn</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Laser pointer &amp; Trigger</dt>
                <dd className="text-right font-medium text-white">Talk to crew, open nearby airlocks &amp; consoles</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Moving between bays</dt>
                <dd className="text-right font-medium text-white">Seamless in VR — teleport near any door and click it</dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="font-semibold text-amber-300">Desktop (Preview)</h3>
            <dl className="mt-2.5 space-y-2 text-slate-300">
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Click deck, pad, or chair</dt>
                <dd className="text-right font-medium text-white">Teleport with magnetic snap &amp; seated view</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Hold Left Mouse + Drag</dt>
                <dd className="text-right font-medium text-white">360° camera look around</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Q / E or ← → Arrows</dt>
                <dd className="text-right font-medium text-white">Snap turn camera by 30°</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Key H</dt>
                <dd className="text-right font-medium text-white">Hide or show bottom navigation dock</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
