import './style.css';

const profiles = [
  { name: 'Maya Chen', school: 'Northwestern University', role: 'Student · Senior', major: 'Environmental Science', minors: 'Data Science', interests: ['Climate modeling', 'Urban ecology', 'GIS'] },
  { name: 'Elliot Brooks', school: 'University of Michigan', role: 'Instructor', major: 'Public Policy', minors: '—', interests: ['Civic technology', 'Education access', 'Policy design'] },
  { name: 'Amina Okafor', school: 'Howard University', role: 'Student · Junior', major: 'Biomedical Engineering', minors: 'Global Health', interests: ['Medical devices', 'Health equity', 'Biomaterials'] },
  { name: 'Leo Martinez', school: 'University of Texas at Austin', role: 'Student · Graduate', major: 'Linguistics', minors: 'Computer Science', interests: ['Natural language', 'Language preservation', 'Machine learning'] },
  { name: 'Priya Nair', school: 'University of Washington', role: 'Instructor', major: 'Marine Biology', minors: '—', interests: ['Ocean plastics', 'Coastal ecosystems', 'Science communication'] },
  { name: 'Jordan Ellis', school: 'Spelman College', role: 'Student · Sophomore', major: 'Economics', minors: 'Studio Art', interests: ['Behavioral economics', 'Creative placemaking', 'Community finance'] },
  { name: 'Sofia Andersson', school: 'University of Vermont', role: 'Student · Senior', major: 'Psychology', minors: 'Statistics', interests: ['Sleep research', 'Adolescent wellbeing', 'Research methods'] },
  { name: 'Theo Williams', school: 'Oregon State University', role: 'Instructor', major: 'Forestry', minors: '—', interests: ['Forest restoration', 'Wildfire resilience', 'Indigenous stewardship'] }
];

const tableBody = document.querySelector('#profiles');
const search = document.querySelector('#search');
const roleFilter = document.querySelector('#role-filter');
const interestFilter = document.querySelector('#interest-filter');
const count = document.querySelector('#result-count');
const empty = document.querySelector('#empty-state');
const form = document.querySelector('#join-form');
const status = document.querySelector('#form-status');

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function render() {
  const query = search.value.trim().toLowerCase();
  const role = roleFilter.value;
  const selectedInterest = interestFilter.value;
  const availableInterests = [...new Set(profiles.flatMap((person) => person.interests))].sort((a, b) => a.localeCompare(b));
  const currentOptions = new Set([...interestFilter.options].map((option) => option.value));
  availableInterests.forEach((item) => {
    if (!currentOptions.has(item)) interestFilter.add(new Option(item, item));
  });
  const interest = selectedInterest;
  const visible = profiles.filter((person) => {
    const searchable = [person.name, person.school, person.major, person.minors, person.role, ...person.interests].join(' ').toLowerCase();
    return (!query || searchable.includes(query)) &&
      (!role || person.role.startsWith(role)) &&
      (!interest || person.interests.some((item) => item.toLowerCase() === interest.toLowerCase()));
  });

  tableBody.innerHTML = visible.map((person) => {
    const initials = person.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
    return `<tr>
      <td><div class="person"><span class="initials" aria-hidden="true">${escapeHTML(initials)}</span><span><span class="person-name">${escapeHTML(person.name)}</span><span class="institution">${escapeHTML(person.school)}</span></span></div></td>
      <td><span class="role-pill">${escapeHTML(person.role)}</span></td>
      <td class="study">${escapeHTML(person.major)}<small>Minor: ${escapeHTML(person.minors || '—')}</small></td>
      <td><div class="tags">${person.interests.map((item) => `<span class="tag">${escapeHTML(item)}</span>`).join('')}</div></td>
    </tr>`;
  }).join('');
  count.textContent = `${visible.length} ${visible.length === 1 ? 'profile' : 'profiles'} · ${profiles.length} in the circle`;
  empty.style.display = visible.length ? 'none' : 'block';
}

search.addEventListener('input', render);
roleFilter.addEventListener('change', render);
interestFilter.addEventListener('change', render);
document.querySelector('#clear-filters').addEventListener('click', () => {
  search.value = '';
  roleFilter.value = '';
  interestFilter.value = '';
  render();
  search.focus();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  status.textContent = '';
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const interests = String(data.get('interests') || '').split(',').map((item) => item.trim()).filter(Boolean);
  if (interests.length < 3 || interests.length > 5) {
    status.textContent = 'Add between 3 and 5 interests, separated by commas.';
    form.elements.interests.focus();
    return;
  }
  const email = String(data.get('email')).trim();
  const domain = email.split('@')[1] || '';
  const university = domain.split('.')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  const profile = {
    name: String(data.get('name')).trim(),
    school: university ? `${university} University` : 'University community',
    role: 'Student · New member',
    major: String(data.get('major')).trim(),
    minors: String(data.get('minors')).trim() || '—',
    interests
  };
  window.dispatchEvent(new CustomEvent('edu-connect:begin-signup', {
    detail: { ...profile, email }
  }));
  status.textContent = 'Check your email for a code to verify your account and join the directory.';
});

window.addEventListener('edu-connect:profile-created', (event) => {
  const profile = event.detail;
  if (!profile || typeof profile.name !== 'string') return;
  profiles.unshift(profile);
  form.reset();
  roleFilter.value = '';
  interestFilter.value = '';
  search.value = '';
  render();
  status.textContent = 'You’re in the circle. Your profile is now visible above for this session.';
  document.querySelector('#directory-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
  status.setAttribute('tabindex', '-1');
  status.focus({ preventScroll: true });
});

render();
