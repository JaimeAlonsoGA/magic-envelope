// What the server code uses of Next, outside Next: one browser's cookies at a time, and work left for later.
export const browser = { jar: new Map() };
export const newBrowser = () => { browser.jar = new Map(); return browser.jar; };
export const use = (jar) => { browser.jar = jar; };
export const left = [];
export const cookies = async () => ({
  get: (n) => (browser.jar.has(n) ? { name: n, value: browser.jar.get(n) } : undefined),
  set: (n, v, o) => void (o?.maxAge === 0 ? browser.jar.delete(n) : browser.jar.set(n, v)),
});
export const after = (work) => void left.push(work);
