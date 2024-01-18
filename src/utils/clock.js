export const generateClockData = (data) => {
  if (!data) {
    return "CALCULATING TIME...";
  }
  return (
    ("0" + data?.getUTCHours()).slice(-2) +
    ":" +
    ("0" + data?.getUTCMinutes()).slice(-2) +
    ":" +
    ("0" + data?.getUTCSeconds()).slice(-2)
  );
};

export const calculateDataDifference = (data) => {
  // get current time
  const currentTime = new Date();
  /**
   * calculate the following things in comparison to current time
   */
  // elapsed time
  let elapsedMilliseconds;
  elapsedMilliseconds = Math.abs(currentTime - new Date(data.startTime));

  // work time
  let workTimeMilliseconds;
  if (data.breakOn) {
    workTimeMilliseconds = data.workTimeMilliseconds;
  } else {
    workTimeMilliseconds =
      data.workTimeMilliseconds +
      (elapsedMilliseconds - data.workTimeMilliseconds);
  }

  // work remaining time
  let workTimeCountdownMilliseconds;
  if (!data.overTimeOn) {
    if (data.breakOn) {
      workTimeCountdownMilliseconds = data.workTimeCountdownMilliseconds;
    } else {
      workTimeCountdownMilliseconds = Math.abs(
        new Date(data.projectedFinishTime) - currentTime
      );
    }
  } else {
    workTimeCountdownMilliseconds = 0;
  }

  // last break time
  let lastBreakTimeMilliseconds;
  if (data.breakOn) {
    lastBreakTimeMilliseconds = Math.abs(
      currentTime - new Date(data.lastToggleTime)
    );
  } else {
    lastBreakTimeMilliseconds = data.lastBreakTimeMilliseconds;
  }

  // break time
  let breakTimeMilliseconds;
  if (data.breakOn) {
    breakTimeMilliseconds = elapsedMilliseconds - data.workTimeMilliseconds;
  } else {
    breakTimeMilliseconds = data.breakTimeMilliseconds;
  }

  // overtime
  let overTimeMilliseconds;
  if (data.overTimeOn) {
    if (data.breakOn) {
      overTimeMilliseconds = data.overTimeMilliseconds;
    } else {
      overTimeMilliseconds = Math.abs(
        new Date(data.projectedFinishTime) - currentTime
      );
    }
  } else {
    overTimeMilliseconds = 0;
  }

  const recapeData = {
    elapsedMilliseconds,
    workTimeMilliseconds,
    workTimeCountdownMilliseconds,
    breakTimeMilliseconds,
    lastBreakTimeMilliseconds,
    overTimeMilliseconds,
  };

  return recapeData;
};
