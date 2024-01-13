import useClockTime from "../../../../hooks/useClockTime";

const ShiftEndTime = () => {
  const { clockTime } = useClockTime();

  return (
    <div>{`Your shift ends on: ${
      clockTime.projectedFinishTime?.toLocaleTimeString() || "-"
    }`}</div>
  );
};

export default ShiftEndTime;
