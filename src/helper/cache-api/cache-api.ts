const defaultVersion = 'default-v1.0.0';

export type CacheResult<T = unknown> = { success: boolean; res: T };

const unsupported = (method: string): CacheResult<string> => ({
	success: false,
	res: `[CacheAPI.${method}] Cache Storage is not available in this runtime`,
});

/** `caches` is missing during SSR and in browsers without the Cache Storage API. */
const isSupported = (): boolean => typeof caches !== 'undefined';

export class CacheAPI {
	static isSupported = isSupported;

	static addAll = async (
		requestsUrl: readonly RequestInfo[] = [],
		version: string = defaultVersion,
	): Promise<CacheResult> => {
		if (!isSupported()) return unsupported('addAll');

		try {
			const cache = await caches.open(version);
			await cache.addAll(requestsUrl as RequestInfo[]);

			return { success: true, res: { urls: requestsUrl } };
		} catch (err) {
			return { success: false, res: err };
		}
	};

	static match = async (request: RequestInfo | URL): Promise<CacheResult> => {
		if (!isSupported()) return unsupported('match');

		try {
			const cache = await caches.match(request);
			if (cache) return { success: true, res: cache };

			return {
				success: false,
				res: `not found in cache: ${typeof request === 'string' ? request : request.toString()}`,
			};
		} catch (err) {
			return { success: false, res: err };
		}
	};

	static put = async (
		request: RequestInfo | URL,
		response: Response,
		version: string = defaultVersion,
	): Promise<CacheResult> => {
		if (!isSupported()) return unsupported('put');

		try {
			const cache = await caches.open(version);
			const putResult = await cache.put(request, response.clone ? response.clone() : response);

			return { success: true, res: putResult };
		} catch (err) {
			return { success: false, res: err };
		}
	};

	static deleteVersion = async (version: string = defaultVersion): Promise<CacheResult> => {
		if (!isSupported()) return unsupported('deleteVersion');

		try {
			await caches.delete(version);
			return { success: true, res: `${version} has been deleted` };
		} catch (err) {
			return { success: false, res: err };
		}
	};

	/** Drop every cache whose key is not in `arrayOfVersions`. */
	static deleteDeprecatedVersions = async (arrayOfVersions: readonly string[] = []): Promise<CacheResult> => {
		if (!isSupported()) return unsupported('deleteDeprecatedVersions');

		try {
			const keys = await caches.keys();
			const deprecated = keys.filter((key) => !arrayOfVersions.includes(key));

			// The deletes used to be fired without awaiting, so the reported list was always empty
			// and the caller could not know when the sweep had finished.
			const deletedKeys = (
				await Promise.all(deprecated.map(async (key) => ((await caches.delete(key)) ? key : null)))
			).filter((key): key is string => key !== null);

			return { success: true, res: { deletedKeys } };
		} catch (err) {
			return { success: false, res: err };
		}
	};
}
