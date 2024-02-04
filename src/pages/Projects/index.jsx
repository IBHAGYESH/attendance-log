import {
  Box,
  Button,
  Modal,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Meta from "../../components/Meta";
import { useEffect, useMemo, useState } from "react";
import * as yup from "yup";
import { v4 as uuidv4 } from "uuid";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { decryptData, encryptData } from "../../utils/crypto";
import { style } from "../../utils";
import { useNavigate } from "react-router-dom";
import useClockTime from "../../hooks/useClockTime";

const validationSchema = yup.object({
  projectName: yup
    .string()
    .lowercase()
    .trim()
    .required("Project Name is required"),
  projectHours: yup.number().required("Project Hours are required"),
  projectBreakMinutes: yup.number().required("Project Break minutes required"),
});

const Projects = () => {
  const { clockTime } = useClockTime();
  const navigate = useNavigate();
  const [openModal, setOpenModal] = useState(true);

  const [currentProjectData, setCurrentProjectData] = useState(
    decryptData(`projects`)?.projects.find(
      (project) => project.id === decryptData(`projects`)?.current
    )
  );

  const projectName = useMemo(() => {
    return currentProjectData?.projectName;
  }, [currentProjectData]);

  const {
    handleSubmit,
    register,
    formState: { errors },
    setValue,
  } = useForm({
    defaultValues: {
      projectName: "",
      projectHours: 0,
      projectBreakMinutes: 0,
    },
    resolver: yupResolver(validationSchema),
    mode: "onChange",
  });

  const onSubmit = (data) => {
    //TODO: add the logic to dynamically edit the projects
    const newData = { ...data, id: currentProjectData?.id };
    encryptData(`projects`, {
      projects: [newData],
      current: currentProjectData?.id,
    });
    setOpenModal(false);
    navigate("/");
    window.location.reload();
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
            label="Project Hours (in Minutes) Ex. 8Hrs -> 480 Minutes"
            type="number"
            variant="outlined"
            helperText="Project hours are required!"
            {...register("projectHours")}
          />
          <br />
          <TextField
            error={errors.projectBreakMinutes?.message}
            id="outlined-basic"
            label="Project Break Minutes"
            type="number"
            variant="outlined"
            helperText="Project break minutes are required!"
            {...register("projectBreakMinutes")}
          />
          <br />
          <Button
            disableRipple
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
          >
            Edit Project
          </Button>
        </Stack>
      </Box>
    );
  };

  /**
   * navigate back to home if current project is in use
   */
  useEffect(() => {
    if (clockTime.startTime) {
      setOpenModal(false);
      navigate("/");
    }
    if (!clockTime.startTime && !openModal) {
      navigate("/");
    }
  }, [clockTime.startTime, openModal, navigate]);

  useEffect(() => {
    setValue("projectName", projectName);
    setValue("projectHours", currentProjectData?.projectHours);
    setValue(
      "projectBreakMinutes",
      currentProjectData?.projectBreakMinutes
        ? currentProjectData?.projectBreakMinutes
        : 0
    );
  }, [
    currentProjectData?.projectBreakMinutes,
    currentProjectData?.projectHours,
    projectName,
    setValue,
  ]);

  return (
    <>
      <Meta title={"Projects"} />
      <Modal
        open={openModal}
        onClose={() => {
          setOpenModal(false);
        }}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        {renderModal()}
      </Modal>
    </>
  );
};
export default Projects;
