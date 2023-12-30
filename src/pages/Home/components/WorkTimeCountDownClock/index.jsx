import { useEffect, useRef } from "react";
import useClockTime from "../../../../hooks/useClockTime";

const WorkTimeCountDownClock = () => {
  const countdown = useRef();
  const { clockTime } = useClockTime();

  useEffect(() => {
    if (clockTime.workRemainingTime) {
      countdown.current.innerHTML =
        ("0" + clockTime.workRemainingTime.getUTCHours()).slice(-2) +
        ":" +
        ("0" + clockTime.workRemainingTime.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + clockTime.workRemainingTime.getUTCSeconds()).slice(-2);
    }
  }, [clockTime.workRemainingTime]);

  return (
    <div>
      <span>Work Time Remaining: </span>
      <span ref={countdown}>00:00:00</span>
    </div>
  );
};
export default WorkTimeCountDownClock;
