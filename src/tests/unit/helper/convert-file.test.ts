// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { Convert } from '@/helper/convert/convert';

const fileEvent = (file: File | null) => ({
	target: { value: file ? 'C:\\fakepath\\' + file.name : '', files: file ? ([file] as unknown as FileList) : null },
});

describe('Convert.fileToBase64', () => {
	it('reports the data URL, the trimmed base64 and the file meta', async () => {
		const file = new File(['hi'], 'note.txt', { type: 'text/plain' });
		const cb = vi.fn();

		Convert.fileToBase64(fileEvent(file), cb);
		await vi.waitFor(() => expect(cb).toHaveBeenCalled());

		const [dataUrl, base64, meta] = cb.mock.calls[0] as [string, string, { name: string; type: string }];
		expect(dataUrl.startsWith('data:text/plain;base64,')).toBe(true);
		expect(atob(base64)).toBe('hi');
		expect(meta).toMatchObject({ name: 'note.txt', type: 'text/plain', size: 2 });
	});

	// The old prefix pattern only matched `type/subtype` with plain letters.
	it('trims the prefix of a compound mime type', async () => {
		const file = new File(['<svg/>'], 'i.svg', { type: 'image/svg+xml' });
		const cb = vi.fn();

		Convert.fileToBase64(fileEvent(file), cb);
		await vi.waitFor(() => expect(cb).toHaveBeenCalled());

		expect(atob((cb.mock.calls[0] as [string, string])[1])).toBe('<svg/>');
	});

	it('does nothing when no file is selected', () => {
		const cb = vi.fn();
		Convert.fileToBase64(fileEvent(null), cb);
		expect(cb).not.toHaveBeenCalled();
	});
});

describe('Convert.fileToText', () => {
	it('reads the file as text', async () => {
		const file = new File(['سلام'], 'fa.txt', { type: 'text/plain' });
		const cb = vi.fn();

		Convert.fileToText(fileEvent(file), cb);
		await vi.waitFor(() => expect(cb).toHaveBeenCalledWith('سلام'));
	});

	it('does nothing when no file is selected', () => {
		const cb = vi.fn();
		Convert.fileToText(fileEvent(null), cb);
		expect(cb).not.toHaveBeenCalled();
	});
});
