// Asks the website once whether results can be emailed yet. Until it says yes, nothing about email is shown.
let on = false;
export const emailIsOn = () => on;
export const emailCheck: Promise<void> = fetch('/api/tool-result')
  .then((r) => (r.ok ? r.json() : { on: false }))
  .then((r) => { on = r.on === true; })
  .catch(() => {});
