import { Box, Button, Stack } from "@mui/material";

import useClockTime from "../../hooks/useClockTime";
import RegularClock from "./components/RegularClock";
import Meta from "../../components/Meta";
import Clock from "./components/Clock";
import ShiftEndTime from "./components/ShiftEndTime";
import { generateClockData } from "../../utils/clock";
import { decryptData } from "../../utils/crypto";
import { useMemo, useState } from "react";

const Home = () => {
  const { clockTime } = useClockTime();

  const [currentProjectData, setCurrentProjectData] = useState(
    decryptData(`projects`)?.projects.find(
      (project) => project.id === decryptData(`projects`)?.current
    )
  );

  const projectName = useMemo(() => {
    return currentProjectData?.projectName;
  }, [currentProjectData]);

  const title =
    clockTime.startTime && clockTime.breakOn
      ? `${projectName} | BREAK | ${generateClockData(clockTime?.breakTime)}`
      : clockTime.startTime && !clockTime.overTime
      ? `${projectName} | ${generateClockData(clockTime?.workRemainingTime)}`
      : clockTime.overTime
      ? `${projectName} | OVERTIME | ${generateClockData(clockTime?.overTime)}`
      : `CLOCK | ${clockTime.regularClock?.toLocaleTimeString()}`;

  return (
    <>
      <Meta title={title} />
      <Box m={"20px"}>
        <Stack direction={"column"} alignItems={"center"}>
          <RegularClock />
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
          {clockTime.startTime && !clockTime.breakOn && <ShiftEndTime />}
          {clockTime.overTime && <Clock title={"Overtime"} type={"overTime"} />}
          <br />
          <Stack
            direction={"row"}
            width={"30%"}
            justifyContent={"space-around"}
          >
            <Button
              onClick={clockTime.toggleWorkTimeClock}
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
              onClick={clockTime.toggleBreakTimeClock}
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
        </Stack>
      </Box>
    </>
  );
};
export default Home;
