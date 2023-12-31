import Button from "@mui/material/Button";

import { useCallback, useEffect, useRef, createRef } from "react";
import { useState } from "react";

// import Timer from "./components/Timer";
// import CountDownTimer from "./components/CountDownTimer";
// import RegularClock from "./pages/Home/components/RegularClock";

if (!("Notification" in window)) {
  console.log("This browser does not support desktop notification");
} else {
  Notification.requestPermission();
}
var notification;

function showNotification() {
  var options = {
    body: "This is the body of the Notification",
    icon: "https://images.pexels.com/photos/853168/pexels-photo-853168.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500",
    dir: "ltr",
  };
  notification = new Notification("Notification Demo", options);
}

// function showNoti() {
// 	navigator.serviceWorker.register("service-worker.js");
// 	Notification.requestPermission(function (result) {
// 		if (result === "granted") {
// 			navigator.serviceWorker.ready.then(function (registration) {
// 				registration.showNotification("Notification with ServiceWorker");
// 			});
// 		}
// 	});
// }

function closeNotification() {
  notification.close();
}

let stopwatchMilliseconds = 0;
let countdownMilliseconds = 0;
let breakstopwatchMilliseconds = 0;

/**
 *
 * @param {Date} startTime
 * @param {number} currentTime
 */
const setBreakStopwatchTimer = (startTime, currentTime) => {
  if (currentTime) {
    breakstopwatchMilliseconds = Math.abs(currentTime - startTime);
  } else {
    breakstopwatchMilliseconds = 0;
  }
};

/**
 *
 * @param {Date} startTime
 * @param {number} currentTime
 */
const setStopwatchTimer = (startTime, currentTime) => {
  if (currentTime) {
    stopwatchMilliseconds = Math.abs(currentTime - startTime);
  } else {
    stopwatchMilliseconds = 0;
  }
};

/**
 *
 * @param {number} currentTime
 * @param {Date} endTime
 */
const setCountDownTimer = (currentTime, endTime) => {
  countdownMilliseconds = Math.abs(currentTime - endTime);
};

