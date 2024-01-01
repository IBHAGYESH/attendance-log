import { createContext, useState } from "react";

const ClockTimeContext = createContext({});

export const ClockTimeProvider = ({ children }) => {
  const [clockTime, setClockTime] = useState({
    localStorageKey: `x-app-ct-${new Date().toLocaleDateString()}`,
    regularClock: new Date(), // not stored in DB
    projectName: "TEST",
    date: new Date(),
    shiftMinutes: 510,
    /**
     *
     */
    startTime: null,
    elapsedTime: null,
    elapsedMilliseconds: 0,
    projectedFinishTime: null, // [startTime, lastToggleTime]
    workTime: null,
    workTimeMilliseconds: 0,
    workRemainingTime: null,
    workTimeCountdownMilliseconds: 0,
    lastToggleTime: null,
    /**
     *
     */
    breakOn: false, // [workTime, breakTime, projectedFinishTime]
    breakTime: null,
    breakTimeMilliseconds: 0,
    finishTime: null,
    breaks: [],
  });

  return (
    <ClockTimeContext.Provider value={{ clockTime, setClockTime }}>
      {children}
    </ClockTimeContext.Provider>
  );
};

export default ClockTimeContext;
