self.onmessage = ({ data: { a, pattern, flags } }) => {
  try {
    const re = new RegExp(pattern, flags.includes("g") ? flags : flags + "g"),
      matches = [];
    for (const m of a.matchAll(re)) {
      if (matches.length >= 10000)
        throw Error("Too many matches. Narrow your pattern.");
      matches.push([m.index, m[0]]);
    }
    postMessage({ matches });
  } catch (e) {
    postMessage({ error: e.message });
  }
};
