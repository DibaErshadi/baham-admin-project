import { createStore } from '../../create-store';
import { createActions } from './actions';

// UI state only — credential round-trips live in `useApiMutation` calls inside the login organism.
export type InitState = {
	currentStep: 'sendInfo' | 'checkOtp';

	sendInfo: {
		form: {
			username: string;
			password: string;
			captchaCode: string;
		};
	};

	checkOtp: {
		/** Opaque challenge id returned by step-1 login; the backend token never reaches this store. */
		challengeId: string;
		cellphone: string;
		expiresIn: number;
		form: {
			code: string;
		};
	};
};

export const initState: InitState = {
	currentStep: 'sendInfo',

	sendInfo: {
		form: {
			username: '',
			password: '',
			captchaCode: '',
		},
	},

	checkOtp: {
		challengeId: '',
		cellphone: '',
		expiresIn: 120,
		form: {
			code: '',
		},
	},
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions);

export type Store = ReturnType<typeof getState>;
