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
import { useEffect, useState } from "react";
import { generateClockData } from "../../utils/clock";
import { decryptData } from "../../utils/crypto";
import Meta from "../../components/Meta";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import Modal from "@mui/material/Modal";
import CallMadeIcon from "@mui/icons-material/CallMade";
import CallReceivedIcon from "@mui/icons-material/CallReceived";

const fetchDataFromLocalStorage = (year, month) => {
  // Get the number of days in the selected month
  const lastDay = new Date(year, month, 0).getDate();

  // Initialize an array to store data for each day
  const allData = [];

  // Loop through all days in the month
  for (let day = 1; day <= lastDay; day++) {
    const key = `x-app-ct-${new Date(
      `${year}-${month}-${day}`
    ).toLocaleDateString()}`;

    // Retrieve data from localStorage using the key
    const dayData = decryptData(key);
    if (dayData) {
      // Process the dayData as needed
      // Here you may want to push dayData to an array or perform other actions

      allData.push({ day, data: dayData });
    }
  }
  //   console.log("All data for selected year and month:", allData);
  return allData.reverse();
};

const prepareData = (year, month) => {
  const daysData = fetchDataFromLocalStorage(year, month);
  const data = [];
  for (let day of daysData) {
    const {
      data: {
        date,
        workTime,
        elapsedTime,
        breakTime,
        startTime,
        overTime,
        breaks,
        toggleRecords,
      },
    } = day;
    const dayData = {
      date: date,
      effectiveHours: workTime,
      grossHours: elapsedTime,
      breakHours: breakTime,
      arrival: startTime,
      overtime: overTime,
      breaksLogs: breaks,
      logs: toggleRecords,
    };
    data.push(dayData);
  }
  return data;
};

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

const months = Array.from({ length: (12 - 1) / 1 + 1 }, (_, i) => {
  const monthNumber = 1 + i * 1;
  const monthName = new Date(2022, monthNumber - 1, 1).toLocaleString(
    "default",
    { month: "long" }
  );
  return { number: monthNumber, name: monthName };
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

function convertToArrays(arr) {
  const result = [];

  for (let i = 0; i < arr.length; i += 2) {
    if (i + 1 < arr.length) {
      result.push([arr[i], arr[i + 1]]);
    } else {
      result.push([arr[i]]);
    }
  }

  return result;
}

const LogHistory = () => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [rows, setRows] = useState(prepareData(selectedYear, selectedMonth));
  const [dayData, setDayData] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const [modalType, setModalType] = useState(null);

  useEffect(() => {
    setRows(prepareData(selectedYear, selectedMonth));
  }, [selectedMonth, selectedYear]);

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
      <Stack marginTop={"1%"}>
        <Stack
          direction={"row"}
          justifyContent={"space-between"}
          width={"100%"}
        >
          <FormControl sx={{ width: "100%" }}>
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
          <FormControl sx={{ width: "100%" }}>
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
      </Stack>
    </>
  );
};

export default LogHistory;
