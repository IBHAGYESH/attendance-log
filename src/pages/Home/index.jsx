import { Box, Button, Stack } from "@mui/material";
import RegularClock from "./components/RegularClock";
import WorkTimeClock from "./components/WorkTimeClock";
import BreakTimeClock from "./components/BreakTimeClock";
import useClockTime from "../../hooks/useClockTime";
import Meta from "./components/Meta";
import { useEffect } from "react";

const Home = () => {
  const { clockTime, setClockTime } = useClockTime();
  console.log(clockTime, "::::");

  useEffect(() => {
    if (clockTime.startTime) {
      setInterval(() => {
        setClockTime((prevClockTime) => {
          return { ...prevClockTime, regularClock: clockTime.regularClock };
        });
      }, 1 * 1000);
    }
  }, [clockTime, setClockTime]);

  const startWorkTimeClock = () => {
    setClockTime({
      startTime: clockTime.regularClock,
      projectedFinishTime: new Date(
        clockTime.regularClock?.setHours(
          clockTime.regularClock?.getHours() + 8.5
        )
      ),
      workTime: clockTime.regularClock,
    });
  };

  return (
    <Box m={"20px"}>
      <Meta title={`${clockTime.regularClock}`} />
      <Stack direction={"column"} alignItems={"center"}>
        <RegularClock />
        <WorkTimeClock />
        <BreakTimeClock />
        <br />
        <Stack direction={"row"} width={"30%"} justifyContent={"space-around"}>
          <Button
            onClick={startWorkTimeClock}
            variant={true ? "contained" : "outlined"}
            disabled={false}
          >
            {false ? "stop" : "start"}
          </Button>
          <Button
            // onClick={startStopTimer}
            variant={true ? "contained" : "outlined"}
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
