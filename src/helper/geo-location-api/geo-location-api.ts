const isSupported = (): boolean => typeof navigator !== 'undefined' && Boolean(navigator.geolocation);

export class GeoLocationAPI {
	/** `false` during SSR and in browsers without the Geolocation API. */
	static isSupported = isSupported;

	//----------* GetCurrentPosition *----------//
	static getCurrentPosition = (options?: PositionOptions): Promise<GeolocationPosition> =>
		new Promise(
			(resolve: (result: GeolocationPosition) => void, reject: (error: GeolocationPositionError | string) => void) => {
				if (!isSupported() || !navigator.geolocation.getCurrentPosition)
					return reject('[GeoLocation] - getCurrentPosition Method Not Support');

				navigator.geolocation.getCurrentPosition(
					(position) => resolve(position),
					(err) => reject(err),
					options,
				);
			},
		);

	//----------* Watch *----------//
	/**
	 * Subscribe to position updates. A watch is a stream, so it is delivered through callbacks;
	 * the returned `stop` clears it. Returns a no-op handle when geolocation is unavailable —
	 * check {@link GeoLocationAPI.isSupported} first if that matters.
	 */
	static watch = (
		onPosition: (position: GeolocationPosition) => unknown,
		onError?: (error: GeolocationPositionError | string) => unknown,
		options?: PositionOptions,
	): { stop: () => void; supported: boolean } => {
		if (!isSupported() || !navigator.geolocation.watchPosition) {
			onError?.('[GeoLocation] - watchPosition Method Not Support');
			return { stop: () => {}, supported: false };
		}

		const watchId = navigator.geolocation.watchPosition(
			(position) => onPosition(position),
			(err) => onError?.(err),
			options,
		);

		return {
			supported: true,
			stop: () => {
				try {
					navigator.geolocation.clearWatch(watchId);
				} catch {
					// The watch is already gone; nothing to clear.
				}
			},
		};
	};

	//----------* WatchPosition *----------//
	/**
	 * @deprecated A promise settles once, so every update after the first was dropped and the
	 * `stop` argument never reached the caller. Use {@link GeoLocationAPI.watch}.
	 */
	static watchPosition = (options?: PositionOptions): Promise<GeolocationPosition> =>
		new Promise(
			(resolve: (result: GeolocationPosition) => void, reject: (error: GeolocationPositionError | string) => void) => {
				if (!isSupported() || !navigator.geolocation.watchPosition)
					return reject('[GeoLocation] - watchPosition Method Not Support');

				// The watch is released as soon as it has answered — the old version left it
				// running for updates nobody could ever receive.
				const handle = this.watch(
					(position) => {
						handle?.stop();
						resolve(position);
					},
					(error) => {
						handle?.stop();
						reject(error);
					},
					options,
				);
			},
		);
}
