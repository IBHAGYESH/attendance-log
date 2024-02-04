import { decryptData } from "../utils/crypto";

const fetchDataFromLocalStorage = (project, year, month) => {
  // Get the number of days in the selected month
  const lastDay = new Date(year, month, 0).getDate();

  // Initialize an array to store data for each day
  const allData = [];

  // Loop through all days in the month
  for (let day = 1; day <= lastDay; day++) {
    const key = `x-app-ct-${project}-${new Date(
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
  // console.log("All data for selected project, year and month:", allData);
  return allData.reverse();
};

export const prepareData = (project, year, month) => {
  const daysData = fetchDataFromLocalStorage(project, year, month);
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

  // console.log("transformed data for selected project, year and month:", data);
  return data;
};
