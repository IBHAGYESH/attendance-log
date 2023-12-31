import { createContext, useEffect, useState } from "react";

const ClockTimeContext = createContext({});

export const ClockTimeProvider = ({ children }) => {
  const [clockTime, setClockTime] = useState({
    localStorageKey: `x-app-ct-${new Date().toLocaleDateString()}`,
    regularClock: new Date(), // not stored in DB
    projectName: "TEST",
    date: new Date(),
    shiftHours: 1,
    /**
     *
     */
    startTime: null,
    elapsedTime: null,
    projectedFinishTime: null, // [startTime, breakOn/breakTime]
    workTime: null,
    workRemainingTime: null,
    lastToggleTime: null,
    /**
     *
     */
    breakOn: false, // [workTime, breakTime, projectedFinishTime]
    breakTime: null,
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
