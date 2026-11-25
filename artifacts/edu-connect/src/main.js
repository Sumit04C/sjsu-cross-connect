import './style.css';
import { trackEvent } from './analytics';
import {
  draftConnectionMessage,
  getMyDirectoryProfile,
  recommendStudentMatches
} from '@workspace/api-client-react';

let profiles = [];
let profilesLoadFailed = false;
let lastDirectoryResultCount = 0;
let directorySearchTimer;
const apiBase = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api`;
const maxResumeBytes = 10 * 1024 * 1024;
const matchForm = document.querySelector('#match-form');
const matchQuery = document.querySelector('#match-query');
const matchSubmit = document.querySelector('#match-submit');
const matchStatus = document.querySelector('#match-status');
const matchResults = document.querySelector('#match-results');
const draftForm = document.querySelector('#draft-form');
const draftProfile = document.querySelector('#draft-profile');
const draftContext = document.querySelector('#draft-context');
const draftSubmit = document.querySelector('#draft-submit');
const draftStatus = document.querySelector('#draft-status');
const draftResult = document.querySelector('#draft-result');
const aiLimitMessage = 'You have reached the limit for this 24-hour period, try again later';

const tableBody = document.querySelector('#profiles');
const search = document.querySelector('#search');
const selectedFilters = {
  college: new Set(),
  major: new Set(),
  interest: new Set()
};
const filterControls = {
  college: {
    category: 'colleges',
    defaultSummary: 'All colleges',
    dropdown: document.querySelector('#college-filter'),
    summary: document.querySelector('#college-filter-summary'),
    search: document.querySelector('#college-filter-search'),
    options: document.querySelector('#college-filter-options'),
    values: () => profiles.map((profile) => profile.college)
  },
  major: {
    category: 'majors',
    defaultSummary: 'All majors',
    dropdown: document.querySelector('#major-filter'),
    summary: document.querySelector('#major-filter-summary'),
    search: document.querySelector('#major-filter-search'),
    options: document.querySelector('#major-filter-options'),
    values: () => profiles.map((profile) => profile.major)
  },
  interest: {
    category: 'interests',
    defaultSummary: 'Any interest',
    dropdown: document.querySelector('#interest-filter'),
    summary: document.querySelector('#interest-filter-summary'),
    search: document.querySelector('#interest-filter-search'),
    options: document.querySelector('#interest-filter-options'),
    values: () => profiles.flatMap(getInterests)
  }
};
const count = document.querySelector('#result-count');
const empty = document.querySelector('#empty-state');
const form = document.querySelector('#join-form');
const status = document.querySelector('#form-status');
const profileSaveNotice = document.querySelector('#profile-save-notice');
const emailInput = document.querySelector('#email');
const submitButton = document.querySelector('#profile-submit');
const resumeHint = document.querySelector('#resume-hint');
const joinTitle = document.querySelector('#join-title');
const joinDescription = document.querySelector('#join-description');
const settingsMessage = document.querySelector('#profile-settings-message');
const defaultResumeHint = 'PDF or DOCX, up to 10 MB. Your resume is private.';
const defaultJoinTitle = 'Make room for one more question.';
const defaultJoinDescription = 'Create an account, verify your email, then add your student profile.';
let editingProfile = false;
let creatingProfile = false;
let hasExistingProfile = false;

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const getInterests = (profile) => (Array.isArray(profile.interests) ? profile.interests : [])
  .filter((interest) => typeof interest === 'string' && interest.trim())
  .map((interest) => interest.trim());

function updateFilterSummary(filterName) {
  const filter = filterControls[filterName];
  const selectedCount = selectedFilters[filterName].size;
  filter.summary.textContent = selectedCount
    ? `${selectedCount} selected`
    : filter.defaultSummary;
}

function renderFilterOptions(filterName) {
  const filter = filterControls[filterName];
  const selected = selectedFilters[filterName];
  const values = [...new Set(filter.values().filter((value) => typeof value === 'string' && value.trim()))]
    .sort((a, b) => a.localeCompare(b));
  const availableValues = new Set(values);
  for (const value of selected) {
    if (!availableValues.has(value)) selected.delete(value);
  }
  const query = filter.search.value.trim().toLowerCase();
  const visibleOptions = values.filter((value) => value.toLowerCase().includes(query));
  filter.options.innerHTML = visibleOptions.length
    ? visibleOptions.map((value) => `
      <label class="filter-option">
        <input type="checkbox" value="${escapeHTML(value)}" ${selected.has(value) ? 'checked' : ''}>
        <span>${escapeHTML(value)}</span>
      </label>`).join('')
    : '<p class="filter-empty">No matching options.</p>';
  updateFilterSummary(filterName);
}

function renderDirectory() {
  const query = search.value.trim().toLowerCase();
  const visible = profiles.filter((person) => {
    const name = [person.firstName, person.middleName, person.lastName].filter(Boolean).join(' ');
    const searchable = [
      name,
      person.college,
      person.major,
      ...getInterests(person)
    ].join(' ').toLowerCase();
    return (!query || searchable.includes(query)) &&
      (!selectedFilters.college.size || selectedFilters.college.has(person.college)) &&
      (!selectedFilters.major.size || selectedFilters.major.has(person.major)) &&
      (!selectedFilters.interest.size || getInterests(person).some((interest) => selectedFilters.interest.has(interest)));
  });
  lastDirectoryResultCount = visible.length;

  tableBody.innerHTML = visible.map((person) => {
    const name = [person.firstName, person.middleName, person.lastName].filter(Boolean).join(' ');
    const links = (Array.isArray(person.externalLinks) ? person.externalLinks : [])
      .map((link) => {
        try {
          const url = new URL(link);
          if (!['http:', 'https:'].includes(url.protocol)) return '';
          const label = url.hostname.replace(/^www\./, '');
          return `<a href="${escapeHTML(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
        } catch {
          return '';
        }
      })
      .filter(Boolean);
    const interests = getInterests(person);
    const interestsCell = interests.length
      ? `<details class="directory-disclosure"><summary>Interests (${interests.length})</summary><ul class="disclosure-list">${interests.map((interest) => `<li>${escapeHTML(interest)}</li>`).join('')}</ul></details>`
      : '<span class="muted-value">No interests yet</span>';
    const linksCell = links.length
      ? `<details class="directory-disclosure"><summary>Links (${links.length})</summary><div class="profile-links disclosure-links">${links.join('')}</div></details>`
      : '<span class="muted-value">—</span>';
    return `<tr>
      <td><div class="person"><span class="person-name">${escapeHTML(name)}</span></div></td>
      <td>${escapeHTML(person.college)}</td>
      <td class="study">${escapeHTML(person.major)}</td>
      <td>${interestsCell}</td>
      <td>${linksCell}</td>
    </tr>`;
  }).join('');
  renderDraftProfileOptions();
  count.textContent = `${visible.length} ${visible.length === 1 ? 'profile' : 'profiles'} · ${profiles.length} in the circle`;
  if (profilesLoadFailed) {
    empty.innerHTML = '<strong>Directory unavailable.</strong>Please refresh to try again.';
  } else if (profiles.length === 0) {
    empty.innerHTML = '<strong>No profiles yet.</strong>Be the first to join the circle.';
  } else {
    empty.innerHTML = '<strong>No matches just yet.</strong>Try a broader search or clear a filter to keep exploring.';
  }
  empty.style.display = visible.length ? 'none' : 'block';
}

