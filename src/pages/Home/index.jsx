import { Box, Button, Stack } from "@mui/material";
import RegularClock from "./components/RegularClock";
import WorkTimeClock from "./components/WorkTimeClock";
import BreakTimeClock from "./components/BreakTimeClock";
import useClockTime from "../../hooks/useClockTime";
import Meta from "./components/Meta";
import { useEffect, useRef } from "react";
import { clearInterval, setInterval } from "worker-timers";
import WorkTimeCountDownClock from "./components/WorkTimeCountDownClock";
import ElapsedTimeClock from "./components/ElapsedTimeClock";

let elapsedMilliseconds = 0;

let workTimeMilliseconds = 0;
let breakTimeMilliseconds = 0;

let workTimeCountdownMilliseconds = 0;

const Home = () => {
  const { clockTime, setClockTime } = useClockTime();
  // console.log(clockTime, "::::");

  const timerRef = useRef();

  /**
   * @description start regular clock on app mount
   */
  useEffect(() => {
    if (!clockTime.startTime) {
      timerRef.current = setInterval(() => {
        // console.clear();
        setClockTime((prevClockTime) => {
          return { ...prevClockTime, regularClock: new Date() };
        });
      }, 10);
    }
  }, [clockTime.startTime, setClockTime]);

  const startWorkTimeClock = () => {
    if (timerRef.current) {
      // stop regular clock timer
      clearInterval(timerRef.current);
    }

    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        startTime: prevClockTime.regularClock,
        projectedFinishTime: new Date(
          new Date()?.setHours(
            new Date()?.getHours() + prevClockTime.shiftHours
          )
        ),
        finishTime: null, // when again starting after stopping working clock
      };
    });

    /**
     * @description calculate countdown duration (current time - projectedFinishTime time)
     */
    workTimeCountdownMilliseconds = Math.abs(
      new Date() -
        new Date(
          new Date()?.setHours(new Date()?.getHours() + clockTime.shiftHours)
        )
    );

    timerRef.current = setInterval(() => {
      elapsedMilliseconds += 10;
      workTimeMilliseconds += 10;
      workTimeCountdownMilliseconds -= 10;
      const newTime = new Date();
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          regularClock: newTime,
          elapsedTime: new Date(elapsedMilliseconds),
          workTime: new Date(workTimeMilliseconds),
          workRemainingTime: new Date(workTimeCountdownMilliseconds),
        };
      });
    }, 10);
  };

  const stopWorkTimeClock = () => {
    // stop Work clock timer
    clearInterval(timerRef.current);
    timerRef.current = null; // remove the timer id

    // set final data
    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        startTime: prevClockTime.regularClock,
        lastToggleTime: prevClockTime.regularClock,
        finishTime: prevClockTime.regularClock,
      };
    });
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
    // workTimeCountdownMilliseconds = 0;

    // stop WorkClock timer
    clearInterval(timerRef.current);

    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        breakOn: true,
        lastToggleTime: prevClockTime.regularClock,
      };
    });

    timerRef.current = setInterval(() => {
      elapsedMilliseconds += 10;
      breakTimeMilliseconds += 10;
      const newTime = new Date();
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          regularClock: newTime,
          elapsedTime: new Date(elapsedMilliseconds),
          breakTime: new Date(breakTimeMilliseconds),
        };
      });
    }, 10);
  };

  const stopBreakTimeClock = () => {
    /**
     * @description calculate countdown duration (WorkClock time - target time)
     */
    workTimeCountdownMilliseconds = Math.abs(
      clockTime.projectedFinishTime - clockTime.lastToggleTime
    );

    // stop WorkClock timer
    clearInterval(timerRef.current);

    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        breakOn: false,
        lastToggleTime: prevClockTime.regularClock,
      };
    });

    timerRef.current = setInterval(() => {
      elapsedMilliseconds += 10;
      workTimeMilliseconds += 10;
      workTimeCountdownMilliseconds -= 10;
      const newTime = new Date();
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          regularClock: newTime,
          elapsedTime: new Date(elapsedMilliseconds),
          workTime: new Date(workTimeMilliseconds),
          workRemainingTime: new Date(workTimeCountdownMilliseconds),
        };
      });
    }, 10);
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
      ? `PROJECT NAME | ${
          ("0" + clockTime.breakTime?.getUTCHours()).slice(-2) +
          ":" +
          ("0" + clockTime.breakTime?.getUTCMinutes()).slice(-2) +
          ":" +
          ("0" + clockTime.breakTime?.getUTCSeconds()).slice(-2)
        }`
      : clockTime.startTime
      ? `PROJECT NAME | ${
          ("0" + clockTime.workRemainingTime?.getUTCHours()).slice(-2) +
          ":" +
          ("0" + clockTime.workRemainingTime?.getUTCMinutes()).slice(-2) +
          ":" +
          ("0" + clockTime.workRemainingTime?.getUTCSeconds()).slice(-2)
        }`
      : `CLOCK | ${clockTime.regularClock?.toLocaleTimeString()}`;

  return (
    <Box m={"20px"}>
      <Meta title={title} />
      <Stack direction={"column"} alignItems={"center"}>
        <RegularClock />

        {clockTime.workTime && (
          <>
            <ElapsedTimeClock />
            <WorkTimeClock />
            <BreakTimeClock />
            <WorkTimeCountDownClock />
          </>
        )}

        {clockTime.startTime && !clockTime.breakOn && <></>}

        <br />
        <Stack direction={"row"} width={"30%"} justifyContent={"space-around"}>
          <Button
            onClick={toggleWorkTimeClock}
            variant={!clockTime.startTime ? "contained" : "outlined"}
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
      </Stack>
    </Box>
  );
};
export default Home;
