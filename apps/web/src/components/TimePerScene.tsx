import { useState } from 'react';

/** `null` is no limit, which is always an option. */
export function useTimePerScene() {
  const [value, setValue] = useState('45');
  return { value, setValue, seconds: value === 'none' ? null : Number(value) };
}

export function TimePerScene({ value, setValue }: ReturnType<typeof useTimePerScene>) {
  return (
    <>
      <label htmlFor="seconds">Time per scene</label>
      <select
        id="seconds"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
        }}
      >
        <option value="30">30 seconds</option>
        <option value="45">45 seconds</option>
        <option value="90">90 seconds</option>
        <option value="none">No time limit</option>
      </select>
    </>
  );
}
