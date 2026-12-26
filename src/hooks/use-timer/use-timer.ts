'use client';

import { useEffect, useRef, useState } from 'react';

interface UseTimerReturn {
	timer: number;
	setStopTimer: React.Dispatch<React.SetStateAction<boolean>>;
	resetTimer: (time?: number, shouldStart?: boolean) => void;
}

function useTimer(sec?: number, autoStart?: boolean, onEnd?: () => void): UseTimerReturn {
	const [seconds, setSeconds] = useState<number>(() => Math.max(0, sec ?? 0));
	const [stop, setStop] = useState<boolean>(!autoStart);
	const onEndRef = useRef(onEnd);
	const completedRef = useRef(false);

	useEffect(() => {
		onEndRef.current = onEnd;
	}, [onEnd]);

	useEffect(() => {
		if (stop) return;

		const myInterval = setInterval(() => {
			setSeconds((current) => Math.max(0, current - 1));
		}, 1000);

		return () => clearInterval(myInterval);
	}, [stop]);

	useEffect(() => {
		if (stop || seconds > 0 || completedRef.current) return;
		completedRef.current = true;
		setStop(true);
		onEndRef.current?.();
	}, [seconds, stop]);

	const resetTimer = (time = sec, shouldStart?: boolean) => {
		completedRef.current = false;
		setSeconds(Math.max(0, time ?? 0));
		setStop(!shouldStart);
	};

	return { timer: seconds, setStopTimer: setStop, resetTimer };
}

export type { UseTimerReturn };
export { useTimer };
