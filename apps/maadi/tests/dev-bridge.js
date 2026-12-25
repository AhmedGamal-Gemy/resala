/** Runs in the browser during development. Stands in for the "google" object that Apps Script gives a page. */
(function () {
  const history = {
    // As in Google's docs: null keeps the address part as it is, an empty object or text clears it.
    push(state, params, hash) {
      const url = new URL(location);
      if (params) url.search = new URLSearchParams(params);
      if (hash !== null && hash !== undefined) url.hash = hash;
      window.history.pushState(state, '', url);
    },
    setChangeHandler(handler) { addEventListener('popstate', (e) => handler({ state: e.state })); }
  };
  const run = (ok, no) => new Proxy({}, {
    get(_, name) {
      if (name === 'withSuccessHandler') return (f) => run(f, no);
      if (name === 'withFailureHandler') return (f) => run(ok, f);
      return (...args) => {
        fetch('/call', { method: 'POST', body: JSON.stringify([name, args]) }).then((r) => r.json())
          .then((r) => (r.error ? no(new Error(r.error)) : ok(r.value)), no);
      };
    }
  });
  window.google = { script: { history, run: run() } };
})();
