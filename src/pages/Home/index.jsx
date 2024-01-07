import { Box, Button, Stack } from "@mui/material";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { clearInterval, setInterval } from "worker-timers";

import useClockTime from "../../hooks/useClockTime";
import RegularClock from "./components/RegularClock";
import Meta from "./components/Meta";
import Clock from "./components/Clock";
import useTheme from "../../hooks/useTheme";

let elapsedMilliseconds = 0;

let workTimeMilliseconds = 0;
let breakTimeMilliseconds = 0;
let lastBreakTimeMilliseconds = 0;

let workTimeCountdownMilliseconds = 0;

let overTimeMilliseconds = 0;

const generateClockData = (data) => {
  if (!data) {
    return "CALCULATING TIME...";
  }
  return (
    ("0" + data?.getUTCHours()).slice(-2) +
    ":" +
    ("0" + data?.getUTCMinutes()).slice(-2) +
    ":" +
    ("0" + data?.getUTCSeconds()).slice(-2)
  );
};

const calculateDataDifference = (data) => {
  // get current time
  const currentTime = new Date();
  /**
   * calculate the following things in comparison to current time
   */
  // elapsed time
  let elapsedMilliseconds;
  elapsedMilliseconds = Math.abs(currentTime - new Date(data.startTime));

  // work time
  let workTimeMilliseconds;
  if (data.breakOn) {
    workTimeMilliseconds = data.workTimeMilliseconds;
  } else {
    workTimeMilliseconds =
      data.workTimeMilliseconds +
      (elapsedMilliseconds - data.workTimeMilliseconds);
  }

  // work remaining time
  let workTimeCountdownMilliseconds;
  if (data.breakOn) {
    workTimeCountdownMilliseconds = data.workTimeCountdownMilliseconds;
  } else {
    workTimeCountdownMilliseconds = Math.abs(
      new Date(data.projectedFinishTime) - currentTime
    );
  }

  // last break time
  let lastBreakTimeMilliseconds;
  if (data.breakOn) {
    lastBreakTimeMilliseconds = Math.abs(
      currentTime - new Date(data.lastToggleTime)
    );
  } else {
    lastBreakTimeMilliseconds = data.lastBreakTimeMilliseconds;
  }

  // break time
  let breakTimeMilliseconds;
  if (data.breakOn) {
    breakTimeMilliseconds =
      data.workTimeMilliseconds +
      (elapsedMilliseconds - data.lastBreakTimeMilliseconds);
  } else {
    breakTimeMilliseconds = data.breakTimeMilliseconds;
  }

  // overtime
  let overTimeMilliseconds;
  if (data.overTime) {
    if (data.breakOn) {
      overTimeMilliseconds = data.overTimeMilliseconds;
    } else {
      overTimeMilliseconds = elapsedMilliseconds - data.workTimeMilliseconds;
    }
  }

  const recapeData = {
    elapsedMilliseconds,
    workTimeMilliseconds,
    workTimeCountdownMilliseconds,
    breakTimeMilliseconds,
    lastBreakTimeMilliseconds,
    overTimeMilliseconds,
  };

  return recapeData;
};

