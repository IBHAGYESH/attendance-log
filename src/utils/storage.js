import { decryptData } from "../utils/crypto";

const fetchDataFromLocalStorage = (year, month) => {
  // Get the number of days in the selected month
  const lastDay = new Date(year, month, 0).getDate();

  // Initialize an array to store data for each day
  const allData = [];
  const projectName = decryptData(`projects`)?.current?.projectName;

  // Loop through all days in the month
  for (let day = 1; day <= lastDay; day++) {
    const key = `x-app-ct-${projectName}-${new Date(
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

export const prepareData = (year, month) => {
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
