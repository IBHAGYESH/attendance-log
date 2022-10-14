const Timer = ({ currentTime, start }) => {
	return (
		<>
			{start ? (
				<div>{`Time Elapsed: ${currentTime?.toLocaleTimeString()}`}</div>
			) : null}
		</>
	);
};
export default Timer;
