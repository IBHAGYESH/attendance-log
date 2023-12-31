import { useContext } from "react";
import ClockTimeContext from "../context/ClockTimeProvider";

const useClockTime = () => {
  return useContext(ClockTimeContext);
};

export default useClockTime;
