// Browser globals for Meadow Derby (ES modules)
const browserGlobals = {
  window: { readonly: true },
  document: { readonly: true },
  requestAnimationFrame: { readonly: true },
  performance: { readonly: true },
  AudioContext: { readonly: true },
  URLSearchParams: { readonly: true },
  URL: { readonly: true },
  console: { readonly: true },
  Math: { readonly: true },
  setTimeout: { readonly: true },
  setInterval: { readonly: true },
  clearInterval: { readonly: true },
  clearTimeout: { readonly: true },
  navigator: { readonly: true },
  localStorage: { readonly: true },
  cancelAnimationFrame: { readonly: true },
};

export default browserGlobals;