function App() {
  const stopwatch = useRef();
  const countdown = useRef();
  const breakStopwatch = useRef();

  const [isEvenPunch, setIsEvenPunch] = useState(false);
  const [endTime, setEndTime] = useState(null);
  const [punchInTime, setpunchInTime] = useState(null);
  const [punchOutTime, setpunchOutTime] = useState(null);

  const [stopWatchTimerId, setStopWatchTimerId] = useState(null);
  const [countdownTimerId, setCountdownTimerId] = useState(null);

  const [isOnBreak, setIsOnBreak] = useState(false);
  const [breakStartTime, setBreakStartTime] = useState(null);
  const [breakEndTime, setBreakEndTime] = useState(null);
  const [breakTime, setBreakTime] = useState(0);
  const [breakTimeExceeded, setBreakTimeExceeded] = useState(false);

  const [breakStopWatchTimerId, setBreakStopWatchTimerId] = useState(null);

  const [punchCount, setPunchCount] = useState(0);
  const [lastPunch, setLastPunch] = useState(null);

  const timeStart = useCallback(() => {
    clearInterval(stopWatchTimerId);
    const timer = setInterval(() => {
      stopwatchMilliseconds += 10;

      let dateStopwatchTimer = new Date(stopwatchMilliseconds);
      console.log(
        dateStopwatchTimer.getUTCHours(),
        dateStopwatchTimer.getUTCMinutes(),
        dateStopwatchTimer.getUTCSeconds()
      );

      stopwatch.current.innerHTML =
        ("0" + dateStopwatchTimer.getUTCHours()).slice(-2) +
        ":" +
        ("0" + dateStopwatchTimer.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + dateStopwatchTimer.getUTCSeconds()).slice(-2);
    }, 10);
    setStopWatchTimerId(timer);
    setpunchOutTime(null);
  }, [stopWatchTimerId]);

  const timePaused = useCallback(() => {
    clearInterval(stopWatchTimerId);
  }, [stopWatchTimerId]);

  const countdownTimeStart = useCallback(() => {
    clearInterval(countdownTimerId);
    const timer = setInterval(() => {
      countdownMilliseconds -= 10;

      let dateCountdownTimer = new Date(countdownMilliseconds);

      countdown.current.innerHTML =
        ("0" + dateCountdownTimer.getUTCHours()).slice(-2) +
        ":" +
        ("0" + dateCountdownTimer.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + dateCountdownTimer.getUTCSeconds()).slice(-2);
    }, 10);
    setCountdownTimerId(timer);
  }, [countdownTimerId]);

  const countdownTimePaused = useCallback(() => {
    clearInterval(countdownTimerId);
  }, [countdownTimerId]);

  const breakTimeStart = useCallback(() => {
    clearInterval(breakStopWatchTimerId);
    const timer = setInterval(() => {
      breakstopwatchMilliseconds += 10;

      let dateBreakStopwatchTimer = new Date(breakstopwatchMilliseconds);

      breakStopwatch.current.innerHTML =
        ("0" + dateBreakStopwatchTimer.getUTCHours()).slice(-2) +
        ":" +
        ("0" + dateBreakStopwatchTimer.getUTCMinutes()).slice(-2) +
        ":" +
        ("0" + dateBreakStopwatchTimer.getUTCSeconds()).slice(-2);
    }, 10);
    setBreakStopWatchTimerId(timer);
  }, [breakStopWatchTimerId, breakStopwatch]);

  const breakTimePaused = useCallback(() => {
    clearInterval(breakStopWatchTimerId);
  }, [breakStopWatchTimerId]);

  const startStopTimer = useCallback(() => {
    if (!isEvenPunch) {
      // punch in

      // showNotification();
      // showNoti();
      // const punchInData = {};

      // setIsEvenPunch(!isEvenPunch);
      // punchInData.isEvenPunch = !isEvenPunch;

      // setLastPunch(new Date());
      // punchInData.lastPunch = new Date();

      const getShiftEndTime = new Date();
      setEndTime(
        new Date(getShiftEndTime?.setHours(getShiftEndTime?.getHours() + 9))
      );
      // punchInData.shiftEndTime = getShiftEndTime;

      // setPunchCount((state) => state + 1);
      // punchInData.punchCount = punchCount + 1;

      // setpunchInTime(new Date());
      // punchInData.punchInTime = new Date();

      setStopwatchTimer(new Date());
      setCountDownTimer(Date.now(), getShiftEndTime);

      timeStart();
      countdownTimeStart();

      // if (
      //   !localStorage.getItem(
      //     `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
      //   )
      // ) {
      //   localStorage.setItem(
      //     `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`,
      //     JSON.stringify(punchInData)
      //   );
      // }
    } else {
      // punch out
      const punchOutData = {
        ...JSON.parse(
          localStorage.getItem(
            `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
          )
        ),
      };

      setIsEvenPunch(!isEvenPunch);
      punchOutData.isEvenPunch = !isEvenPunch;

      setLastPunch(new Date());
      punchOutData.lastPunch = new Date();

      setPunchCount((state) => state + 1);
      punchOutData.punchCount = punchCount + 1;

      setpunchOutTime(new Date());
      punchOutData.punchOutTime = new Date();

      timePaused();
      countdownTimePaused();

      if (
        localStorage.getItem(
          `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
        )
      ) {
        localStorage.setItem(
          `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`,
          JSON.stringify(punchOutData)
        );
      }
    }
  }, [
    countdownTimePaused,
    countdownTimeStart,
    timePaused,
    timeStart,
    punchCount,
    isEvenPunch,
  ]);

  const startStopBreakTimer = useCallback(() => {
    if (!isOnBreak) {
      // break start
      const breakData = {
        ...JSON.parse(
          localStorage.getItem(
            `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
          )
        ),
      };

      setIsOnBreak(!isOnBreak);
      breakData.isOnBreak = !isOnBreak;

      setLastPunch(new Date());
      breakData.lastPunch = new Date();

      setPunchCount((state) => state + 1);
      breakData.punchCount = punchCount + 1;

      setBreakStartTime(new Date());
      breakData.breakStartTime = new Date();

      countdownTimePaused();
      // countdown.current.innerHTML = "00:00:00";

      setBreakStopwatchTimer();

      breakTimeStart();

      if (
        localStorage.getItem(
          `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
        )
      ) {
        localStorage.setItem(
          `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`,
          JSON.stringify(breakData)
        );
      }
    } else {
      // break end
      const breakendData = {
        ...JSON.parse(
          localStorage.getItem(
            `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
          )
        ),
      };

      setIsOnBreak(!isOnBreak);
      breakendData.isOnBreak = !isOnBreak;

      setLastPunch(new Date());
      breakendData.lastPunch = new Date();

      setPunchCount((state) => state + 1);
      breakendData.punchCount = punchCount + 1;

      setBreakEndTime(new Date());
      breakendData.breakEndTime = new Date();

      const getBreakTimeInMinutes =
        new Date().getMinutes() - breakStartTime.getMinutes();

      const breakExceededTime = 45 - getBreakTimeInMinutes;

      setBreakTime(getBreakTimeInMinutes);

      if (breakTimeExceeded) {
        setEndTime(
          new Date(endTime?.setHours(endTime?.getMinutes() + breakExceededTime))
        );
      }

      if (getBreakTimeInMinutes > 45 || breakTime > 45) {
        setBreakTimeExceeded(true);
        setEndTime(
          new Date(endTime?.setHours(endTime?.getMinutes() + breakExceededTime))
        );
      }

      setBreakStartTime(null);

      breakTimePaused();
      // breakStopwatch.current.innerHTML = "00:00:00";

      setBreakStopwatchTimer();

      countdownTimeStart();

      if (
        localStorage.getItem(
          `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
        )
      ) {
        localStorage.setItem(
          `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`,
          JSON.stringify(breakendData)
        );
      }
    }
  }, [
    breakStartTime,
    breakTime,
    breakTimeExceeded,
    breakTimePaused,
    breakTimeStart,
    countdownTimePaused,
    countdownTimeStart,
    endTime,
    isOnBreak,
    punchCount,
  ]);

  const setData = () => {
    let localData = localStorage.getItem(
      `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
    );
    if (localData) {
      const dataObj = JSON.parse(localData);
      setIsEvenPunch(dataObj.isEvenPunch);
      setEndTime(new Date(dataObj.shiftEndTime));
      setpunchInTime(new Date(dataObj.punchInTime));
      setStopwatchTimer(new Date(dataObj.punchInTime), Date.now());
      setCountDownTimer(Date.now(), new Date(dataObj.shiftEndTime));
      //
      setIsOnBreak(dataObj.isOnBreak);
      setBreakStartTime(new Date(dataObj.breakStartTime));
      setBreakStopwatchTimer(new Date(dataObj.breakStartTime), Date.now());
      //
      setPunchCount(dataObj.punchCount);
      setLastPunch(new Date(dataObj.lastPunch));
    } else {
      console.log("no data found");
    }
  };

  useEffect(() => {
    setData();
  }, []);

  useEffect(() => {
    // when refreshing page
    if (!isOnBreak && isEvenPunch && !stopWatchTimerId && !countdownTimerId) {
      timeStart();
      countdownTimeStart();
    }
    if (isOnBreak && !breakStopWatchTimerId) {
      timeStart();
      breakTimeStart();
    }
  }, [
    countdownTimeStart,
    timeStart,
    breakTimeStart,
    isEvenPunch,
    countdownTimerId,
    stopWatchTimerId,
    isOnBreak,
    breakStopWatchTimerId,
  ]);

  return (
    <div>
      {/* <RegularClock /> */}
      <br />
      <div>{`Punch In: ${isEvenPunch}`}</div>
      {true && (
        <>
          {/* <div>{`Punch In Time: ${
            punchInTime?.toLocaleTimeString() || "-"
          }`}</div>
          <div>{`Shift End Time: ${endTime?.toLocaleTimeString() || "-"}`}</div> */}

          <br />
          <div>
            <span>Time Elapsed: </span>
            <span ref={stopwatch}>00:00:00</span>
          </div>

          {!isOnBreak && (
            <div>
              <span>Time Remaining: </span>
              <span ref={countdown}>00:00:00</span>
            </div>
          )}
          <br />
        </>
      )}

      {breakStopWatchTimerId && (
        <div>
          <span>Break Time Elapsed: </span>
          <span ref={breakStopwatch}>00:00:00</span>
          <br />
        </div>
      )}

      {punchOutTime && (
        <div>{`Punch Out Time: ${
          punchOutTime?.toLocaleTimeString() || "-"
        }`}</div>
      )}

      {lastPunch && (
        <div>{`Last Punch: ${lastPunch?.toLocaleTimeString() || "-"}`}</div>
      )}

      <div>{`Punch count: ${punchCount}`}</div>
      <br />
      {isEvenPunch && (
        <Button
          onClick={startStopBreakTimer}
          variant={isEvenPunch ? "contained" : "outlined"}
          color="warning"
        >
          {isOnBreak ? "Resume" : "Break"}
        </Button>
      )}
      <br />
      <Button
        onClick={startStopTimer}
        variant={isEvenPunch ? "contained" : "outlined"}
        disabled={isOnBreak}
      >
        {isEvenPunch ? "stop" : "start"}
      </Button>
      <br />
      {!isEvenPunch && (
        <Button
          onClick={() => {
            localStorage.removeItem(
              `atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
            );
            window.location.reload();
          }}
          variant="contained"
          color="error"
        >
          Reset
        </Button>
      )}
    </div>
  );
}

export default App;
