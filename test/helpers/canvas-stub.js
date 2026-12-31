// Node has no canvas. The game only draws pictures on it, which no test looks
// at, so a canvas that accepts every call is enough to build a real house.

const context = new Proxy(
  {},
  {
    get(target, name) {
      if (name === 'createImageData') {
        return (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) });
      }
      // Everything else is a drawing call, or makes a gradient to add colours to.
      return target[name] ?? (() => ({ addColorStop() {} }));
    },
  },
);

globalThis.document ??= {
  createElement: () => ({ getContext: () => context }),
};
