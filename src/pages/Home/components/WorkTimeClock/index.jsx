import useClockTime from "../../../../hooks/useClockTime";

const WorkTimeClock = () => {
  const { clockTime } = useClockTime();

  return (
    <div>{`Work Time : ${
      clockTime.workTime?.toLocaleTimeString() || "-"
    }`}</div>
  );
};
export default WorkTimeClock;