function trackDirectorySearch() {
  const hasTextSearch = Boolean(search.value.trim());
  const filterCount = Object.values(selectedFilters)
    .reduce((total, selected) => total + selected.size, 0);
  if (!hasTextSearch && filterCount === 0) return;

  trackEvent('directory_search', {
    method: hasTextSearch && filterCount
      ? 'text_and_filters'
      : hasTextSearch
        ? 'text'
        : 'filters',
    result_count: lastDirectoryResultCount,
    filter_count: filterCount
  });
}

function renderDraftProfileOptions() {
  const selectedId = draftProfile.value;
  const options = profiles.map((person) => {
    const option = document.createElement('option');
    option.value = String(person.id);
    option.textContent = `${[person.firstName, person.middleName, person.lastName].filter(Boolean).join(' ')} — ${person.major}`;
    return option;
  });
  draftProfile.replaceChildren(new Option('Select from the directory', ''), ...options);
  if (selectedId && profiles.some((person) => String(person.id) === selectedId)) {
    draftProfile.value = selectedId;
  }
}

function getApiStatus(error) {
  return error?.status ?? error?.response?.status ?? error?.cause?.status;
}

function apiErrorMessage(error, fallback) {
  if (getApiStatus(error) === 429) return aiLimitMessage;
  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

function setGuideStatus(element, message, state = '') {
  element.textContent = message;
  element.hidden = !message;
  element.dataset.state = state;
}

function findProfile(profileId) {
  return profiles.find((person) => person.id === profileId);
}

function buildMatchCard(match, index) {
  const profile = findProfile(match.profileId);
  const card = document.createElement('article');
  card.className = 'match-card';
  card.dataset.testid = `card-student-match-${match.profileId}`;

  const cardHeader = document.createElement('div');
  cardHeader.className = 'match-card-heading';
  const name = document.createElement('h4');
  name.textContent = profile
    ? [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ')
    : 'Student profile';
  const ordinal = document.createElement('span');
  ordinal.className = 'match-ordinal';
  ordinal.textContent = `0${index + 1}`;
  cardHeader.append(name, ordinal);

  const details = document.createElement('p');
  details.className = 'match-meta';
  details.textContent = profile
    ? `${profile.major} · ${profile.college}`
    : 'Directory profile';
  const reason = document.createElement('p');
  reason.className = 'match-reason';
  reason.textContent = match.reason;
  reason.dataset.testid = `text-match-reason-${match.profileId}`;

  const selectButton = document.createElement('button');
  selectButton.type = 'button';
  selectButton.className = 'match-select-button';
  selectButton.dataset.testid = `button-message-match-${match.profileId}`;
  selectButton.textContent = 'Draft a message';
  selectButton.disabled = !profile;
  selectButton.addEventListener('click', () => {
    if (!profile) return;
    draftProfile.value = String(profile.id);
    draftForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    draftContext.focus({ preventScroll: true });
  });

  card.append(cardHeader, details, reason, selectButton);
  return card;
}

matchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = matchQuery.value.trim();
  if (!query) {
    matchQuery.focus();
    return;
  }
  matchSubmit.disabled = true;
  matchSubmit.textContent = 'Finding students…';
  matchResults.replaceChildren();
  setGuideStatus(matchStatus, 'Looking across the directory for a useful connection…', 'loading');
  try {
    const response = await recommendStudentMatches({ query });
    const matches = Array.isArray(response?.matches) ? response.matches : [];
    if (!matches.length) {
      trackEvent('student_match_request', {
        outcome: 'empty',
        match_count: 0
      });
      setGuideStatus(matchStatus, 'No suggestions this time. Try describing your interests in a different way.', 'empty');
      return;
    }
    trackEvent('student_match_request', {
      outcome: 'success',
      match_count: matches.length
    });
    setGuideStatus(matchStatus, `${matches.length} ${matches.length === 1 ? 'student' : 'students'} to consider.`, 'success');
    matchResults.replaceChildren(...matches.map(buildMatchCard));
  } catch (error) {
    const statusCode = getApiStatus(error);
    const eventData = { outcome: 'error' };
    if (typeof statusCode === 'number') eventData.http_status = statusCode;
    trackEvent('student_match_request', eventData);
    setGuideStatus(matchStatus, apiErrorMessage(error, 'We couldn’t find suggestions right now. Please try again.'), 'error');
  } finally {
    matchSubmit.disabled = false;
    matchSubmit.innerHTML = 'Find students <span aria-hidden="true">→</span>';
  }
});

draftForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const profileId = Number(draftProfile.value);
  if (!Number.isInteger(profileId) || profileId < 1) {
    draftProfile.focus();
    return;
  }
  const context = draftContext.value.trim();
  const request = { profileId, ...(context ? { context } : {}) };
  draftSubmit.disabled = true;
  draftSubmit.textContent = 'Writing a first draft…';
  draftResult.hidden = true;
  draftResult.textContent = '';
  setGuideStatus(draftStatus, 'Putting a thoughtful opening together…', 'loading');
  try {
    const response = await draftConnectionMessage(request);
    if (typeof response?.message !== 'string' || !response.message.trim()) {
      trackEvent('connection_message_draft', { outcome: 'empty' });
      setGuideStatus(draftStatus, 'No draft came back. Please try again.', 'empty');
      return;
    }
    trackEvent('connection_message_draft', { outcome: 'success' });
    setGuideStatus(draftStatus, 'A first draft, ready for your own voice.', 'success');
    draftResult.textContent = response.message;
    draftResult.hidden = false;
  } catch (error) {
    const statusCode = getApiStatus(error);
    const eventData = { outcome: 'error' };
    if (typeof statusCode === 'number') eventData.http_status = statusCode;
    trackEvent('connection_message_draft', eventData);
    setGuideStatus(draftStatus, apiErrorMessage(error, 'We couldn’t draft a message right now. Please try again.'), 'error');
  } finally {
    draftSubmit.disabled = false;
    draftSubmit.innerHTML = 'Draft a message <span aria-hidden="true">→</span>';
  }
});

