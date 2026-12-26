type Index = { keyPath: string; unique?: boolean; multiEntry?: boolean };
type ObjectStore = { name: string; keyPath?: string; autoIncrement?: boolean; indexes?: Index[] };
type PromiseResult = { error: boolean; data: unknown; event: Event | undefined };
type Id = IDBValidKey | IDBKeyRange;

/** `indexedDB` exists only in a browser; during SSR every entry point has to answer, not throw. */
const isSupported = (): boolean => typeof indexedDB !== 'undefined';

export class IndexedDB {
	/** `false` during SSR and in browsers without IndexedDB. */
	static isSupported = isSupported;

	db: IDBDatabase | null = null;
	private dbName: string = '';
	private dbVersion: number = 0;
	private objectStores: ObjectStore[] = [];
	private logStatus: boolean = true;
	private log = (methodName: string, message: string, error: boolean) => {
		console.log(
			`%c [IndexedDB] %c [${methodName}] %c ${message} `,
			`padding:1px; margin: 1px; border-radius:10px; color: #fff; background: #048;`,
			`padding:1px; margin: 1px; border-radius:10px; color: #fff; background: ${error ? '#800' : '#080'};`,
			``,
		);
	};

	constructor(config?: { dbName?: string; dbVersion?: number; logStatus?: boolean }) {
		this.dbName = config?.dbName || 'main';
		this.dbVersion = config?.dbVersion || 1;
		// `|| true` could never be false, so `logStatus: false` was silently ignored.
		this.logStatus = config?.logStatus ?? true;
	}

	// ---------------- * Open DB * ---------------- //
	openDB_sync = (
		objectStores: ObjectStore[],
		callBacks?: {
			onupgradeneeded?: (event: IDBVersionChangeEvent, db: IDBDatabase | null) => unknown;
			onsuccess?: (event: Event) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		if (this.db) {
			this.db.close();
			this.db = null;
		}

		this.objectStores = objectStores || [];

		if (!isSupported()) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('OpenDB', 'IndexedDB is not available in this runtime', true);
			return;
		}

		const openReq = indexedDB.open(this.dbName, this.dbVersion);

		// --- * openDB > OnUpgrade * --- //
		openReq.onupgradeneeded = (event) => {
			const [oldVersion, newVersion] = [event.oldVersion, event.newVersion];
			this.db = openReq.result;

			this.objectStores.map((objectStore) => {
				if (!this.db?.objectStoreNames.contains(objectStore.name)) {
					const createdObjectStore = this.db?.createObjectStore(objectStore.name, {
						keyPath: 'keyPath' in objectStore ? objectStore.keyPath : 'id',
						autoIncrement: 'autoIncrement' in objectStore ? objectStore.autoIncrement : true,
					});

					(objectStore?.indexes || []).map((index) => {
						if (!index.keyPath) return;

						createdObjectStore?.createIndex(index.keyPath, index.keyPath, {
							unique: index.unique || false,
							multiEntry: index.multiEntry || false,
						});
					});
				}
			});

			if (typeof callBacks?.onupgradeneeded === 'function') callBacks.onupgradeneeded(event, this.db);
			if (this.logStatus)
				this.log('OpenDB', `New Version Detected From ${oldVersion} Version to ${newVersion} Version`, false);
		};

		// --- * openDB > OnSuccess * --- //
		openReq.onsuccess = (event) => {
			this.db = openReq.result;
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
			if (this.logStatus) this.log('OpenDB', `Connect Successfully To "${this.dbName}" DB`, false);

			// - * openDB > OnSuccess > OnVersionChange* - //
			this.db.onversionchange = () => {
				this.db?.close();
				this.db = null;
				if (typeof location !== 'undefined') location.reload();
			};
		};

		// --- * openDB > OnError * --- //
		openReq.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('OpenDB', `Fail Open "${this.dbName}" DB`, true);
		};

