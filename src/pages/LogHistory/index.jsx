import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import Modal from "@mui/material/Modal";
import CallMadeIcon from "@mui/icons-material/CallMade";
import CallReceivedIcon from "@mui/icons-material/CallReceived";

import { generateClockData } from "../../utils/clock";
import Meta from "../../components/Meta";
import { prepareData } from "../../utils/storage";
import { months, convertToArrays } from "../../utils";
import useClockTime from "../../hooks/useClockTime";
import { encryptData, decryptData } from "../../utils/crypto";
import { style } from "../../utils";

const columns = [
  {
    id: "date",
    label: "DATE",
    minWidth: 170,
    format: (value) => new Date(value).toDateString(),
  },
  {
    id: "effectiveHours",
    label: "EFFECTIVE HOURS",
    align: "right",
    minWidth: 170,
    format: (value) => generateClockData(new Date(value)),
  },
  {
    id: "grossHours",
    label: "GROSS HOURS",
    minWidth: 170,
    align: "right",
    format: (value) => generateClockData(new Date(value)),
  },
  {
    id: "breakHours",
    label: "BREAK HOURS",
    minWidth: 170,
    align: "right",
    format: (value) => generateClockData(new Date(value)),
  },
  {
    id: "overtime",
    label: "OVERTIME",
    minWidth: 170,
    align: "right",
    format: (value) => generateClockData(new Date(value)),
  },
  {
    id: "arrival",
    label: "ARRIVAL",
    minWidth: 170,
    align: "right",
    format: (value) => new Date(value).toLocaleTimeString(),
  },
  {
    id: "breaksLogs",
    label: "BREAKS LOGS",
    minWidth: 170,
    align: "right",
  },
  {
    id: "logs",
    label: "LOGS",
    minWidth: 170,
    align: "right",
  },
];

const LogHistory = () => {
  // const { clockTime } = useClockTime();

  const [selectedProject, setSelectedProject] = useState(
    decryptData(`projects`)?.projects.find(
      (project) => project.id === decryptData(`projects`).current
    ).id
  );
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  // const [rows, setRows] = useState(
  //   prepareData(selectedProject, selectedYear, selectedMonth)
  // );

  const rows = useMemo(() => {
    return prepareData(selectedProject, selectedYear, selectedMonth);
  }, [selectedProject, selectedYear, selectedMonth]);

  const [dayData, setDayData] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const [modalType, setModalType] = useState(null);

  // const saveLocalData = useCallback((data) => {
  //   encryptData(data.localStorageKey, data);
  // }, []);

  // useEffect(() => {
  //   if (clockTime.startTime) {
  //     saveLocalData(clockTime);
  //   }
  // }, [clockTime, selectedProject, selectedMonth, selectedYear, saveLocalData]);

  const renderModal = () => {
    switch (modalType) {
      case "logs":
        const logs = convertToArrays(dayData?.logs);
        return (
          <Box sx={style}>
            <Typography id="modal-modal-title" variant="h6" component="h2">
              LOGS
            </Typography>
            <Typography id="modal-modal-description">
              {new Date(dayData.date).toDateString()}
            </Typography>
            <br />
            {logs.map((logsPair, index) => {
              return (
                <Stack
                  direction={"row"}
                  justifyContent={"space-between"}
                  key={index}
                >
                  {logsPair.map((toggleRecord, index) => {
                    if (index === 0) {
                      return (
                        <Box key={toggleRecord.record}>
                          <CallReceivedIcon color="success" />
                          {new Date(
                            toggleRecord.record
                          ).toLocaleTimeString()}{" "}
                          <Typography variant="overline" gutterBottom>
                            {toggleRecord.type}
                          </Typography>
                        </Box>
                      );
                    } else {
                      return (
                        <Box key={toggleRecord.record}>
                          <CallMadeIcon color="error" />
                          {new Date(
                            toggleRecord.record
                          ).toLocaleTimeString()}{" "}
                          <Typography variant="overline" gutterBottom>
                            {toggleRecord.type}
                          </Typography>
                        </Box>
                      );
                    }
                  })}
                </Stack>
              );
            })}
          </Box>
        );
      case "breaksLogs":
        return (
          <Box sx={style}>
            <Typography id="modal-modal-title" variant="h6" component="h2">
              BREAK LOGS
            </Typography>
            <Typography id="modal-modal-description">
              {new Date(dayData.date).toDateString()}
            </Typography>
            <br />
            {dayData?.breaksLogs.map((breakRecord, index) => {
              return (
                <Stack
                  direction={"row"}
                  justifyContent={"space-between"}
                  key={`${breakRecord.from}-${breakRecord.to}`}
                >
                  <Box>
                    <CallMadeIcon color="error" />
                    {new Date(breakRecord.from).toLocaleTimeString()}{" "}
                    <Typography variant="overline" gutterBottom>
                      BREAK START
                    </Typography>
                  </Box>
                  <Box>
                    <CallReceivedIcon color="success" />
                    {new Date(breakRecord.to).toLocaleTimeString()}{" "}
                    <Typography variant="overline" gutterBottom>
                      BREAK STOP
                    </Typography>
                  </Box>
                </Stack>
              );
            })}
          </Box>
        );
      default:
        return (
          <Box sx={style}>
            <Typography id="modal-modal-title" variant="h6" component="h2">
              ...
            </Typography>
          </Box>
        );
    }
  };

  return (
    <>
      <Meta title={"Log History"} />
      <Modal
        open={openModal}
        onClose={() => {
          setDayData(null);
          setOpenModal(false);
          setModalType(null);
        }}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        {renderModal()}
      </Modal>
      <Stack direction={"row"}>
        <FormControl fullWidth>
          <InputLabel id="demo-simple-select-label2">PROJECT</InputLabel>
          <Select
            labelId="demo-simple-select-label2"
            label="PROJECT"
            value={selectedProject}
            defaultValue={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
          >
            {decryptData(`projects`)?.projects.map((project) => (
              <MenuItem value={project.id} key={project.id}>
                {project.projectName}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl fullWidth>
          <InputLabel id="demo-simple-select-label">YEAR</InputLabel>
          <Select
            labelId="demo-simple-select-label"
            label="YEAR"
            value={selectedYear}
            defaultValue={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
          >
            <MenuItem value={2024}>2024</MenuItem>
          </Select>
        </FormControl>
        <FormControl fullWidth>
          <InputLabel id="demo-simple-select-label2">MONTH</InputLabel>
          <Select
            labelId="demo-simple-select-label2"
            label="MONTH"
            value={selectedMonth}
            defaultValue={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            {months.map((month) => (
              <MenuItem value={month.number} key={month.number}>
                {month.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>
      <TableContainer>
        <Table stickyHeader aria-label="sticky table">
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  align={column.align}
                  style={{ minWidth: column.minWidth }}
                >
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              return (
                <TableRow hover role="checkbox" tabIndex={-1} key={row.date}>
                  {columns.map((column) => {
                    const value = row[column.id];
                    return (
                      <TableCell key={column.id} align={column.align}>
                        {column.format ? (
                          column.format(value)
                        ) : (
                          <MoreHorizIcon
                            sx={{
                              "&:hover": {
                                cursor: "pointer",
                              },
                            }}
                            onClick={() => {
                              setDayData(row);
                              setOpenModal(true);
                              setModalType(column.id);
                            }}
                          />
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
};

export default LogHistory;