function render() {
  Object.keys(filterControls).forEach(renderFilterOptions);
  renderDirectory();
}

Object.entries(filterControls).forEach(([filterName, filter]) => {
  filter.search.addEventListener('input', () => renderFilterOptions(filterName));
  filter.options.addEventListener('change', (event) => {
    const checkbox = event.target;
    if (!(checkbox instanceof HTMLInputElement) || checkbox.type !== 'checkbox') return;
    const selected = selectedFilters[filterName];
    if (checkbox.checked) selected.add(checkbox.value);
    else selected.delete(checkbox.value);
    updateFilterSummary(filterName);
    renderDirectory();
    trackDirectorySearch();
  });
  filter.dropdown.addEventListener('toggle', () => {
    if (!filter.dropdown.open) return;
    Object.values(filterControls).forEach((otherFilter) => {
      if (otherFilter !== filter) otherFilter.dropdown.open = false;
    });
  });
});

search.addEventListener('input', () => {
  renderDirectory();
  window.clearTimeout(directorySearchTimer);
  directorySearchTimer = window.setTimeout(trackDirectorySearch, 500);
});

function clearDirectoryFilters() {
  search.value = '';
  Object.entries(filterControls).forEach(([filterName, filter]) => {
    selectedFilters[filterName].clear();
    filter.search.value = '';
    filter.dropdown.open = false;
  });
  render();
}

document.querySelector('#clear-filters').addEventListener('click', () => {
  const hadActiveFilters = Boolean(search.value.trim()) ||
    Object.values(selectedFilters).some((selected) => selected.size > 0);
  clearDirectoryFilters();
  if (hadActiveFilters) trackEvent('directory_filters_cleared');
  search.focus();
});

function setProfileFormMode(isEditing, isCreating = false) {
  editingProfile = isEditing;
  creatingProfile = isCreating;
  emailInput.readOnly = isEditing || isCreating;
  submitButton.innerHTML = isEditing
    ? 'Save profile'
    : isCreating
      ? 'Create profile'
      : 'Continue to account setup <span aria-hidden="true">→</span>';
  if (!isEditing && !isCreating) resumeHint.textContent = defaultResumeHint;
}

