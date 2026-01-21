import React from 'react';
import { useCountdown } from '../utils/helpers';

const CountdownTimer = ({ endTime, onExpire }) => {
  const { hours, minutes, seconds, total } = useCountdown(endTime);

  React.useEffect(() => {
    if (total <= 0 && onExpire) {
      onExpire();
    }
  }, [total, onExpire]);

  if (total <= 0) {
    return (
      <div className="text-red-400 font-semibold">
        ⏰ Sale Ended
      </div>
    );
  }

  return (
    <div className="flex gap-2 items-center">
      <span className="text-orange-400 font-semibold">⚡ Ends in:</span>
      <div className="flex gap-1">
        <TimeUnit value={hours} label="h" />
        <span className="text-slate-400">:</span>
        <TimeUnit value={minutes} label="m" />
        <span className="text-slate-400">:</span>
        <TimeUnit value={seconds} label="s" />
      </div>
    </div>
  );
};

const TimeUnit = ({ value, label }) => (
  <div className="flex items-center gap-0.5">
    <span className="bg-slate-700 px-2 py-1 rounded font-mono text-sm font-bold min-w-[2rem] text-center">
      {String(value).padStart(2, '0')}
    </span>
    <span className="text-xs text-slate-400">{label}</span>
  </div>
);

export default CountdownTimer;