		// --- * openDB > OnBlocked * --- //
		openReq.onblocked = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('OpenDB', `Fail To Connect "${this.dbName}" DB`, true);
		};
	};

	// ---------------- * Delete DB * ---------------- //
	deleteDB_sync = (callBacks?: { onsuccess?: (event: Event) => unknown; onerror?: (event?: Event) => unknown }) => {
		if (this.db) {
			this.db.close();
			this.db = null;
		}

		if (!isSupported()) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('DeleteDB', 'IndexedDB is not available in this runtime', true);
			return;
		}

		const deleteReq = indexedDB.deleteDatabase(this.dbName);

		// --- * deleteDB > OnBlocked * --- //
		// Another open connection holds the database; without this the promise never settled.
		deleteReq.onblocked = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('DeleteDB', `"${this.dbName}" DB is blocked by another connection`, true);
		};

		// --- * deleteDB > OnSuccess * --- //
		deleteReq.onsuccess = (event) => {
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
			if (this.logStatus) this.log('DeleteDB', `Successfully Deleted "${this.dbName}" DB`, false);
		};

		// --- * deleteDB > OnError * --- //
		deleteReq.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('DeleteDB', `Fail To Delete "${this.dbName}" DB`, true);
		};
	};

	// ---------------- * GetById in ObjectStore * ---------------- //
	getById_sync = (
		objectStoreName: string,
		id: Id,
		callBacks?: {
			onsuccess?: (event: Event, result: unknown) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName) errorMessage = `ObjectStore Name is Invalid`;
		else if (!id) errorMessage = `Parameter of "id" is Empty in "${objectStoreName}" ObjectStore `;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('GetById', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readonly');
		const objectStore = transaction.objectStore(objectStoreName);

		const action = objectStore.get(id);

		// --- * GetById In ObjectStore > OnSuccess * --- //
		action.onsuccess = (event) => {
			const result = action.result;
			if (result) {
				if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event, result);
				if (this.logStatus)
					this.log('GetById', `Successfully Get Item "id:${id}" in "${objectStoreName}" ObjectStore`, false);
			} else {
				if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
				if (this.logStatus) this.log('GetById', `Not Exist Item "id:${id}" in "${objectStoreName}" ObjectStore`, true);
			}
		};

		// --- * GetById In ObjectStore > OnError * --- //
		action.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('GetById', `Fail Get Item "id:${id}" in "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * GetAll in ObjectStore * ---------------- //
	getAll_sync = (
		objectStoreName: string,
		callBacks?: {
			onsuccess?: (event: Event, result: unknown) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName) errorMessage = `ObjectStore Name is Invalid`;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('GetAll', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readonly');
		const objectStore = transaction.objectStore(objectStoreName);

		const action = objectStore.getAll();

		// --- * GetAll In ObjectStore > OnSuccess * --- //
		action.onsuccess = (event) => {
			const result = action.result || [];

			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event, result);
			if (this.logStatus) this.log('GetAll', `Successfully Get All Items in "${objectStoreName}" ObjectStore`, false);
		};

		// --- * GetAll In ObjectStore > OnError * --- //
		action.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('GetAll', `Fail Get All Items in "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * GetByIndex in ObjectStore * ---------------- //
	getAllByIndex_sync = (
		objectStoreName: string,
		index: string,
		value: Id,
		callBacks?: {
			onsuccess?: (event: Event, result: unknown) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;
		const findedIndex = findedObjectStore
			? (findedObjectStore.indexes || []).find((itemIndex) => itemIndex.keyPath === index)
			: null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name "${objectStoreName}" is Invalid`;
		else if (!index) errorMessage = `Parameter of "index" is Empty in "${objectStoreName}" ObjectStore `;
		else if (!findedIndex) errorMessage = `Index Of "${index}" not Exist in "${objectStoreName}" ObjectStore `;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('GetAllByIndex', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readonly');
		const objectStore = transaction.objectStore(objectStoreName);

		const indexOfObjectStore = objectStore.index(index);
		const action = indexOfObjectStore.getAll(value);

		// --- * GetAllByIndex In ObjectStore > OnSuccess * --- //
		action.onsuccess = (event) => {
			const result = action.result || [];

			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event, result);
			if (this.logStatus)
				this.log(
					'GetAllByIndex',
					`Successfully Get Items By "Index:${index} = ${value}" in "${objectStoreName}" ObjectStore`,
					false,
				);
		};

		// --- * GetAllByIndex In ObjectStore > OnError * --- //
		action.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus)
				this.log(
					'GetAllByIndex',
					`Fail To Get Items By "Index:${index}=${value}" in "${objectStoreName}" ObjectStore`,
					true,
				);
		};
	};

	// ---------------- * Put To ObjectStore * ---------------- //
	put_sync = (
		objectStoreName: string,
		data: Record<string, unknown>,
		callBacks?: { onsuccess?: (event: Event, id: IDBValidKey) => unknown; onerror?: (event?: Event) => unknown },
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name: "${objectStoreName}" is Invalid`;
		else if (!data) errorMessage = `Parameter of "Data" is Empty in "${objectStoreName}" ObjectStore `;
		else if (!findedObjectStore.autoIncrement && !data?.[findedObjectStore?.keyPath || 'id'])
			errorMessage = `KeyPath "${findedObjectStore?.keyPath || 'id'}" not Exist in "${objectStoreName}" ObjectStore `;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('Put', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		const action = objectStore.put(data);

		// --- * Put To ObjectStore > OnSuccess * --- //
		transaction.oncomplete = (event) => {
			const id = action.result;
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event, id);
			if (this.logStatus)
				this.log('Put', `Successfully Put Item "id:${id}" to "${objectStoreName}" ObjectStore`, false);
		};

		// --- * Put To ObjectStore > OnError * --- //
		// `onabort` shares the handler: an aborted transaction never fires `onerror`, which left
		// the promise wrapper pending forever.
		transaction.onabort = transaction.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('Put', `Fail To Put "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * Put Array To ObjectStore * ---------------- //
	putAll_sync = (
		objectStoreName: string,
		data: Record<string, unknown>[],
		callBacks?: { onsuccess?: (event: Event) => unknown; onerror?: (event?: Event) => unknown },
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name: "${objectStoreName}" is Invalid`;
		else if (!data || typeof data !== 'object')
			errorMessage = `Parameter of "Data" is Invalid in "${objectStoreName}" ObjectStore `;
		else if (!findedObjectStore.autoIncrement && !data.every((item) => item?.[findedObjectStore?.keyPath || 'id']))
			errorMessage = `KeyPath "${findedObjectStore?.keyPath || 'id'}" not Exist in "${objectStoreName}" ObjectStore Items`;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('PutAll', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		data.map((item) => {
			objectStore.put(item);
		});

		// --- * PutAll To ObjectStore > OnSuccess * --- //
		transaction.oncomplete = (event) => {
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
			if (this.logStatus) this.log('Put All', `Successfully Put Items to "${objectStoreName}" ObjectStore`, false);
		};

		// --- * PutAll To ObjectStore > OnError * --- //
		// `onabort` shares the handler: an aborted transaction never fires `onerror`, which left
		// the promise wrapper pending forever.
		transaction.onabort = transaction.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('PutAll', `Fail To Put Items "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * Save To ObjectStore * ---------------- //
	save_sync = (
		objectStoreName: string,
		data: Record<string, unknown>,
		callBacks?: { onsuccess?: (event: Event, id: IDBValidKey) => unknown; onerror?: (event?: Event) => unknown },
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name: "${objectStoreName}" is Invalid`;
		else if (!data) errorMessage = `Parameter of "Data" is Empty in "${objectStoreName}" ObjectStore `;
		else if (!findedObjectStore.autoIncrement && !data?.[findedObjectStore?.keyPath || 'id'])
			errorMessage = `KeyPath "${findedObjectStore?.keyPath || 'id'}" not Exist in "${objectStoreName}" ObjectStore `;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('Save', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		const action = objectStore.add(data);

		// --- * Save To ObjectStore > OnSuccess * --- //
		transaction.oncomplete = (event) => {
			const id = action.result;
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event, id);
			if (this.logStatus)
				this.log('Save', `Successfully Save Item "id:${id}" to "${objectStoreName}" ObjectStore`, false);
		};

		// --- * Save To ObjectStore > OnError * --- //
		// `onabort` shares the handler: an aborted transaction never fires `onerror`, which left
		// the promise wrapper pending forever.
		transaction.onabort = transaction.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('Save', `Fail To Save "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * Save Array To ObjectStore * ---------------- //
	saveAll_sync = (
		objectStoreName: string,
		data: Record<string, unknown>[],
		callBacks?: { onsuccess?: (event: Event) => unknown; onerror?: (event?: Event) => unknown },
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name: "${objectStoreName}" is Invalid`;
		else if (!data || typeof data !== 'object')
			errorMessage = `Parameter of "Data" is Invalid in "${objectStoreName}" ObjectStore `;
		else if (!findedObjectStore.autoIncrement && !data.every((item) => item?.[findedObjectStore?.keyPath || 'id']))
			errorMessage = `KeyPath "${findedObjectStore?.keyPath || 'id'}" not Exist in "${objectStoreName}" ObjectStore Items`;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('SaveAll', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		data.map((item) => {
			objectStore.add(item);
		});

		// --- * SaveAll To ObjectStore > OnSuccess * --- //
		transaction.oncomplete = (event) => {
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
			if (this.logStatus) this.log('Save All', `Successfully Save Items to "${objectStoreName}" ObjectStore`, false);
		};

		// --- * SaveAll To ObjectStore > OnError * --- //
		// `onabort` shares the handler: an aborted transaction never fires `onerror`, which left
		// the promise wrapper pending forever.
		transaction.onabort = transaction.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('SaveAll', `Fail To Save Items "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * Edit Item Of ObjectStore * ---------------- //
	edit_sync = (
		objectStoreName: string,
		data: Record<string, unknown>,
		callBacks?: { onsuccess?: (event: Event, id: IDBValidKey) => unknown; onerror?: (event?: Event) => unknown },
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;
		const id = (data?.[findedObjectStore?.keyPath || 'id'] as IDBValidKey | undefined) || null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name: "${objectStoreName}" is Invalid`;
		else if (!data) errorMessage = `Parameter of "Data" is Empty in "${objectStoreName}" ObjectStore `;
		else if (!id)
			errorMessage = `KeyPath "${findedObjectStore?.keyPath || 'id'}" not Exist in "${objectStoreName}" ObjectStore `;

		if (errorMessage || id === null) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus && errorMessage) this.log('Edit', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		const getAction = objectStore.get(id);

		getAction.onsuccess = (event) => {
			const item = getAction.result;
			if (!item) {
				if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
				if (this.logStatus) this.log('Edit', `Not Exist Item "id:${id}" in "${objectStoreName}" ObjectStore`, true);
				return;
			} else {
				const putAction = objectStore.put(data);
				// --- * Edit Item Of ObjectStore > OnSuccess * --- //
				putAction.onsuccess = (event) => {
					if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event, id);
					if (this.logStatus)
						this.log('Edit', `Successfully Edit Item "id:${id}" to "${objectStoreName}" ObjectStore`, false);
				};
			}
		};

		// --- * Edit Item Of ObjectStore > OnError * --- //
		// `onabort` shares the handler: an aborted transaction never fires `onerror`, which left
		// the promise wrapper pending forever.
		transaction.onabort = transaction.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('Edit', `Fail To Edit "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * DeleteById in ObjectStore * ---------------- //
	deleteById_sync = (
		objectStoreName: string,
		id: Id,
		callBacks?: {
			onsuccess?: (event: Event) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName) errorMessage = `ObjectStore Name is Invalid`;
		else if (!id) errorMessage = `Parameter of "id" is Empty in "${objectStoreName}" ObjectStore `;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('Add', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		const action = objectStore.delete(id);

		// --- * DeleteById In ObjectStore > OnSuccess * --- //
		action.onsuccess = (event) => {
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
			if (this.logStatus)
				this.log('DeleteById', `Successfully Delete Item "id:${id}" in "${objectStoreName}" ObjectStore`, false);
		};

		// --- * DeleteById In ObjectStore > OnError * --- //
		action.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus)
				this.log('DeleteById', `Fail Delete Item "id:${id}" in "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * DeleteAll in ObjectStore * ---------------- //
	deleteAll_sync = (
		objectStoreName: string,
		callBacks?: {
			onsuccess?: (event: Event) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName) errorMessage = `ObjectStore Name is Invalid`;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('DeleteAll', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		const action = objectStore.clear();

		// --- * DeleteAll In ObjectStore > OnSuccess * --- //
		action.onsuccess = (event) => {
			if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
			if (this.logStatus)
				this.log('DeleteAll', `Successfully Delete All Items in "${objectStoreName}" ObjectStore`, false);
		};

		// --- * DeleteAll In ObjectStore > OnError * --- //
		action.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('DeleteAll', `Fail Delete All Items in "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * ReadCursorByIndex in ObjectStore * ---------------- //
	readCursorByIndex_sync = (
		objectStoreName: string,
		index: string,
		value: Id,
		callBacks?: {
			onGetCursor?: (cursor: IDBCursorWithValue) => unknown;
			onsuccess?: (event: Event) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;
		const findedIndex = findedObjectStore
			? (findedObjectStore.indexes || []).find((itemIndex) => itemIndex.keyPath === index)
			: null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name "${objectStoreName}" is Invalid`;
		else if (!index) errorMessage = `Parameter of "index" is Empty in "${objectStoreName}" ObjectStore `;
		else if (!findedIndex) errorMessage = `Index Of "${index}" not Exist in "${objectStoreName}" ObjectStore `;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('ReadCursorByIndex', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		const indexOfObjectStore = objectStore.index(index);

		const cursorRequest = indexOfObjectStore.openCursor(value, 'next');

		// --- * ReadCursorByIndex In ObjectStore > OnSuccess * --- //
		cursorRequest.onsuccess = (event) => {
			const cursor = cursorRequest.result || null;

			if (cursor) {
				if (typeof callBacks?.onGetCursor === 'function') callBacks.onGetCursor(cursor);
				// cursor.update({...cursor.value , x:""});
				cursor.continue();
			} else {
				if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
				if (this.logStatus)
					this.log(
						'ReadCursorByIndex',
						`Successfully Get Items By "Index:${index} = ${value}" in "${objectStoreName}" ObjectStore`,
						false,
					);
			}
		};

		// --- * ReadCursorByIndex In ObjectStore > OnError * --- //
		// `onabort` shares the handler: an aborted transaction never fires `onerror`, which left
		// the promise wrapper pending forever.
		transaction.onabort = transaction.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus)
				this.log(
					'ReadCursorByIndex',
					`Fail To Get Items By "Index:${index}=${value}" in "${objectStoreName}" ObjectStore`,
					true,
				);
		};
	};

	// ---------------- * ReadCursorAll in ObjectStore * ---------------- //
	readCursorAll_sync = (
		objectStoreName: string,
		callBacks?: {
			onGetCursor?: (cursor: IDBCursorWithValue) => unknown;
			onsuccess?: (event: Event) => unknown;
			onerror?: (event?: Event) => unknown;
		},
	) => {
		const findedObjectStore = this.objectStores.find((item) => item.name === objectStoreName) || null;

		let errorMessage: string | null = null;
		if (!this.db) errorMessage = `${this.dbName} DB not Connected`;
		else if (!objectStoreName || !findedObjectStore) errorMessage = `ObjectStore Name "${objectStoreName}" is Invalid`;

		if (errorMessage) {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror();
			if (this.logStatus) this.log('ReadCursorAll', errorMessage, true);
			return;
		}

		const transaction = (this.db as IDBDatabase).transaction(objectStoreName, 'readwrite');
		const objectStore = transaction.objectStore(objectStoreName);

		const cursorRequest = objectStore.openCursor();

		// --- * ReadCursorAll In ObjectStore > OnSuccess * --- //
		cursorRequest.onsuccess = (event) => {
			const cursor = cursorRequest.result || null;

			if (cursor) {
				if (typeof callBacks?.onGetCursor === 'function') callBacks.onGetCursor(cursor);
				// cursor.update({...cursor.value , x:""});
				cursor.continue();
			} else {
				if (typeof callBacks?.onsuccess === 'function') callBacks.onsuccess(event);
				if (this.logStatus)
					this.log('ReadCursorAll', `Successfully Get All Items in "${objectStoreName}" ObjectStore`, false);
			}
		};

		// --- * ReadCursorAll In ObjectStore > OnError * --- //
		// `onabort` shares the handler: an aborted transaction never fires `onerror`, which left
		// the promise wrapper pending forever.
		transaction.onabort = transaction.onerror = (event) => {
			if (typeof callBacks?.onerror === 'function') callBacks.onerror(event);
			if (this.logStatus) this.log('ReadCursorAll', `Fail To Get All Items in "${objectStoreName}" ObjectStore`, true);
		};
	};

	// ---------------- * PROMISE => openDB * ---------------- //
	openDB = (
		objectStores: ObjectStore[],
		callBacks?: {
			onupgradeneeded?: (event: IDBVersionChangeEvent, db: IDBDatabase | null) => unknown;
		},
	) =>
		new Promise((resolve: (result: PromiseResult & { data: IDBDatabase | null }) => unknown) => {
			this.openDB_sync(objectStores, {
				...callBacks,
				onsuccess: (e) => resolve({ error: false, data: this.db, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => deleteDB * ---------------- //
	deleteDB = () =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.deleteDB_sync({
				onsuccess: (e) => resolve({ error: false, data: null, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => getById * ---------------- //
	getById = (objectStoreName: string, id: Id) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.getById_sync(objectStoreName, id, {
				onsuccess: (e, result) => resolve({ error: false, data: result, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => getAll * ---------------- //
	getAll = (objectStoreName: string) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.getAll_sync(objectStoreName, {
				onsuccess: (e, result) => resolve({ error: false, data: result, event: e }),
				onerror: (e) => resolve({ error: true, data: [], event: e }),
			});
		});

	// ---------------- * PROMISE => getAllByIndex * ---------------- //
	getAllByIndex = (objectStoreName: string, index: string, id: Id) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.getAllByIndex_sync(objectStoreName, index, id, {
				onsuccess: (e, result) => resolve({ error: false, data: result, event: e }),
				onerror: (e) => resolve({ error: true, data: [], event: e }),
			});
		});

	// ---------------- * PROMISE => put * ---------------- //
	put = (objectStoreName: string, data: Record<string, unknown>) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.put_sync(objectStoreName, data, {
				onsuccess: (e, id) => resolve({ error: false, data: id, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => putAll * ---------------- //
	putAll = (objectStoreName: string, data: Record<string, unknown>[]) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.putAll_sync(objectStoreName, data, {
				onsuccess: (e) => resolve({ error: false, data: null, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => save * ---------------- //
	save = (objectStoreName: string, data: Record<string, unknown>) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.save_sync(objectStoreName, data, {
				onsuccess: (e, id) => resolve({ error: false, data: id, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => saveAll * ---------------- //
	saveAll = (objectStoreName: string, data: Record<string, unknown>[]) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.saveAll_sync(objectStoreName, data, {
				onsuccess: (e) => resolve({ error: false, data: null, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => edit * ---------------- //
	edit = (objectStoreName: string, data: Record<string, unknown>) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.edit_sync(objectStoreName, data, {
				onsuccess: (e, id) => resolve({ error: false, data: id, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => deleteById * ---------------- //
	deleteById = (objectStoreName: string, id: Id) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.deleteById_sync(objectStoreName, id, {
				onsuccess: (e) => resolve({ error: false, data: null, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => deleteAll * ---------------- //
	deleteAll = (objectStoreName: string) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.deleteAll_sync(objectStoreName, {
				onsuccess: (e) => resolve({ error: false, data: null, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => readCursorByIndex * ---------------- //
	readCursorByIndex = (
		objectStoreName: string,
		index: string,
		value: Id,
		onGetCursor?: (cursor: IDBCursorWithValue) => unknown,
	) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.readCursorByIndex_sync(objectStoreName, index, value, {
				onGetCursor: onGetCursor,
				onsuccess: (e) => resolve({ error: false, data: null, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});

	// ---------------- * PROMISE => readCursorAll * ---------------- //
	readCursorAll = (objectStoreName: string, onGetCursor?: (cursor: IDBCursorWithValue) => unknown) =>
		new Promise((resolve: (result: PromiseResult) => unknown) => {
			this.readCursorAll_sync(objectStoreName, {
				onGetCursor: onGetCursor,
				onsuccess: (e) => resolve({ error: false, data: null, event: e }),
				onerror: (e) => resolve({ error: true, data: null, event: e }),
			});
		});
}
