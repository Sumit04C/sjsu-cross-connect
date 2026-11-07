import './style.css';
import { getMyDirectoryProfile } from '@workspace/api-client-react';

let profiles = [];
let profilesLoadFailed = false;
const apiBase = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api`;
const maxResumeBytes = 10 * 1024 * 1024;

const tableBody = document.querySelector('#profiles');
const search = document.querySelector('#search');
const collegeFilter = document.querySelector('#college-filter');
const count = document.querySelector('#result-count');
const empty = document.querySelector('#empty-state');
const form = document.querySelector('#join-form');
const status = document.querySelector('#form-status');
const emailInput = document.querySelector('#email');
const submitButton = document.querySelector('#profile-submit');
const resumeHint = document.querySelector('#resume-hint');
const joinTitle = document.querySelector('#join-title');
const joinDescription = document.querySelector('#join-description');
const settingsMessage = document.querySelector('#profile-settings-message');
const defaultResumeHint = 'PDF or DOCX, up to 10 MB. Your resume is private.';
const defaultJoinTitle = 'Make room for one more question.';
const defaultJoinDescription = 'Meet SJSU students across colleges and fields of study.';
let editingProfile = false;
let creatingProfile = false;
let hasExistingProfile = false;

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function render() {
  const query = search.value.trim().toLowerCase();
  const selectedCollege = collegeFilter.value;
  const availableColleges = [...new Set(profiles.map((profile) => profile.college))].sort((a, b) => a.localeCompare(b));
  const currentOptions = new Set([...collegeFilter.options].map((option) => option.value));
  availableColleges.forEach((college) => {
    if (!currentOptions.has(college)) collegeFilter.add(new Option(college, college));
  });
  const visible = profiles.filter((person) => {
    const name = [person.firstName, person.middleName, person.lastName].filter(Boolean).join(' ');
    const searchable = [name, person.college, person.major].join(' ').toLowerCase();
    return (!query || searchable.includes(query)) &&
      (!selectedCollege || person.college === selectedCollege);
  });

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
    return `<tr>
      <td><div class="person"><span class="person-name">${escapeHTML(name)}</span></div></td>
      <td>${escapeHTML(person.college)}</td>
      <td class="study">${escapeHTML(person.major)}</td>
      <td><div class="profile-links">${links.length ? links.join('') : '<span class="muted-value">—</span>'}</div></td>
    </tr>`;
  }).join('');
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

search.addEventListener('input', render);
collegeFilter.addEventListener('change', render);
document.querySelector('#clear-filters').addEventListener('click', () => {
  search.value = '';
  collegeFilter.value = '';
  render();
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
  form.hidden = false;
  settingsMessage.hidden = true;
  settingsMessage.textContent = '';
  setProfileFormMode(false);
  status.textContent = '';
  hasExistingProfile = false;
  window.scrollTo(0, 0);
}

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
    externalLinks,
    resumeFile: resume
  };
  window.dispatchEvent(new CustomEvent('edu-connect:begin-signup', {
    detail: profile
  }));
  status.textContent = 'Continue in the account setup window to verify your email.';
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
    const existingIndex = profiles.findIndex((item) => item.id === savedProfile.id);
    if (existingIndex >= 0) profiles[existingIndex] = savedProfile;
    else profiles.unshift(savedProfile);
    search.value = '';
    collegeFilter.value = '';
    profilesLoadFailed = false;
    render();
    if (wasEditing || wasCreating) {
      hasExistingProfile = true;
      form.hidden = false;
      if (wasCreating) showProfileSettingsPage();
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
    } else {
      form.reset();
      form.hidden = false;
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
