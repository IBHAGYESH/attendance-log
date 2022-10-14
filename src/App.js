import "./App.css";

import Button from "@mui/material/Button";

import { useCallback, useEffect, useRef } from "react";
import { useState } from "react";

import Timer from "./components/Timer";
import CountDownTimer from "./components/CountDownTimer";
import RegularClock from "./components/RegularClock";

let stopwatchMilliseconds = 0;
let countdownMilliseconds = 0;

/**
 *
 * @param {Date} startTime
 * @param {number} currentTime
 */
const setStopwatchTimer = (startTime, currentTime) => {
	if (currentTime) {
		stopwatchMilliseconds = Math.abs(currentTime - startTime);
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

	const [punchIn, setPunchIn] = useState(false);
	const [breakStart, setBreakStart] = useState(false);

	const [lastPunch, setLastPunch] = useState(null);

	const [endTime, setEndTime] = useState(null);

	const [punchCount, setPunchCount] = useState(0);

	const [punchInTime, setpunchInTime] = useState(null);
	const [punchOutTime, setpunchOutTime] = useState(null);

	const [breakStartTime, setBreakStartTime] = useState(null);
	const [breakEndTime, setBreakEndTime] = useState(null);

	const [stopWatchTimerId, setStopWatchTimerId] = useState(null);
	const [countdownTimerId, setCountdownTimerId] = useState(null);

	const timeStart = useCallback(() => {
		clearInterval(stopWatchTimerId);
		const timer = setInterval(() => {
			stopwatchMilliseconds += 10;

			let dateStopwatchTimer = new Date(stopwatchMilliseconds);

			stopwatch.current.innerHTML =
				("0" + dateStopwatchTimer.getUTCHours()).slice(-2) +
				":" +
				("0" + dateStopwatchTimer.getUTCMinutes()).slice(-2) +
				":" +
				("0" + dateStopwatchTimer.getUTCSeconds()).slice(-2);
		}, 10);
		setStopWatchTimerId(timer);
	}, [stopWatchTimerId]);

	const timePaused = useCallback(() => {
		clearInterval(stopWatchTimerId);
	}, [stopWatchTimerId]);

	////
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

	const startStopTimer = useCallback(() => {
		if (!punchIn) {
			// punch in
			const punchInData = {};

			setPunchIn(!punchIn);
			punchInData.punchIn = true;

			setLastPunch(new Date());
			punchInData.lastPunch = new Date();

			const getShiftEndTime = new Date();
			setEndTime(
				new Date(getShiftEndTime?.setHours(getShiftEndTime?.getHours() + 8))
			);
			punchInData.shiftEndTime = getShiftEndTime;

			setPunchCount((state) => state + 1);
			punchInData.punchCount = punchCount + 1;

			setpunchInTime(new Date());
			punchInData.punchInTime = new Date();

			setStopwatchTimer(new Date());
			setCountDownTimer(Date.now(), getShiftEndTime);

			timeStart();
			countdownTimeStart();

			if (
				!localStorage.getItem(
					`atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
				)
			) {
				localStorage.setItem(
					`atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`,
					JSON.stringify(punchInData)
				);
			}
		} else {
			// punch out
			const punchOutData = {
				...JSON.parse(
					localStorage.getItem(
						`atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
					)
				),
			};

			setPunchIn(!punchIn);
			punchOutData.punchIn = false;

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
		punchCount,
		punchIn,
		timePaused,
		timeStart,
	]);

	const setData = () => {
		let localData = localStorage.getItem(
			`atl-${new Date().getDate()}-${new Date().getMonth()}-${new Date().getUTCFullYear()}`
		);
		if (localData) {
			const dataObj = JSON.parse(localData);
			setPunchIn(dataObj.punchIn);
			setLastPunch(new Date(dataObj.lastPunch));
			setEndTime(new Date(dataObj.shiftEndTime));
			setPunchCount(dataObj.punchCount);
			setpunchInTime(new Date(dataObj.punchInTime));
			setStopwatchTimer(new Date(dataObj.punchInTime), Date.now());
			setCountDownTimer(Date.now(), new Date(dataObj.shiftEndTime));
		} else {
			console.log("no data found");
		}
	};

	useEffect(() => {
		if (punchIn && !stopWatchTimerId && !countdownTimerId) {
			timeStart();
			countdownTimeStart();
		}
	}, [
		countdownTimeStart,
		timeStart,
		punchIn,
		countdownTimerId,
		stopWatchTimerId,
	]);

	useEffect(() => {
		setData();
	}, []);

	return (
		<div className="App">
			<header className="App-header">
				<RegularClock />
				<br />
				<div>{`Punch In: ${punchIn}`}</div>
				<div>{`Punch In Time: ${
					punchInTime?.toLocaleTimeString() || "-"
				}`}</div>
				<div>{`Shift End Time: ${endTime?.toLocaleTimeString() || "-"}`}</div>
				<br />
				<div>
					<span>Time Elapsed: </span>
					<span id="stopwatch" ref={stopwatch}>
						00:00:00
					</span>
				</div>
				<div>
					<span>Time Remaining: </span>
					<span id="countdown" ref={countdown}>
						00:00:00
					</span>
				</div>
				<br />
				<div>{`Punch Out Time: ${
					punchOutTime?.toLocaleTimeString() || "-"
				}`}</div>
				<div>{`Last Punch: ${lastPunch?.toLocaleTimeString() || "-"}`}</div>
				<div>{`Punch count: ${punchCount}`}</div>
				<br />
				<Button
					onClick={startStopTimer}
					variant={punchIn ? "contained" : "outlined"}
				>
					{punchIn ? "stop" : "start"}
				</Button>
				<br />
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
			</header>
		</div>
	);
}

export default App;
