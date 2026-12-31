/** The little that the touch controls and the camera need from a page element. */
export class FakeElement extends EventTarget {
  style = {};
  attributes = {};
  setAttribute(name, value) {
    this.attributes[name] = value;
  }
  getAttribute(name) {
    return this.attributes[name] ?? null;
  }
  setPointerCapture() {}
  contains(other) {
    return other === this;
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 100, height: 100 };
  }
}

export const send = (target, type, details) =>
  target.dispatchEvent(Object.assign(new Event(type), details));
