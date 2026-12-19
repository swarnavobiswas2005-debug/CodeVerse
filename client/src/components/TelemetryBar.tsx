import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

/**
 * Restrained 28px live system readout strip — calm typography, zero visual noise.
 */
export const TelemetryBar: React.FC = () => {
  const [clock, setClock] = useState(() => new Date().toISOString().slice(11, 19));
  const [status, setStatus] = useState<{ ai: string; sandbox: string; storage: string }>({
    ai: 'probing',
    sandbox: 'probing',
    storage: 'probing',
  });

  useEffect(() => {
    api
      .health()
      .then((h) => {
        if (!h || !h.ai || !h.execution || !h.storage) {
          setStatus({ ai: 'offline', sandbox: 'offline', storage: 'local' });
          return;
        }
        setStatus({
          ai: h.ai.configured ? h.ai.provider : 'demo-ready',
          sandbox: h.execution.backend,
          storage: h.storage.backend,
        });
      })
      .catch(() => setStatus({ ai: 'offline', sandbox: 'offline', storage: 'local' }));
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setClock(new Date().toISOString().slice(11, 19));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="h-7 border-b border-[#E8E8E8] dark:border-[#222222] bg-[#F7F7F7] dark:bg-[#0D0D0D]">
      <div className="max-w-6xl mx-auto h-full px-6 flex items-center justify-between gap-4 font-mono text-[10px] tracking-[0.02em] text-[#777777] dark:text-[#787878]">
        <div className="flex items-center gap-5 min-w-0 overflow-hidden whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5 text-[#333333] dark:text-[#D4D4D4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF7849] animate-cm-pulse-dot" />
            online
          </span>
          <span className="hidden sm:inline">
            ast <span className="text-[#444444] dark:text-[#A8A8A8] ml-1">ts-compiler</span>
          </span>
          <span className="hidden md:inline">
            ai <span className="text-[#FF7849]/90 ml-1">{status.ai}</span>
          </span>
          <span className="hidden lg:inline">
            sandbox <span className="text-[#444444] dark:text-[#A8A8A8] ml-1">{status.sandbox}</span>
          </span>
          <span className="hidden lg:inline">
            store <span className="text-[#444444] dark:text-[#A8A8A8] ml-1">{status.storage}</span>
          </span>
        </div>

        <span className="tabular-nums text-[#777777] dark:text-[#6E6E6E] shrink-0">
          {clock} UTC
        </span>
      </div>
    </div>
  );
};
