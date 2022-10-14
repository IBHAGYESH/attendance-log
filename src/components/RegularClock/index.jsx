import { useEffect, useState } from "react";

const RegularClock = () => {
	const [regularClock, setregularClock] = useState(new Date());
	useEffect(() => {
		setInterval(() => {
			setregularClock(new Date());
		}, 1000);
	}, []);
	return (
		<div>{`Current Time : ${regularClock.toLocaleTimeString() || "-"}`}</div>
	);
};

export default RegularClock;
