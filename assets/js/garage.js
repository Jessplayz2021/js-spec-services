// The same fictional jobs seed the static page and its in-memory controls.
export const bays = [
  { car: 'Civic', work: 'Front brakes', part: 'Pad set', price: 4200, stock: 2, units: 3, step: 0 },
  { car: 'Fiesta', work: 'Oil service', part: 'Filter kit', price: 2300, stock: 1, units: 2, step: 1 },
  { car: 'MX-5', work: 'Battery test', part: 'Battery', price: 7900, stock: 1, units: 1, step: 2 },
];
export const stages = ['Booked in', 'On the ramp', 'Ready to collect'];
export const pounds = pence => '£' + (pence / 100).toFixed(2);
export const estimate = job => job.units * 2750 + (job.fitted ? job.price : 0);
export function adjust(job, action) {
  if (action === 'fit') return { ...job, fitted: !job.fitted };
  if (action === 'advance') return { ...job, step: Math.min(stages.length - 1, job.step + 1) };
  if (action === 'plus' || action === 'minus') {
    return { ...job, units: Math.max(1, Math.min(16, job.units + (action === 'plus' ? 1 : -1))) };
  }
  return job;
}

export function garageDemo(panel) {
  if (!panel) return;
  let jobs = bays.slice();
  let index = 0;
  const el = name => panel.querySelector('[data-garage="' + name + '"]');
  const choices = panel.querySelectorAll('[data-bay]');
  function paint() {
    const job = jobs[index];
    choices.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      button.querySelector('small').textContent = stages[jobs[i].step];
    });
    el('title').textContent = job.car + ' · ' + job.work;
    el('labour').textContent = job.units / 2 + ' h × £55';
    el('minus').disabled = job.units === 1;
    el('plus').disabled = job.units === 16;
    el('part').textContent = job.part + ' · ' + pounds(job.price) + ' · ' + (job.stock - Number(!!job.fitted)) + ' left';
    el('fit').textContent = job.fitted ? 'Return to stock' : 'Fit part';
    el('total').textContent = pounds(estimate(job));
    el('advance').disabled = job.step === stages.length - 1;
    el('advance').textContent = ['Start work', 'Mark ready', 'Ready to collect'][job.step];
    el('summary').textContent = jobs.filter(j => j.step === 2).length + ' of 3 ready to collect';
  }
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-bay')) index = Number(button.dataset.bay);
    else if (button.dataset.garage === 'reset') { jobs = bays.slice(); index = 0; }
    else jobs[index] = adjust(jobs[index], button.dataset.garage);
    paint();
  });
  paint();
  panel.hidden = false;
}
