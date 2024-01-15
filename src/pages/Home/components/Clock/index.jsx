import { useEffect, useRef } from "react";
import useClockTime from "../../../../hooks/useClockTime";
import { generateClockData } from "../../../../utils/clock";

const Clock = ({ title, type }) => {
  const watch = useRef();
  const { clockTime } = useClockTime();

  useEffect(() => {
    if (clockTime[type]) {
      watch.current.innerHTML = generateClockData(clockTime[type]);
    }
  }, [clockTime, type]);

  return (
    <div>
      <span>{title}: </span>
      <span ref={watch}>00:00:00</span>
    </div>
  );
};
export default Clock;
