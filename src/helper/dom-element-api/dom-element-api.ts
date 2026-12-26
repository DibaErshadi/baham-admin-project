/**
 * Thin wrapper around one element. Mutating that element is the whole point of the class, so
 * the no-mutation rule does not apply to it. Browser-only: constructing it needs `document`.
 */
export class DomElementAPI {
	private _element: HTMLElement;

	/** @throws {Error} during SSR — there is no `document` to create an element in. */
	constructor(tagName: keyof HTMLElementTagNameMap) {
		if (typeof document === 'undefined') throw new Error('[DomElementAPI] requires a DOM (browser-only)');

		this._element = document.createElement(tagName);
	}

	/** Wrap an element that already exists instead of creating one. */
	static from(element: HTMLElement): DomElementAPI {
		const api = Object.create(DomElementAPI.prototype) as DomElementAPI;
		api.element = element;
		return api;
	}

	get element() {
		return this._element;
	}

	set element(value: HTMLElement) {
		this._element = value;
	}

	setProperties = (properties: {
		id?: string;
		className?: string;
		styles?: Partial<{ [key in keyof CSSStyleDeclaration]: string }>;
		attributes?: { [key: string]: string };
	}) => {
		if (properties?.id) this._element.id = properties.id;
		if (properties?.className) this.addClassname(properties.className);
		if (properties?.styles)
			Object.entries(properties.styles).forEach(([key, value]) => {
				this._element.style.setProperty(key, value ?? null);
			});
		if (properties?.attributes)
			Object.entries(properties.attributes).forEach(([key, value]) => {
				this._element.setAttribute(key, value);
			});

		return this;
	};

	addClassname = (classnames: string) => {
		(classnames || '').split(' ').forEach((item) => {
			if (item) this._element.classList.add(item);
		});

		return this;
	};

	toggleClassname = (classnames: string) => {
		(classnames || '').split(' ').forEach((item) => {
			if (item) this._element.classList.toggle(item);
		});

		return this;
	};

	removeClassname = (classnames: string) => {
		(classnames || '').split(' ').forEach((item) => {
			if (item) this._element.classList.remove(item);
		});

		return this;
	};

	/** Append to a parent (defaults to `document.body`). */
	mount = (parent: ParentNode = document.body) => {
		parent.appendChild(this._element);
		return this;
	};

	/** Detach from the document; the wrapper stays usable. */
	unmount = () => {
		this._element.remove();
		return this;
	};
}