function showProfileSettingsPage(
  title = 'Profile settings',
  description = 'Manage the information shown in the student directory.',
  isCreatingProfile = false
) {
  document.body.classList.add('profile-settings-mode');
  document.body.classList.toggle('create-profile-mode', isCreatingProfile);
  joinTitle.textContent = title;
  joinDescription.textContent = description;
  window.scrollTo(0, 0);
  joinTitle.focus({ preventScroll: true });
}

function showDirectoryPage() {
  document.body.classList.remove('profile-settings-mode');
  document.body.classList.remove('create-profile-mode');
  joinTitle.textContent = defaultJoinTitle;
  joinDescription.textContent = defaultJoinDescription;
  form.reset();
  form.hidden = true;
  settingsMessage.hidden = true;
  settingsMessage.textContent = '';
  setProfileFormMode(false);
  status.textContent = '';
  profileSaveNotice.hidden = true;
  profileSaveNotice.textContent = '';
  hasExistingProfile = false;
  window.scrollTo(0, 0);
}

document.querySelector('#join-directory-trigger').addEventListener('click', () => {
  window.dispatchEvent(new CustomEvent('edu-connect:request-signup'));
});

document.querySelector('#profile-settings-back').addEventListener('click', showDirectoryPage);

window.addEventListener('edu-connect:edit-profile', async (event) => {
  const email = String(event.detail?.email || '').trim();
  hasExistingProfile = false;
  form.reset();
  form.hidden = false;
  settingsMessage.hidden = true;
  setProfileFormMode(true);
  showProfileSettingsPage();
  status.textContent = 'Loading your profile…';
  try {
    let profile;
    try {
      profile = await getMyDirectoryProfile();
    } catch (error) {
      if (error?.status !== 404) throw error;
      emailInput.value = email;
      setProfileFormMode(false, true);
      showProfileSettingsPage('Create your profile', 'Add the details you want shown in the student directory.', true);
      settingsMessage.textContent = 'You do not have a directory profile yet. Complete the form to create one.';
      settingsMessage.hidden = false;
      return;
    }

    hasExistingProfile = true;
    form.elements.firstName.value = profile.firstName || '';
    form.elements.middleName.value = profile.middleName || '';
    form.elements.lastName.value = profile.lastName || '';
    emailInput.value = profile.email || email;
    form.elements.college.value = profile.college || '';
    form.elements.major.value = profile.major || '';
    form.elements.interests.value = (profile.interests || []).join('\n');
    ['externalLink1', 'externalLink2', 'externalLink3'].forEach((name, index) => {
      form.elements[name].value = profile.externalLinks?.[index] || '';
    });
    form.elements.resume.value = '';
    setProfileFormMode(true);
    resumeHint.textContent = profile.resumeFileName
      ? `Currently attached: ${profile.resumeFileName}. Choose a PDF or DOCX to replace it, or leave empty to keep it.`
      : defaultResumeHint;
    status.textContent = 'Your profile is loaded. Make changes and save when you are ready.';
  } catch (error) {
    status.textContent = error instanceof Error
      ? error.message
      : 'Could not load your profile. Please try again.';
  }
});

