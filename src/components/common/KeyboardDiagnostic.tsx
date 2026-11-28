import React, { useEffect, useState } from 'react';

export const KeyboardDiagnostic: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [testValue, setTestValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [focusCount, setFocusCount] = useState(0);
  const [touchCount, setTouchCount] = useState(0);
  const [viewportInfo, setViewportInfo] = useState({
    innerHeight: typeof window !== 'undefined' ? window.innerHeight : 0,
    visualHeight:
      typeof window !== 'undefined' && window.visualViewport
        ? Math.round(window.visualViewport.height)
        : 0,
  });

  const navStandalone = (navigator as any).standalone;
  const mediaStandalone =
    typeof window !== 'undefined' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const isStandalone = Boolean(navStandalone || mediaStandalone);

  useEffect(() => {
    if (!isOpen) return;
    const updateViewport = () => {
      setViewportInfo({
        innerHeight: window.innerHeight,
        visualHeight: window.visualViewport ? Math.round(window.visualViewport.height) : 0,
      });
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('resize', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('resize', updateViewport);
    };
  }, [isOpen]);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-800/50 transition"
      >
        <div>
          <div className="text-xs font-semibold text-white">iOS Keyboard Diagnostic</div>
          <div className="text-[11px] text-slate-400">
            Test a plain native input outside modals & inspect standalone state
          </div>
        </div>
        <span className="text-xs font-semibold text-emerald-400">
          {isOpen ? 'Hide' : 'Open'}
        </span>
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 space-y-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Plain Native Input (outside BottomSheet)
            </label>
            <input
              type="text"
              value={testValue}
              onChange={(e) => setTestValue(e.target.value)}
              onTouchEnd={() => setTouchCount((c) => c + 1)}
              onFocus={() => {
                setIsFocused(true);
                setFocusCount((c) => c + 1);
              }}
              onBlur={() => setIsFocused(false)}
              placeholder="Tap here to test keyboard"
              className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-base focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-800/60 p-2 rounded-xl text-slate-300">
              Standalone:{' '}
              <strong className={isStandalone ? 'text-emerald-400' : 'text-amber-400'}>
                {String(isStandalone)}
              </strong>
            </div>
            <div className="bg-slate-800/60 p-2 rounded-xl text-slate-300">
              Focused:{' '}
              <strong className={isFocused ? 'text-emerald-400' : 'text-slate-400'}>
                {String(isFocused)}
              </strong>
            </div>
            <div className="bg-slate-800/60 p-2 rounded-xl text-slate-300">
              Focus / Touch: <strong>{focusCount} / {touchCount}</strong>
            </div>
            <div className="bg-slate-800/60 p-2 rounded-xl text-slate-300">
              VH / VV:{' '}
              <strong>
                {viewportInfo.innerHeight} / {viewportInfo.visualHeight}
              </strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
