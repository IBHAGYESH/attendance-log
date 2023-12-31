import useClockTime from "../../../../hooks/useClockTime";

const RegularClock = () => {
  const { clockTime } = useClockTime();

  return (
    <div>{`Current Time : ${
      clockTime.regularClock?.toLocaleTimeString() || "-"
    }`}</div>
  );
};

export default RegularClock;
