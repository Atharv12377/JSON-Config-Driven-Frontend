(() => {
  const script = document.currentScript;
  const flowId = script?.dataset.flow;
  if (!flowId || !/^[a-z0-9_-]+$/i.test(flowId)) return;

  const frame = document.createElement('iframe');
  frame.src = new URL(`/embed/${encodeURIComponent(flowId)}`, script.src).href;
  frame.title = 'Booking form';
  frame.style.width = '100%';
  frame.style.height = '680px';
  frame.style.border = '0';
  script.before(frame);
})();
