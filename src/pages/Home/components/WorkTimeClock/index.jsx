import { useEffect, useRef } from "react";
import useClockTime from "../../../../hooks/useClockTime";

const WorkTimeClock = () => {
  const stopwatch = useRef();
  const { clockTime } = useClockTime();

  useEffect(() => {
    if (clockTime.workTime) {
      stopwatch.current.innerHTML =
        ("0" + clockTime.workTime.getUTCHours()).slice(-2) +
        ":" +
        ("0" + clockTime.workTime.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + clockTime.workTime.getUTCSeconds()).slice(-2);
    }
  }, [clockTime.workTime]);

  return (
    <div>
      <span>Time Elapsed: </span>
      <span ref={stopwatch}>00:00:00</span>
    </div>
  );
};
export default WorkTimeClock;
