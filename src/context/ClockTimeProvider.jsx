import { createContext, useEffect, useState } from "react";

const ClockTimeContext = createContext({});

export const ClockTimeProvider = ({ children }) => {
  const [clockTime, setClockTime] = useState({
    regularClock: new Date(), // not stored in DB
    projectName: "TEST",
    date: new Date().toDateString(),
    shiftHours: 1,
    /**
     *
     */
    startTime: null,
    projectedFinishTime: null, // [startTime, breakOn/breakTime]
    workTime: null,
    workRemainingTime: null,
    breakTime: null,
    finishTime: null,
    totalTime: null,
    breakOn: false, // [workTime, breakTime, projectedFinishTime]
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
        /**
         *
         */
        startTime: data.startTime,
        projectedFinishTime: data.projectedFinishTime,
        workTime: data.workTime,
        workRemainingTime: data.workRemainingTime,
        breakTime: data.breakTime,
        finishTime: data.finishTime,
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
