import {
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
} from "@mui/material";
import { useEffect, useState } from "react";
import { generateClockData } from "../../utils/clock";
import { decryptData } from "../../utils/crypto";
import Meta from "../../components/Meta";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";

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
  return allData;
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
      breaksLog: breaks,
      log: toggleRecords,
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
    id: "arrival",
    label: "ARRIVAL",
    minWidth: 170,
    align: "right",
    format: (value) => new Date(value).toLocaleTimeString(),
  },
  {
    id: "overtime",
    label: "OVERTIME",
    minWidth: 170,
    align: "right",
    format: (value) => generateClockData(new Date(value)),
  },
  {
    id: "breaksLog",
    label: "BREAKS LOG",
    minWidth: 170,
    align: "right",
  },
  {
    id: "log",
    label: "LOG",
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

const LogHistory = () => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [rows, setRows] = useState(prepareData(selectedYear, selectedMonth));

  useEffect(() => {
    setRows(prepareData(selectedYear, selectedMonth));
  }, [selectedMonth, selectedYear]);

  return (
    <>
      <Meta title={"Log History"} />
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
                              onClick={() => console.log("clicked", column.id)}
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