window.addEventListener('edu-connect:create-profile', async (event) => {
  const email = String(event.detail?.email || '').trim();
  hasExistingProfile = false;
  form.reset();
  form.hidden = true;
  setProfileFormMode(false, true);
  settingsMessage.textContent = 'Checking whether you already have a profile…';
  settingsMessage.hidden = false;
  showProfileSettingsPage('Create your profile', 'Add the details you want shown in the student directory.', true);

  try {
    let profile;
    try {
      profile = await getMyDirectoryProfile();
    } catch (error) {
      if (error?.status !== 404) throw error;
      emailInput.value = email;
      form.hidden = false;
      setProfileFormMode(false, true);
      settingsMessage.textContent = 'Complete the fields below to create your directory profile.';
      return;
    }

    hasExistingProfile = true;
    showProfileSettingsPage();
    form.hidden = false;
    form.elements.firstName.value = profile.firstName || '';
    form.elements.middleName.value = profile.middleName || '';
    form.elements.lastName.value = profile.lastName || '';
    emailInput.value = profile.email || email;
    form.elements.college.value = profile.college || '';
    form.elements.major.value = profile.major || '';
    form.elements.interests.value = (profile.interests || []).join('\n');
    ['externalLink1', 'externalLink2', 'externalLink3'].forEach((name, index) => {
      form.elements[name].value = profile.externalLinks?.[index] || '';
    });
    form.elements.resume.value = '';
    setProfileFormMode(true);
    resumeHint.textContent = profile.resumeFileName
      ? `Currently attached: ${profile.resumeFileName}. Choose a PDF or DOCX to replace it, or leave empty to keep it.`
      : defaultResumeHint;
    settingsMessage.textContent = 'You already have a profile. You can edit it here.';
  } catch (error) {
    settingsMessage.textContent = error instanceof Error
      ? error.message
      : 'Could not check your profile. Please try again.';
  }
});

window.addEventListener('edu-connect:account-authenticated', async (event) => {
  if (document.body.classList.contains('profile-settings-mode')) return;
  try {
    await getMyDirectoryProfile();
  } catch (error) {
    if (error?.status !== 404) return;
    window.dispatchEvent(
      new CustomEvent('edu-connect:create-profile', {
        detail: { email: String(event.detail?.email || '').trim() }
      })
    );
  }
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  status.textContent = '';
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const email = String(data.get('email') || '').trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@sjsu\.edu$/i.test(email)) {
    status.textContent = 'Use your verified SJSU email address.';
    form.elements.email.focus();
    return;
  }
  const interests = String(data.get('interests') || '')
    .split(/\r?\n/)
    .map((interest) => interest.trim())
    .filter(Boolean);
  if (interests.length < 3 || interests.length > 5) {
    status.textContent = 'Enter 3 to 5 interests, one per line.';
    form.elements.interests.focus();
    return;
  }
  if (interests.some((interest) => interest.length > 80)) {
    status.textContent = 'Each interest must be 80 characters or fewer.';
    form.elements.interests.focus();
    return;
  }
  if (new Set(interests.map((interest) => interest.toLowerCase())).size !== interests.length) {
    status.textContent = 'Enter each interest only once.';
    form.elements.interests.focus();
    return;
  }
  const resumeFile = data.get('resume');
  const resume = resumeFile instanceof File && resumeFile.size > 0 ? resumeFile : null;
  if (resume) {
    const extension = resume.name.slice(resume.name.lastIndexOf('.')).toLowerCase();
    if (!['.pdf', '.docx'].includes(extension)) {
      status.textContent = 'Choose a PDF or DOCX resume.';
      form.elements.resume.focus();
      return;
    }
    if (resume.size > maxResumeBytes) {
      status.textContent = 'Your resume must be 10 MB or smaller.';
      form.elements.resume.focus();
      return;
    }
  }
  const externalLinks = ['externalLink1', 'externalLink2', 'externalLink3']
    .map((name) => String(data.get(name) || '').trim())
    .filter(Boolean);
  const profile = {
    firstName: String(data.get('firstName') || '').trim(),
    middleName: String(data.get('middleName') || '').trim(),
    lastName: String(data.get('lastName') || '').trim(),
    email,
    college: String(data.get('college') || '').trim(),
    major: String(data.get('major') || '').trim(),
    interests,
    externalLinks,
    resumeFile: resume
  };
  window.dispatchEvent(new CustomEvent('edu-connect:profile-created', {
    detail: profile
  }));
  status.textContent = 'Saving your profile…';
});

async function responseError(response, fallback) {
  try {
    const body = await response.json();
    if (typeof body.error === 'string') return body.error;
  } catch {
    // Use the fallback when the server response is not JSON.
  }
  return fallback;
}

