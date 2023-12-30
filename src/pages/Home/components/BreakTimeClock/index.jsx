import { useEffect, useRef } from "react";
import useClockTime from "../../../../hooks/useClockTime";

const BreakTimeClock = () => {
  const breakTimeWatch = useRef();
  const { clockTime } = useClockTime();

  useEffect(() => {
    if (clockTime.breakTime) {
      breakTimeWatch.current.innerHTML =
        ("0" + clockTime.breakTime.getUTCHours()).slice(-2) +
        ":" +
        ("0" + clockTime.breakTime.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + clockTime.breakTime.getUTCSeconds()).slice(-2);
    }
  }, [clockTime.breakTime]);

  return (
    <div>
      <span>Break Time: </span>
      <span ref={breakTimeWatch}>00:00:00</span>
    </div>
  );
};
export default BreakTimeClock;
