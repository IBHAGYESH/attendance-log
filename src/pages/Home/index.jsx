import { Box, Button, Stack } from "@mui/material";
import RegularClock from "./components/RegularClock";
import WorkTimeClock from "./components/WorkTimeClock";
import BreakTimeClock from "./components/BreakTimeClock";
import useClockTime from "../../hooks/useClockTime";
import Meta from "./components/Meta";
import { useEffect, useMemo, useRef } from "react";
import {
  clearInterval,
  clearTimeout,
  setInterval,
  setTimeout,
} from "worker-timers";
import WorkTimeCountDownClock from "./components/WorkTimeCountDownClock";

let stopwatchMilliseconds = 0;
let countdownMilliseconds = 0;

const Home = () => {
  const { clockTime, setClockTime } = useClockTime();
  // console.log(clockTime, "::::");

  const visibleTodos = useMemo(() => true, []);
  const regularTimeClockTimer = useRef();
  const workTimeClockTimer = useRef();
  const countdown = useRef();

  /**
   * @description start regular clock on app mount
   */
  useEffect(() => {
    if (!clockTime.startTime) {
      regularTimeClockTimer.current = setInterval(() => {
        // console.clear();
        setClockTime((prevClockTime) => {
          return { ...prevClockTime, regularClock: new Date() };
        });
      }, 1 * 1000);
    }
  }, [clockTime.startTime, setClockTime]);

  /**
   * @description Stop regular clock timer setup WorkClock timer and start new Timer that handles all timers
   */
  const startWorkTimeClock = () => {
    // stop regular clock timer
    clearInterval(regularTimeClockTimer.current);

    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        startTime: clockTime.regularClock,
        projectedFinishTime: new Date(
          new Date()?.setHours(new Date()?.getHours() + clockTime.shiftHours)
        ),
      };
    });

    /**
     * @description calculate countdown duration (current time - target time)
     */
    countdownMilliseconds = Math.abs(
      new Date() -
        new Date(
          new Date()?.setHours(new Date()?.getHours() + clockTime.shiftHours)
        )
    );

    regularTimeClockTimer.current = setInterval(() => {
      stopwatchMilliseconds += 10;
      countdownMilliseconds -= 10;
      const newTime = new Date();
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          regularClock: newTime,
          workTime: new Date(stopwatchMilliseconds),
          workRemainingTime: new Date(countdownMilliseconds),
        };
      });
    }, 10);
  };

  const title = clockTime.workRemainingTime
    ? `PROJECT NAME | ${
        ("0" + clockTime.workRemainingTime?.getUTCHours()).slice(-2) +
        ":" +
        ("0" + clockTime.workRemainingTime?.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + clockTime.workRemainingTime?.getUTCSeconds()).slice(-2)
      }`
    : `PROJECT NAME | ${clockTime.regularClock?.toLocaleTimeString()}`;

  return (
    <Box m={"20px"}>
      <Meta title={title} />
      <Stack direction={"column"} alignItems={"center"}>
        <RegularClock />
        <WorkTimeClock />
        <WorkTimeCountDownClock />
        <BreakTimeClock />
        <br />
        <Stack direction={"row"} width={"30%"} justifyContent={"space-around"}>
          <Button
            onClick={startWorkTimeClock}
            variant={!clockTime.breakOn ? "contained" : "outlined"}
            disabled={false}
          >
            {false ? "stop" : "start"}
          </Button>
          <Button
            // onClick={startStopTimer}
            variant={!clockTime.breakOn ? "contained" : "outlined"}
            disabled={!clockTime.startTime}
          >
            {true ? "break start" : "break stop"}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
};
export default Home;
