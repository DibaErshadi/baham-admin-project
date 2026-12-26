const mediaDevices = (): MediaDevices | null =>
	typeof navigator === 'undefined' ? null : (navigator.mediaDevices ?? null);

export class MediaAPI {
	/** `false` during SSR and on insecure origins, where `mediaDevices` is absent. */
	static isSupported = (): boolean => mediaDevices() !== null;

	/** Stop every track of a stream — the only way to release the camera/microphone light. */
	static stopStream = (stream: MediaStream | null | undefined) => {
		stream?.getTracks().forEach((track) => track.stop());
	};

	//----------* Get User Media - Access To Stream *----------//
	static getUserMedia = (streamOptions?: MediaStreamConstraints): Promise<MediaStream> =>
		new Promise((resolve: (value: MediaStream) => void, reject: (error: Error) => void) => {
			const devices = mediaDevices();
			if (!devices?.getUserMedia) return reject(new Error('[Media] - getUserMedia Method Not Support'));

			devices
				.getUserMedia(streamOptions)
				.then((stream) => resolve(stream))
				.catch((err) => reject(err instanceof Error ? err : new Error(String(err))));
		});

	//----------* Get Display Media - Access To Stream *----------//
	static getDisplayMedia = (streamOptions?: DisplayMediaStreamOptions): Promise<MediaStream> =>
		new Promise((resolve: (value: MediaStream) => void, reject: (error: Error) => void) => {
			const devices = mediaDevices();
			if (!devices?.getDisplayMedia) return reject(new Error('[Media] - getDisplayMedia Method Not Support'));

			devices
				.getDisplayMedia(streamOptions)
				.then((stream) => resolve(stream))
				.catch((err) => reject(err instanceof Error ? err : new Error(String(err))));
		});

	//----------* Open Stream & Get MediaRecorder *----------//
	/** The caller owns the returned stream and must `stopStream` it when done. */
	static recordMedia = (
		streamOptions?: MediaStreamConstraints,
		recorderOptions?: MediaRecorderOptions,
	): Promise<{ recorder: MediaRecorder; stream: MediaStream }> =>
		new Promise((resolve, reject: (error: Error) => void) => {
			this.getUserMedia(streamOptions)
				.then((stream) => {
					try {
						const recorder = new MediaRecorder(stream, recorderOptions);
						resolve({ recorder, stream });
					} catch (error) {
						// The stream is already open at this point; leaving it running would keep the
						// camera light on with no way for the caller to reach it.
						this.stopStream(stream);
						reject(error instanceof Error ? error : new Error(String(error)));
					}
				})
				.catch((error) => reject(error));
		});
}
