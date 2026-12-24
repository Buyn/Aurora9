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
      aria-label="Управление в Oculus Quest и на ПК"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-700/80 bg-[#0b111e] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="font-display text-lg font-bold tracking-wide text-white">
            Управление в Oculus Quest и браузере
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть справку"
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
                <dt className="text-slate-400">Стик вперёд → отпустить</dt>
                <dd className="text-right font-medium text-white">Телепортация с прилипанием к точкам и сиденьям</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Правый стик влево / вправо</dt>
                <dd className="text-right font-medium text-white">Комфортный поворот шагом 30°</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Лазер и курок (Trigger)</dt>
                <dd className="text-right font-medium text-white">Диалоги с экипажем, шлюзовые двери вблизи и пульты</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Переход между отсеками</dt>
                <dd className="text-right font-medium text-white">Без выхода из VR — телепортируйтесь к двери и нажмите на неё</dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="font-semibold text-amber-300">Компьютер (предпросмотр)</h3>
            <dl className="mt-2.5 space-y-2 text-slate-300">
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Клик по полу, точке или креслу</dt>
                <dd className="text-right font-medium text-white">Телепортация с магнитным прилипанием и посадкой</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Зажатая ЛКМ + мышь</dt>
                <dd className="text-right font-medium text-white">Осмотр на 360°</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">Q / E или стрелки ← →</dt>
                <dd className="text-right font-medium text-white">Поворот камеры на 30°</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Клавиша H</dt>
                <dd className="text-right font-medium text-white">Скрыть или показать нижнюю панель</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
