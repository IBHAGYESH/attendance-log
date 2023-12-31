import { useEffect, useRef } from "react";
import useClockTime from "../../../../hooks/useClockTime";

const Clock = ({ title, type }) => {
  const watch = useRef();
  const { clockTime } = useClockTime();

  useEffect(() => {
    if (clockTime[type]) {
      watch.current.innerHTML =
        ("0" + clockTime[type]?.getUTCHours()).slice(-2) +
        ":" +
        ("0" + clockTime[type]?.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + clockTime[type]?.getUTCSeconds()).slice(-2);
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