const Home = () => {
  const { clockTime, setClockTime } = useClockTime();
  const [theme, toggle] = useTheme();
  // console.log(clockTime, "::::");

  const timerRef = useRef();

  const saveLocalData = useCallback((data) => {
    localStorage.setItem(data.localStorageKey, JSON.stringify(data));
  }, []);

  const getLocalData = useMemo(() => {
    // prevent saving data if there is no toggle activity yet
    if (clockTime.lastToggleTime) {
      // console.log("saving local data", clockTime);
      return saveLocalData(clockTime);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockTime.lastToggleTime, clockTime.overTime]);

  /**
   * @description For loading data from db and syncing with current time
   */
  useEffect(() => {
    // extract user data from token in cookie and set the auth context
    if (localStorage.getItem(`x-app-ct-${new Date().toLocaleDateString()}`)) {
      // console.log("local data exists");
      const data = JSON.parse(
        localStorage.getItem(`x-app-ct-${new Date().toLocaleDateString()}`)
      );
      console.log("loaded local data", data);
      const recapeData = calculateDataDifference(data);
      console.log(recapeData, "::calculateDataDifference");

      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          /**
           *
           */
          projectName: data.projectName,
          date: data.date,
          shiftMinutes: data.shiftMinutes,
          /**
           *
           */
          startTime: data.startTime ? new Date(data.startTime) : null,

          elapsedTime:
            recapeData.elapsedMilliseconds > 0
              ? new Date(recapeData.elapsedMilliseconds)
              : null,
          elapsedMilliseconds: recapeData.elapsedMilliseconds,

          projectedFinishTime: data.projectedFinishTime
            ? new Date(data.projectedFinishTime)
            : null,

          workTime:
            recapeData.workTimeMilliseconds > 0
              ? new Date(recapeData.workTimeMilliseconds)
              : null,
          workTimeMilliseconds: recapeData.workTimeMilliseconds,
          workRemainingTime:
            recapeData.workTimeCountdownMilliseconds > 0
              ? new Date(recapeData.workTimeCountdownMilliseconds)
              : null,
          workTimeCountdownMilliseconds:
            recapeData.workTimeCountdownMilliseconds,

          lastToggleTime: data.lastToggleTime
            ? new Date(data.lastToggleTime)
            : null,
          /**
           *
           */
          breakOn: data.breakOn,
          breakTime:
            recapeData.breakTimeMilliseconds > 0
              ? new Date(recapeData.breakTimeMilliseconds)
              : null,
          breakTimeMilliseconds: recapeData.breakTimeMilliseconds,
          lastBreakTimeMilliseconds: recapeData.lastBreakTimeMilliseconds,
          finishTime: data.finishTime ? new Date(data.finishTime) : null,
          breaks: data.breaks,
          /**
           *
           */
          overTimeMilliseconds: recapeData.overTimeMilliseconds,
          overTime:
            recapeData.overTimeMilliseconds > 0
              ? new Date(recapeData.overTimeMilliseconds)
              : null,
        };
      });

      elapsedMilliseconds = recapeData.elapsedMilliseconds;

      workTimeMilliseconds = recapeData.workTimeMilliseconds;
      breakTimeMilliseconds = recapeData.breakTimeMilliseconds;
      lastBreakTimeMilliseconds = recapeData.lastBreakTimeMilliseconds;

      workTimeCountdownMilliseconds = recapeData.workTimeCountdownMilliseconds;

      overTimeMilliseconds = recapeData.overTimeMilliseconds;

      if (timerRef.current) {
        // stop regular clock timer
        // console.log("stopping regular clock timer - useEffect");
        clearInterval(timerRef.current);
      }

      // start all the timers
      if (data.breakOn) {
        // console.log("starting break clock - useEffect");
        timerRef.current = setInterval(() => {
          elapsedMilliseconds += 1000;
          breakTimeMilliseconds += 1000;
          lastBreakTimeMilliseconds += 1000;
          const newTime = new Date();
          setClockTime((prevClockTime) => {
            return {
              /**
               * break resume Flow
               */
              ...prevClockTime,
              regularClock: newTime,
              elapsedTime: new Date(elapsedMilliseconds),
              elapsedMilliseconds: elapsedMilliseconds,
              breakTime: new Date(breakTimeMilliseconds),
              breakTimeMilliseconds: breakTimeMilliseconds,
              lastBreakTimeMilliseconds: lastBreakTimeMilliseconds,
            };
          });
        }, 1 * 1000);
      } else {
        if (!data.finishTime) {
          // console.log("starting work clock - useEffect");
          if (data.overTime) {
            workTimeCountdownMilliseconds = 0;
            timerRef.current = setInterval(() => {
              elapsedMilliseconds += 1000;
              workTimeMilliseconds += 1000;
              overTimeMilliseconds += 1000;
              const newTime = new Date();
              setClockTime((prevClockTime) => {
                return {
                  /**
                   * startWorkTimeClock Flow
                   */
                  ...prevClockTime,
                  regularClock: newTime,
                  elapsedTime: new Date(elapsedMilliseconds),
                  elapsedMilliseconds: elapsedMilliseconds,
                  workTime: new Date(workTimeMilliseconds),
                  workTimeMilliseconds: workTimeMilliseconds,
                  overTime: new Date(overTimeMilliseconds),
                  overTimeMilliseconds: overTimeMilliseconds,
                  workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
                };
              });
            }, 1 * 1000);
          } else {
            timerRef.current = setInterval(() => {
              elapsedMilliseconds += 1000;
              workTimeMilliseconds += 1000;
              workTimeCountdownMilliseconds -= 1000;
              const newTime = new Date();
              setClockTime((prevClockTime) => {
                return {
                  /**
                   * startWorkTimeClock Flow
                   */
                  ...prevClockTime,
                  regularClock: newTime,
                  elapsedTime: new Date(elapsedMilliseconds),
                  elapsedMilliseconds: elapsedMilliseconds,
                  workTime: new Date(workTimeMilliseconds),
                  workTimeMilliseconds: workTimeMilliseconds,
                  workRemainingTime: new Date(workTimeCountdownMilliseconds),
                  workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
                };
              });
            }, 1 * 1000);
          }
        }
      }
    }
  }, [setClockTime]);

  /**
   * @description start regular clock on app mount
   */
  useEffect(() => {
    if (!timerRef.current) {
      // console.log("starting regular clock - useEffect");
      timerRef.current = setInterval(() => {
        setClockTime((prevClockTime) => {
          return { ...prevClockTime, regularClock: new Date() };
        });
      }, 1 * 1000);
    }
  }, [setClockTime]);

  /**
   * @description start overtime clock when target runtime ends
   */
  useEffect(() => {
    if (
      clockTime.startTime &&
      !clockTime.overTime &&
      workTimeCountdownMilliseconds < 1000
    ) {
      if (timerRef.current) {
        // stop regular clock timer
        // console.log("stopping regular clock timer");
        clearInterval(timerRef.current);
      }
      console.log("starting overtime timer");
      workTimeCountdownMilliseconds = 0;
      timerRef.current = setInterval(() => {
        elapsedMilliseconds += 1000;
        workTimeMilliseconds += 1000;
        overTimeMilliseconds += 1000;
        const newTime = new Date();
        setClockTime((prevClockTime) => {
          return {
            /**
             * startWorkTimeClock Flow
             */
            ...prevClockTime,
            regularClock: newTime,
            elapsedTime: new Date(elapsedMilliseconds),
            elapsedMilliseconds: elapsedMilliseconds,
            workTime: new Date(workTimeMilliseconds),
            workTimeMilliseconds: workTimeMilliseconds,
            overTime: new Date(overTimeMilliseconds),
            overTimeMilliseconds: overTimeMilliseconds,
            workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
          };
        });
      }, 1 * 1000);
    }
  }, [
    clockTime.overTime,
    clockTime.startTime,
    clockTime.workTimeCountdownMilliseconds,
    setClockTime,
  ]);

  const startWorkTimeClock = () => {
    if (timerRef.current) {
      // stop regular clock timer
      // console.log("stopping regular clock timer");
      clearInterval(timerRef.current);
    }

    /**
     * @description calculate countdown duration (current time - projectedFinishTime time)
     */
    if (!clockTime.startTime) {
      workTimeCountdownMilliseconds = Math.abs(
        new Date() -
          new Date(
            new Date()?.setMinutes(
              new Date()?.getMinutes() + clockTime.shiftMinutes
            )
          )
      );
    }

    setClockTime((prevClockTime) => {
      let projectedFinishTime;
      if (prevClockTime.finishTime) {
        //TODO: calculate the new projected score if work clock was stopped before
        // add the break time
        // add the work time
        projectedFinishTime = new Date(
          new Date()?.setMinutes(
            new Date()?.getMinutes() + prevClockTime.shiftMinutes
          )
        );
      } else {
        projectedFinishTime = new Date(
          new Date()?.setMinutes(
            new Date()?.getMinutes() + prevClockTime.shiftMinutes
          )
        );
      }
      return {
        ...prevClockTime,
        startTime: prevClockTime.regularClock,
        projectedFinishTime: projectedFinishTime,
        workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
        lastToggleTime: prevClockTime.regularClock,
        finishTime: null, // when again starting after stopping working clock
      };
    });

    // console.log("starting work clock");
    timerRef.current = setInterval(() => {
      elapsedMilliseconds += 1000;
      workTimeMilliseconds += 1000;
      workTimeCountdownMilliseconds -= 1000;
      const newTime = new Date();
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          regularClock: newTime,
          elapsedTime: new Date(elapsedMilliseconds),
          elapsedMilliseconds: elapsedMilliseconds,
          workTime: new Date(workTimeMilliseconds),
          workTimeMilliseconds: workTimeMilliseconds,
          workRemainingTime: new Date(workTimeCountdownMilliseconds),
          workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
        };
      });
    }, 1 * 1000);
  };

  const stopWorkTimeClock = () => {
    // stop Work clock timer
    // console.log("stopping work clock timer");
    clearInterval(timerRef.current);

    // set final data
    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        startTime: prevClockTime.regularClock,
        lastToggleTime: prevClockTime.regularClock,
        finishTime: prevClockTime.regularClock,
      };
    });

    // console.log("starting regular clock");
    timerRef.current = setInterval(() => {
      setClockTime((prevClockTime) => {
        return { ...prevClockTime, regularClock: new Date() };
      });
    }, 1 * 1000);
  };

  /**
   * @description toggle break clock timer setup WorkClock timer and start new Timer that handles all timers
   */
  const toggleWorkTimeClock = () => {
    if (!clockTime.startTime || (clockTime.startTime && clockTime.finishTime)) {
      startWorkTimeClock();
    } else {
      stopWorkTimeClock();
    }
  };

  const startBreakTimeClock = () => {
    // stop WorkClock timer
    // console.log("stopping work clock timer");
    clearInterval(timerRef.current);

    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        breakOn: true,
        lastToggleTime: prevClockTime.regularClock,
      };
    });

    // console.log("starting break clock");
    timerRef.current = setInterval(() => {
      elapsedMilliseconds += 1000;
      breakTimeMilliseconds += 1000;
      lastBreakTimeMilliseconds += 1000;
      const newTime = new Date();
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          regularClock: newTime,
          elapsedTime: new Date(elapsedMilliseconds),
          elapsedMilliseconds: elapsedMilliseconds,
          breakTime: new Date(breakTimeMilliseconds),
          breakTimeMilliseconds: breakTimeMilliseconds,
          lastBreakTimeMilliseconds: lastBreakTimeMilliseconds,
        };
      });
    }, 1 * 1000);
  };

  const stopBreakTimeClock = () => {
    // stop break clock timer
    // console.log("stopping break clock timer");
    clearInterval(timerRef.current);

    /**
     * @description calculate countdown duration (WorkClock time - target time)
     */
    workTimeCountdownMilliseconds = Math.abs(
      clockTime.projectedFinishTime - clockTime.lastToggleTime
    );

    setClockTime((prevClockTime) => {
      /**
       * @description calculate the new projected finish time with break time added
       */
      const newProjectedFinishTime = new Date(
        prevClockTime.projectedFinishTime?.setSeconds(
          prevClockTime.projectedFinishTime?.getSeconds() +
            lastBreakTimeMilliseconds / 1000
        )
      );

      lastBreakTimeMilliseconds = 0;

      return {
        ...prevClockTime,
        breakOn: false,
        lastBreakTimeMilliseconds: 0,
        projectedFinishTime: newProjectedFinishTime,
        lastToggleTime: prevClockTime.regularClock,
        breaks: [
          ...prevClockTime.breaks,
          {
            from: prevClockTime.lastToggleTime,
            to: prevClockTime.regularClock,
          },
        ],
      };
    });

    if (clockTime.overTime) {
      workTimeCountdownMilliseconds = 0;
      timerRef.current = setInterval(() => {
        elapsedMilliseconds += 1000;
        workTimeMilliseconds += 1000;
        overTimeMilliseconds += 1000;
        const newTime = new Date();
        setClockTime((prevClockTime) => {
          return {
            /**
             * startWorkTimeClock Flow
             */
            ...prevClockTime,
            regularClock: newTime,
            elapsedTime: new Date(elapsedMilliseconds),
            elapsedMilliseconds: elapsedMilliseconds,
            workTime: new Date(workTimeMilliseconds),
            workTimeMilliseconds: workTimeMilliseconds,
            overTime: new Date(overTimeMilliseconds),
            overTimeMilliseconds: overTimeMilliseconds,
            workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
          };
        });
      }, 1 * 1000);
    } else {
      // console.log("starting work clock");
      timerRef.current = setInterval(() => {
        elapsedMilliseconds += 1000;
        workTimeMilliseconds += 1000;
        workTimeCountdownMilliseconds -= 1000;
        const newTime = new Date();
        setClockTime((prevClockTime) => {
          return {
            ...prevClockTime,
            regularClock: newTime,
            elapsedTime: new Date(elapsedMilliseconds),
            elapsedMilliseconds: elapsedMilliseconds,
            workTime: new Date(workTimeMilliseconds),
            workTimeMilliseconds: workTimeMilliseconds,
            workRemainingTime: new Date(workTimeCountdownMilliseconds),
            workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
          };
        });
      }, 1 * 1000);
    }
  };

  /**
   * @description toggle work clock timer setup BreakTimeClock timer and start new Timer that handles all timers
   */
  const toggleBreakTimeClock = () => {
    if (!clockTime.breakOn) {
      startBreakTimeClock();
    } else {
      stopBreakTimeClock();
    }
  };

  const title =
    clockTime.startTime && clockTime.breakOn
      ? `${clockTime.projectName} | BREAK | ${generateClockData(
          clockTime?.breakTime
        )}`
      : clockTime.startTime
      ? `${clockTime.projectName} | ${generateClockData(
          clockTime?.workRemainingTime
        )}`
      : `CLOCK | ${clockTime.regularClock?.toLocaleTimeString()}`;

  return (
    <Box m={"20px"}>
      <Meta title={title} />
      <Stack direction={"column"} alignItems={"center"}>
        {/* <RegularClock /> */}
        <>{`Current Time : ${
          clockTime.regularClock?.toLocaleTimeString() || "-"
        }`}</>
        <br />
        {clockTime.workTime && (
          <>
            <Clock title={"Elapsed Time"} type={"elapsedTime"} />
            <Clock title={"Work Time"} type={"workTime"} />
            <Clock title={"Break Time"} type={"breakTime"} />
          </>
        )}
        <br />
        {clockTime.workTime && !clockTime.overTime && (
          <Clock title={"Remaining Work Time"} type={"workRemainingTime"} />
        )}
        <br />
        {clockTime.startTime && !clockTime.breakOn && (
          <>{`Your shift ends on: ${clockTime.projectedFinishTime?.toLocaleTimeString()}`}</>
        )}
        <br />
        {clockTime.overTime && (
          <>
            <Clock title={"Overtime"} type={"overTime"} />
          </>
        )}
        <br />
        <Stack direction={"row"} width={"30%"} justifyContent={"space-around"}>
          <Button
            onClick={toggleWorkTimeClock}
            variant={
              clockTime.startTime && !clockTime.finishTime
                ? "outlined"
                : "contained"
            }
            disabled={clockTime.breakOn}
          >
            {clockTime.startTime && !clockTime.finishTime ? "stop" : "start"}
          </Button>
          <Button
            onClick={toggleBreakTimeClock}
            variant={clockTime.breakOn ? "outlined" : "contained"}
            disabled={
              !clockTime.startTime ||
              (!!clockTime.startTime && !!clockTime.finishTime)
            }
          >
            {clockTime.breakOn ? "break stop" : "break start"}
          </Button>
        </Stack>
        <br />
        <Button
          onClick={() => {
            toggle();
          }}
          variant={"contained"}
        >
          {theme === "light" ? "DARK" : "LIGHT"}
        </Button>
        <br />
        {/* <Button
          color="warning"
          onClick={() => {
            localStorage.clear();
            window.location.reload();
          }}
          variant={"contained"}
        >
          RESET
        </Button> */}
      </Stack>
    </Box>
  );
};
export default Home;