async function saveProfile(profile) {
  status.textContent = 'Saving your profile…';
  let resumeObjectPath;
  let resumeFileName;
  if (profile.resumeFile instanceof File) {
    const extension = profile.resumeFile.name.slice(profile.resumeFile.name.lastIndexOf('.')).toLowerCase();
    const contentType = extension === '.pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const requestUpload = await fetch(`${apiBase}/storage/uploads/request-url`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: profile.resumeFile.name,
        size: profile.resumeFile.size,
        contentType
      })
    });
    if (!requestUpload.ok) {
      throw new Error(await responseError(requestUpload, 'Could not prepare the resume upload.'));
    }
    const upload = await requestUpload.json();
    const uploaded = await fetch(upload.uploadURL, {
      method: 'PUT',
      headers: { 'Content-Type': upload.contentType },
      body: profile.resumeFile
    });
    if (!uploaded.ok) throw new Error('The resume could not be uploaded. Please try again.');
    resumeObjectPath = upload.objectPath;
    resumeFileName = profile.resumeFile.name;
  }

  const body = {
    firstName: profile.firstName,
    middleName: profile.middleName || null,
    lastName: profile.lastName,
    college: profile.college,
    major: profile.major,
    interests: profile.interests,
    externalLinks: profile.externalLinks,
    ...(resumeObjectPath ? { resumeObjectPath, resumeFileName } : {})
  };
  const response = await fetch(`${apiBase}/profiles/me`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    throw new Error(await responseError(response, 'Could not save your profile.'));
  }
  return response.json();
}

window.addEventListener('edu-connect:profile-created', async (event) => {
  const profile = event.detail;
  if (!profile || typeof profile.firstName !== 'string') return;
  const wasEditing = editingProfile;
  const wasCreating = creatingProfile;
  const profileAlreadyExisted = hasExistingProfile;
  try {
    const savedProfile = await saveProfile(profile);
    trackEvent('profile_saved', {
      action: profileAlreadyExisted ? 'update' : 'create'
    });
    const existingIndex = profiles.findIndex((item) => item.id === savedProfile.id);
    if (existingIndex >= 0) profiles[existingIndex] = savedProfile;
    else profiles.unshift(savedProfile);
    clearDirectoryFilters();
    profilesLoadFailed = false;
    render();
    if (wasEditing) {
      hasExistingProfile = true;
      form.hidden = false;
      form.elements.resume.value = '';
      if (profile.resumeFile) {
        resumeHint.textContent = `Currently attached: ${profile.resumeFile.name}. Choose a PDF or DOCX to replace it, or leave empty to keep it.`;
      }
      setProfileFormMode(true);
      settingsMessage.hidden = true;
      settingsMessage.textContent = '';
      status.textContent = profileAlreadyExisted
        ? 'Your profile has been updated.'
        : 'Your profile has been created.';
    } else if (wasCreating) {
      showDirectoryPage();
      profileSaveNotice.textContent = profile.resumeFile
        ? 'Your profile is now in the directory. Your resume remains private.'
        : 'Your profile is now in the directory.';
      profileSaveNotice.hidden = false;
      profileSaveNotice.setAttribute('tabindex', '-1');
      document.querySelector('#directory-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
      profileSaveNotice.focus({ preventScroll: true });
    } else {
      form.reset();
      form.hidden = true;
      settingsMessage.hidden = true;
      setProfileFormMode(false);
      status.textContent = profile.resumeFile
        ? 'Your profile is saved. Your resume is stored privately.'
        : 'Your profile is saved and now appears in the directory.';
      document.querySelector('#directory-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    status.setAttribute('tabindex', '-1');
    status.focus({ preventScroll: true });
  } catch (error) {
    status.textContent = error instanceof Error
      ? error.message
      : 'Your profile could not be saved. Please submit it again.';
  }
});

render();
fetch(`${apiBase}/profiles`)
  .then(async (response) => {
    if (!response.ok) throw new Error('Could not load profiles.');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Unexpected directory response.');
    profiles = data;
    profilesLoadFailed = false;
  })
  .catch(() => {
    profilesLoadFailed = true;
  })
  .finally(render);
