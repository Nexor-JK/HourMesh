import { icon } from './icons.js';

export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
export const initials = (name) => String(name).split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
export const avatar = (name, index = 0) => `<span class="hm-avatar tone-${index % 4}" aria-hidden="true">${escapeHtml(initials(name))}</span>`;
export const badge = (value) => `<span class="hm-badge ${['Working', 'Active', 'Complete', 'Approved', 'Resolved', 'Connected'].includes(value) ? 'positive' : ['Pending', 'On break', 'In progress', 'Open'].includes(value) ? 'pending' : ['Declined', 'Suspended'].includes(value) ? 'negative' : ''}"><span aria-hidden="true"></span>${escapeHtml(value)}</span>`;
export const action = (label, name, symbol = 'plus', variant = '', attributes = '') => `<button class="hm-button ${variant}" type="button" data-action="${name}" ${attributes}>${symbol ? icon(symbol) : ''}${label}</button>`;
export const navLink = (label, href, symbol = 'arrow', variant = '') => `<a class="hm-button ${variant}" data-nav href="${href}">${label}${symbol ? icon(symbol) : ''}</a>`;
export const empty = (title, description, symbol = 'leaf') => `<div class="hm-empty">${icon(symbol)}<h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>`;
export const person = (name, detail = '', index = 0) => `<span class="hm-person">${avatar(name, index)}<span><strong>${escapeHtml(name)}</strong>${detail ? `<small>${escapeHtml(detail)}</small>` : ''}</span></span>`;
export const table = (headings, rows, caption) => `<div class="hm-table-wrap"><table class="hm-table"><caption class="sr-only">${escapeHtml(caption)}</caption><thead><tr>${headings.map((heading) => `<th scope="col">${heading}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
export const field = (label, name, type = 'text', value = '', extra = '') => `<label class="hm-field"><span>${label}</span><input name="${name}" type="${type}" value="${escapeHtml(value)}" ${extra}></label>`;
export const select = (label, name, options, value = '') => `<label class="hm-field"><span>${label}</span><select name="${name}">${options.map((option) => `<option ${option === value ? 'selected' : ''}>${escapeHtml(option)}</option>`).join('')}</select></label>`;
export const textarea = (label, name, extra = '') => `<label class="hm-field"><span>${label}</span><textarea name="${name}" rows="4" ${extra}></textarea></label>`;
export const dateLabel = (date) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
export const metrics = (items) => `<dl class="hm-metrics">${items.map(([label, value, note, symbol]) => `<div><dt>${icon(symbol || 'chart')}${label}</dt><dd>${escapeHtml(value)}</dd><p>${escapeHtml(note)}</p></div>`).join('')}</dl>`;
export function weekChart(values = [7.6, 8.1, 7.9, 8.2, 6.7, 0, 0]) {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return `<svg class="hm-week-chart" viewBox="0 0 540 160" role="img" aria-label="Recorded hours by day: ${values.map((value, index) => `${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][index]} ${value} hours`).join(', ')}"><line x1="16" y1="36" x2="526" y2="36" stroke="#dfe3d6" stroke-dasharray="4 5"/><line x1="16" y1="90" x2="526" y2="90" stroke="#e9eddf"/><line x1="16" y1="130" x2="526" y2="130" stroke="#dfe3d6"/>${values.map((value, index) => `<rect x="${28 + index * 74}" y="${130 - Math.min(10, value) * 11}" width="31" height="${Math.max(3, Math.min(10, value) * 11)}" rx="5" fill="${index === 4 ? '#183e36' : value ? '#bdce9f' : '#e7ecdf'}"/><text x="${43 + index * 74}" y="154" text-anchor="middle" fill="#697365" font-size="12">${days[index]}</text>`).join('')}</svg>`;
}
