import { useEffect, useRef } from "react";
import useClockTime from "../../../../hooks/useClockTime";

const ElapsedTimeClock = () => {
  const elapsedWatch = useRef();
  const { clockTime } = useClockTime();

  useEffect(() => {
    if (clockTime.elapsedTime) {
      elapsedWatch.current.innerHTML =
        ("0" + clockTime.elapsedTime.getUTCHours()).slice(-2) +
        ":" +
        ("0" + clockTime.elapsedTime.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + clockTime.elapsedTime.getUTCSeconds()).slice(-2);
    }
  }, [clockTime.elapsedTime]);

  return (
    <div>
      <span>Elapsed Time: </span>
      <span ref={elapsedWatch}>00:00:00</span>
    </div>
  );
};
export default ElapsedTimeClock;
