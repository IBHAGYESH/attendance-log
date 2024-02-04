import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRoutes } from "react-router-dom";
import { clearInterval, setInterval } from "worker-timers";
import { v4 as uuidv4 } from "uuid";
import publicRoutes from "./routes/publicRoutes";
import { encryptData, decryptData } from "./utils/crypto";
import useClockTime from "./hooks/useClockTime";
import { calculateDataDifference } from "./utils/clock";
import {
  Box,
  Button,
  Modal,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { style } from "./utils";

let elapsedMilliseconds = 0;

let workTimeMilliseconds = 0;
let breakTimeMilliseconds = 0;
let lastBreakTimeMilliseconds = 0;

let workTimeCountdownMilliseconds = 0;

let overTimeMilliseconds = 0;

const validationSchema = yup.object({
  projectName: yup
    .string()
    .lowercase()
    .trim()
    .required("Project Name is required"),
  projectHours: yup.number().required("Project Hours are required"),
  projectBreakMinutes: yup.number().required("Project Break minutes required"),
});

function App() {
  const { clockTime, setClockTime } = useClockTime();
  // console.log(clockTime, "::::");

  /**
   * migrate script
   */
  useEffect(() => {
    const data = decryptData(`projects`);
    if (data && typeof data?.current !== "string") {
      console.log(data, "migrating the old data into new data", {
        projects: data?.projects,
        current: data?.projects[0]?.id,
      });
      encryptData(`projects`, {
        projects: data?.projects,
        current: data?.projects[0]?.id,
      });
    }
  }, []);

  const [openModal, setOpenModal] = useState(false);

  const [currentProjectData, setCurrentProjectData] = useState(
    decryptData(`projects`)?.projects.find(
      (project) => project.id === decryptData(`projects`)?.current
    )
  );

  const storageKey = useMemo(() => {
    return `x-app-ct-${
      currentProjectData?.id
    }-${new Date().toLocaleDateString()}`;
  }, [currentProjectData]);

  const timerRef = useRef();
  const powerOffTimerRef = useRef();

  const saveLocalData = useCallback((data) => {
    encryptData(data.localStorageKey, data);
  }, []);

  const getLocalData = useMemo(() => {
    // prevent saving data if there is no toggle activity yet
    if (clockTime.lastToggleTime) {
      // console.log("saving local data", clockTime);
      return saveLocalData(clockTime);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockTime.lastToggleTime, clockTime.overTimeOn]);

  let last = new Date().getTime();

  powerOffTimerRef.current = setInterval(function () {
    const current = new Date().getTime();
    if (current - last > 3000 && clockTime.startTime) {
      console.warn("power was suspended");
      // just reload the page to sync data
      if (powerOffTimerRef.current) {
        clearInterval(powerOffTimerRef.current);
        window.location.reload();
      }

      // TODO: fix the infinite setinterval bug that blocks the main thread (occurs when app activates after going into sleep mode)

      //   const data = decryptData(storageKey);
      //   const recapeData = calculateDataDifference(data);

      //   elapsedMilliseconds = recapeData.elapsedMilliseconds;

      //   workTimeMilliseconds = recapeData.workTimeMilliseconds;
      //   breakTimeMilliseconds = recapeData.breakTimeMilliseconds;
      //   lastBreakTimeMilliseconds = recapeData.lastBreakTimeMilliseconds;

      //   workTimeCountdownMilliseconds = recapeData.workTimeCountdownMilliseconds;

      //   overTimeMilliseconds = recapeData.overTimeMilliseconds;

      //   if (timerRef.current) {
      //     // stop regular clock timer
      //     // console.log("stopping regular clock timer - useEffect");
      //     clearInterval(timerRef.current);
      //   }
      //   // start all the timers
      //   if (clockTime.breakOn) {
      //     // console.log("starting break clock - power cut recovery");
      //     timerRef.current = setInterval(() => {
      //       elapsedMilliseconds += 1000;
      //       breakTimeMilliseconds += 1000;
      //       lastBreakTimeMilliseconds += 1000;
      //       const newTime = new Date();
      //       setClockTime((prevClockTime) => {
      //         return {
      //           /**
      //            * break resume Flow
      //            */
      //           ...prevClockTime,
      //           regularClock: newTime,
      //           elapsedTime: new Date(elapsedMilliseconds),
      //           elapsedMilliseconds: elapsedMilliseconds,
      //           breakTime: new Date(breakTimeMilliseconds),
      //           breakTimeMilliseconds: breakTimeMilliseconds,
      //           lastBreakTimeMilliseconds: lastBreakTimeMilliseconds,
      //         };
      //       });
      //     }, 1 * 1000);
      //   } else {
      //     if (!clockTime.finishTime) {
      //       if (clockTime.overTimeOn) {
      //         // console.log(
      //         //   "starting work clock with overtime - power cut recovery"
      //         // );
      //         workTimeCountdownMilliseconds = 0;
      //         timerRef.current = setInterval(() => {
      //           elapsedMilliseconds += 1000;
      //           workTimeMilliseconds += 1000;
      //           overTimeMilliseconds += 1000;
      //           const newTime = new Date();
      //           setClockTime((prevClockTime) => {
      //             return {
      //               /**
      //                * startWorkTimeClock Flow
      //                */
      //               ...prevClockTime,
      //               regularClock: newTime,
      //               elapsedTime: new Date(elapsedMilliseconds),
      //               elapsedMilliseconds: elapsedMilliseconds,
      //               workTime: new Date(workTimeMilliseconds),
      //               workTimeMilliseconds: workTimeMilliseconds,
      //               overTime: new Date(overTimeMilliseconds),
      //               overTimeMilliseconds: overTimeMilliseconds,
      //               workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
      //             };
      //           });
      //         }, 1 * 1000);
      //       } else {
      //         // console.log("starting work clock - power cut recovery");
      //         timerRef.current = setInterval(() => {
      //           elapsedMilliseconds += 1000;
      //           workTimeMilliseconds += 1000;
      //           workTimeCountdownMilliseconds -= 1000;
      //           const newTime = new Date();
      //           setClockTime((prevClockTime) => {
      //             return {
      //               /**
      //                * startWorkTimeClock Flow
      //                */
      //               ...prevClockTime,
      //               regularClock: newTime,
      //               elapsedTime: new Date(elapsedMilliseconds),
      //               elapsedMilliseconds: elapsedMilliseconds,
      //               workTime: new Date(workTimeMilliseconds),
      //               workTimeMilliseconds: workTimeMilliseconds,
      //               workRemainingTime: new Date(workTimeCountdownMilliseconds),
      //               workTimeCountdownMilliseconds: workTimeCountdownMilliseconds,
      //             };
      //           });
      //         }, 1 * 1000);
      //       }
      //     }
      //   }
    }
    last = current;
  }, 1 * 1000);

  useEffect(() => {
    // register a new project if there is no project to begin with
    if (!decryptData(`projects`)) {
      setOpenModal(true);
    } else {
      // set the current project as local storage key
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          localStorageKey: storageKey,
          shiftMinutes: currentProjectData?.projectHours,
        };
      });
    }
  }, [currentProjectData, setClockTime, storageKey]);

  /**
   * @description For loading data from db and syncing with current time
   */
  useEffect(() => {
    // extract user data from token stored in local storage and set the auth context
    if (decryptData(storageKey)) {
      const data = decryptData(storageKey);
      // console.log("loaded local data", data);
      const recapeData = calculateDataDifference(data);

      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          /**
           *
           */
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
          /**
           *
           */
          lastToggleTime: data.lastToggleTime
            ? new Date(data.lastToggleTime)
            : null,
          toggleRecords: data.toggleRecords,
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
          overTimeOn: data.overTimeOn,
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
          if (data.overTimeOn) {
            // console.log("starting work clock with overtime - useEffect");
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
            // console.log("starting work clock - useEffect");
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
  }, [setClockTime, storageKey]);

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
      // console.log("starting overtime clock - useEffect ");
      workTimeCountdownMilliseconds = 0;
      setClockTime((prevClockTime) => {
        return {
          ...prevClockTime,
          overTimeOn: true,
          workTimeCountdownMilliseconds: 0,
        };
      });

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

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        // clearing the timers before unmounting the component
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startWorkTimeClock = useCallback(() => {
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
      if (prevClockTime.overTimeOn) {
        // set the old projected finish time if already on overtime when clock is again started
        projectedFinishTime = prevClockTime.projectedFinishTime;
      } else {
        if (prevClockTime.finishTime) {
          //TODO: calculate the new projected score if work clock was stopped before
          // add the break time
          // add the work time
          projectedFinishTime = new Date(
            new Date()?.setMinutes(
              new Date()?.getMinutes() +
                prevClockTime.shiftMinutes -
                (prevClockTime.breakTimeMilliseconds / 1000 +
                  prevClockTime.workTimeMilliseconds / 1000)
            )
          );
        } else {
          // set projected time for first time clock start
          projectedFinishTime = new Date(
            new Date()?.setMinutes(
              new Date()?.getMinutes() + prevClockTime.shiftMinutes
            )
          );
        }
      }
      return {
        ...prevClockTime,
        startTime: prevClockTime.regularClock,
        projectedFinishTime: projectedFinishTime,
        workTimeCountdownMilliseconds: clockTime.overTimeOn
          ? 0
          : workTimeCountdownMilliseconds,
        lastToggleTime: prevClockTime.regularClock,
        toggleRecords: [
          ...prevClockTime.toggleRecords,
          {
            record: prevClockTime.regularClock,
            type: "WORK START",
          },
        ],
        finishTime: null, // when again starting after stopping working clock
      };
    });

    if (clockTime.overTimeOn) {
      // console.log("starting overtime clock");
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
  }, [
    clockTime.overTimeOn,
    clockTime.shiftMinutes,
    clockTime.startTime,
    setClockTime,
  ]);

  const stopWorkTimeClock = useCallback(() => {
    // stop Work clock timer
    // console.log("stopping work clock timer");
    clearInterval(timerRef.current);

    // set final data
    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        lastToggleTime: prevClockTime.regularClock,
        toggleRecords: [
          ...prevClockTime.toggleRecords,
          {
            record: prevClockTime.regularClock,
            type: "WORK STOP",
          },
        ],
        finishTime: prevClockTime.regularClock,
      };
    });

    // console.log("starting regular clock");
    timerRef.current = setInterval(() => {
      setClockTime((prevClockTime) => {
        return { ...prevClockTime, regularClock: new Date() };
      });
    }, 1 * 1000);
  }, [setClockTime]);

  /**
   * @description toggle break clock timer setup WorkClock timer and start new Timer that handles all timers
   */
  const toggleWorkTimeClock = useCallback(() => {
    if (!clockTime.startTime || (clockTime.startTime && clockTime.finishTime)) {
      startWorkTimeClock();
    } else {
      stopWorkTimeClock();
    }
  }, [
    clockTime.finishTime,
    clockTime.startTime,
    startWorkTimeClock,
    stopWorkTimeClock,
  ]);

  const startBreakTimeClock = useCallback(() => {
    // stop WorkClock timer
    // console.log("stopping work clock timer");
    clearInterval(timerRef.current);

    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        breakOn: true,
        lastToggleTime: prevClockTime.regularClock,
        toggleRecords: [
          ...prevClockTime.toggleRecords,
          {
            record: prevClockTime.regularClock,
            type: "BREAK START",
          },
        ],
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
  }, [setClockTime]);

  const stopBreakTimeClock = useCallback(() => {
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
        toggleRecords: [
          ...prevClockTime.toggleRecords,
          {
            record: prevClockTime.regularClock,
            type: "BREAK STOP",
          },
        ],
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
      // console.log("starting work clock with overtime");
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
  }, [
    clockTime.lastToggleTime,
    clockTime.overTime,
    clockTime.projectedFinishTime,
    setClockTime,
  ]);

  /**
   * @description toggle work clock timer setup BreakTimeClock timer and start new Timer that handles all timers
   */
  const toggleBreakTimeClock = useCallback(() => {
    if (!clockTime.breakOn) {
      startBreakTimeClock();
    } else {
      stopBreakTimeClock();
    }
  }, [clockTime.breakOn, startBreakTimeClock, stopBreakTimeClock]);

  useEffect(() => {
    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        toggleWorkTimeClock: toggleWorkTimeClock,
        toggleBreakTimeClock: toggleBreakTimeClock,
      };
    });
  }, [setClockTime, toggleBreakTimeClock, toggleWorkTimeClock]);

  //project modal

  const {
    handleSubmit,
    register,
    formState: { errors },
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
    const id = uuidv4();
    const newData = { ...data, id };

    encryptData(`projects`, {
      projects: [newData],
      current: id,
    });

    setOpenModal(false);
    setClockTime((prevClockTime) => {
      return {
        ...prevClockTime,
        localStorageKey: `x-app-ct-${id}-${new Date().toLocaleDateString()}`,
      };
    });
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
          ADD PROJECT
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
            Add Project
          </Button>
        </Stack>
      </Box>
    );
  };

  const routesData = useRoutes(publicRoutes);
  return (
    <>
      {" "}
      <Modal
        open={openModal}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        {renderModal()}
      </Modal>
      {routesData}
    </>
  );
}

export default App;
