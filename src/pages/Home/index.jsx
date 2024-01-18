import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Modal,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import useClockTime from "../../hooks/useClockTime";
import RegularClock from "./components/RegularClock";
import Meta from "../../components/Meta";
import Clock from "./components/Clock";
import ShiftEndTime from "./components/ShiftEndTime";
import { generateClockData } from "../../utils/clock";
import { decryptData, encryptData } from "../../utils/crypto";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

const projectName = decryptData(`projects`)?.current?.projectName;
const projectId = decryptData(`projects`)?.current?.id;

console.log(projectName, "<<<");

const validationSchema = yup.object({
  projectName: yup.string().lowercase().trim().required("Email is required"),
  projectHours: yup.number().required("Email is required"),
});

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: 500,
  bgcolor: "background.paper",
  border: "2px solid #fff",
  boxShadow: 24,
  p: 4,
};

const storageKey = `x-app-ct-${projectId}-${new Date().toLocaleDateString()}`;

const Home = () => {
  const { clockTime } = useClockTime();

  const [openModal, setOpenModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(projectName);

  const title =
    clockTime.startTime && clockTime.breakOn
      ? `${projectName} | BREAK | ${generateClockData(clockTime?.breakTime)}`
      : clockTime.startTime && !clockTime.overTime
      ? `${projectName} | ${generateClockData(clockTime?.workRemainingTime)}`
      : clockTime.overTime
      ? `${projectName} | OVERTIME | ${generateClockData(clockTime?.overTime)}`
      : `CLOCK | ${clockTime.regularClock?.toLocaleTimeString()}`;

  const {
    handleSubmit,
    register,
    formState: { errors },
    setValue,
  } = useForm({
    defaultValues: {
      projectName: "",
      projectHours: "",
    },
    resolver: yupResolver(validationSchema),
    mode: "onChange",
  });

  useEffect(() => {
    setValue("projectName", projectName);
    setValue("projectHours", decryptData(`projects`)?.current?.projectHours);
  }, [setValue]);

  const onSubmit = (data) => {
    data.id = decryptData(`projects`)?.current?.id;
    encryptData(`projects`, {
      projects: [data],
      current: data,
    });
    setOpenModal(false);
    // setClockTime((prevClockTime) => {
    //   return {
    //     ...prevClockTime,
    //     localStorageKey: storageKey,
    //   };
    // });
  };

  const renderModal = () => {
    return (
      <Box sx={style} component="form" onSubmit={handleSubmit(onSubmit)}>
        <Typography
          id="modal-modal-title"
          variant="h6"
          component="h2"
          width={"fit-content"}
          margin={"auto"}
        >
          EDIT PROJECT
        </Typography>
        <br />
        <Stack>
          <TextField
            error={errors.projectName?.message}
            id="outlined-basic"
            label="Project Name"
            variant="outlined"
            helperText="Project Name is required!"
            {...register("projectName")}
          />
          <br />
          <TextField
            error={errors.projectHours?.message}
            id="outlined-basic"
            label="Project Hours (Minutes)"
            type="number"
            variant="outlined"
            helperText="Project hours are required!"
            {...register("projectHours")}
          />
          <br />
          <Button
            disableRipple
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
          >
            Add Project
          </Button>
        </Stack>
      </Box>
    );
  };

  return (
    <>
      <Meta title={title} />
      <Modal
        open={openModal}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        {renderModal()}
      </Modal>
      <Box m={"20px"}>
        <Stack direction={"column"} alignItems={"center"}>
          <RegularClock />
          <br />
          {/* <FormControl
            sx={{ display: "flex", flexDirection: "row", width: "25%" }}
          >
            <InputLabel id="demo-simple-select-label">PROJECT</InputLabel>
            <Select
              // disabled
              fullWidth
              size="small"
              labelId="demo-simple-select-label"
              label="YEAR"
              value={selectedProject}
              defaultValue={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
            >
              <MenuItem value={projectId}>{projectName}</MenuItem>
            </Select>
            <Button
              disableRipple
              type="submit"
              variant="contained"
              size="small"
            >
              Edit Project
            </Button>
          </FormControl>
          <br /> */}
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
    </>
  );
};
export default Home;
