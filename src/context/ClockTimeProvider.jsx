import { createContext, useEffect, useState } from "react";

const ClockTimeContext = createContext({});

export const ClockTimeProvider = ({ children }) => {
  const [clockTime, setClockTime] = useState({
    regularClock: new Date(),
    projectName: "TEST",
    date: new Date(),
    shiftHours: 8.5,
    /**
     *
     */
    startTime: null,
    projectedFinishTime: null,
    finishTime: null,
    workTime: null,
    breakTime: null,
    totalTime: null,
    breakOn: false,
    breaks: [],
  });

  useEffect(() => {
    // extract user data from token in cookie and set the auth context
    if (localStorage.getItem("x-app-ct") && !clockTime.startTime) {
      const data = JSON.parse(localStorage.getItem("x-app-ct"));
      setClockTime({
        projectName: data.projectName,
        date: data.date,
        shiftHours: data.shiftHours,
        startTime: data.startTime,
        projectedFinishTime: data.projectedFinishTime,
        finishTime: data.finishTime,
        workTime: data.workTime,
        breakTime: data.breakTime,
        totalTime: data.totalTime,
        breakOn: data.breakOn,
        breaks: data.breaks,
      });
    }
  }, [clockTime]);

  return (
    <ClockTimeContext.Provider value={{ clockTime, setClockTime }}>
      {children}
    </ClockTimeContext.Provider>
  );
};

export default ClockTimeContext;
