export function tableJob(...args) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./tables.worker.js", import.meta.url), {
      type: "module",
    });
    const timeout = setTimeout(
      () =>
        finish({
          error: "Table exceeded the processing limit. Try fewer rows.",
        }),
      45000,
    );
    function finish({ error, value }) {
      clearTimeout(timeout);
      w.terminate();
      if (error) reject(Error(error));
      else resolve(value);
    }
    w.onmessage = (e) => finish(e.data);
    w.onerror = () =>
      finish({
        error:
          "Could not start the table worker. Try another browser or a smaller file.",
      });
    w.postMessage(args);
  });
}
