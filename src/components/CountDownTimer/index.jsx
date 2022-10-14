const CountDownTimer = ({ currentTime, start }) => {
	return (
		<>
			{start ? (
				<div>{`Time Remaining: ${currentTime?.toLocaleTimeString()}`}</div>
			) : null}
		</>
	);
};

export default CountDownTimer;
