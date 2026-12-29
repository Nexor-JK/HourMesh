import { reportRecords, recordMinutes } from './data.js';
import { action, escapeHtml as e, metrics, weekChart } from './ui.js';
import { icon } from './icons.js';

export function reportScreen(ctx) {
  const records = reportRecords(ctx.state, ctx.reportPeriod, ctx.preview);
  const completed = records.filter((record) => record.status === 'Complete');
  const minutes = records.reduce((sum, record) => sum + recordMinutes(record), 0);
  const duration = (value) => `${Math.floor(value / 60)}h ${Math.round(value % 60)}m`;
  const average = completed.length ? completed.reduce((sum, record) => sum + recordMinutes(record), 0) / completed.length : 0;
  const weekday = Array.from({ length: 7 }, (_, day) => {
    const matches = records.filter((record) => (new Date(`${record.date}T12:00:00Z`).getUTCDay() + 6) % 7 === day);
    return matches.length ? matches.reduce((sum, record) => sum + recordMinutes(record), 0) / (matches.length * 60) : 0;
  });
  return `<div class="hm-toolbar"><div class="hm-button-group"><label class="hm-filter-select"><span class="sr-only">Reporting period</span><select id="report-period">${['This month', 'This week', 'All records'].map((period) => `<option ${period === ctx.reportPeriod ? 'selected' : ''}>${period}</option>`).join('')}</select>${icon('chevron')}</label><span class="hm-small">${ctx.preview ? 'Available sample records' : 'Your recorded workdays'}</span></div>${action('Export summary', 'export', 'download', 'dark')}</div>
  ${!ctx.preview ? '<div class="hm-live-note"><p>Reports will appear when your organization enables time recording.</p></div>' : ''}
  ${metrics([['Recorded hours', duration(minutes), 'Including active sessions', 'clock'], ['Recorded days', String(records.length), 'Selected reporting period', 'calendar'], ['Completed days', String(completed.length), 'With a clock-out record', 'check'], ['Average workday', completed.length ? duration(average) : '—', 'Completed days · breaks excluded', 'chart']])}
  <div class="hm-dashboard-bottom"><section class="hm-panel"><div class="hm-section-title"><h2>Average hours by weekday</h2></div><div class="hm-chart-summary"><strong>${(minutes / 60).toFixed(1)} <span>total hours</span></strong><span id="report-label">${e(ctx.reportPeriod)}</span></div>${weekChart(weekday)}</section>
  <section class="hm-panel"><div class="hm-section-title"><h2>Progress, thoughtfully measured</h2></div><div class="hm-report-donut"><div><strong>${ctx.preview ? '60%' : '0%'}</strong><span>of internship goal</span></div></div><p class="hm-small">${ctx.preview ? 'Sample lifetime progress: 286.5 of 480 hours. The period filter applies to the available workday records.' : 'Your internship progress will appear when time recording is enabled.'}</p></section></div>`;
}
