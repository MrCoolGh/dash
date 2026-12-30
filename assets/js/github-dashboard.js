const USERNAME = 'MrCoolGh';
const API_BASE = 'https://api.github.com';
const CACHE_KEY = `github-activity-${USERNAME}-v1`;
const CACHE_TTL = 5 * 60 * 1000;
const state = { events: [] };

const byId = (id) => document.getElementById(id);

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setText(id, value) {
  byId(id).textContent = value;
}

function formatNumber(value) {
  return typeof value === 'number' ? new Intl.NumberFormat().format(value) : '—';
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

function showMessage(container, message) {
  container.replaceChildren(makeElement('p', 'empty-state', message));
}

function setStatus(message, type) {
  const status = byId('statusMessage');
  status.textContent = message;
  status.className = `status-message ${type || ''}`.trim();
}

function eventCategory(type) {
  if (type === 'PushEvent') return 'push';
  if (type === 'PullRequestEvent' || type === 'PullRequestReviewEvent') return 'pull-request';
  if (type === 'IssuesEvent' || type === 'IssueCommentEvent') return 'issues';
  return 'other';
}

function describeEvent(event) {
  const labels = {
    PushEvent: 'Pushed commits',
    PullRequestEvent: 'Updated a pull request',
    PullRequestReviewEvent: 'Reviewed a pull request',
    IssuesEvent: 'Updated an issue',
    IssueCommentEvent: 'Commented on an issue',
    CreateEvent: 'Created a repository or ref',
    DeleteEvent: 'Deleted a ref',
    ForkEvent: 'Forked a repository',
    WatchEvent: 'Starred a repository',
    ReleaseEvent: 'Published a release',
    GollumEvent: 'Updated a wiki'
  };
  const label = labels[event.type] || event.type.replace(/Event$/, '') || 'GitHub event';
  const action = event.payload && event.payload.action ? ` · ${event.payload.action}` : '';
  return `${label}${action}`;
}

function renderProfile(profile) {
  setText('profileName', profile.name || profile.login);
  setText('profileBio', profile.bio || 'No bio added.');
  setText('followersCount', formatNumber(profile.followers));
  setText('followingCount', formatNumber(profile.following));
  setText('publicReposCount', formatNumber(profile.public_repos));
  const avatar = byId('profileAvatar');
  avatar.src = profile.avatar_url;
  avatar.alt = `${profile.login}'s GitHub avatar`;
  const profileLink = byId('profileLink');
  profileLink.href = profile.html_url;
  profileLink.textContent = `View ${profile.login}'s GitHub profile ↗`;
  document.title = `${profile.name || profile.login} | GitHub Activity`;
}

function renderMetrics(events) {
  const count = (type) => events.filter((event) => event.type === type).length;
  setText('pushEventsCount', formatNumber(count('PushEvent')));
  setText('pullRequestsCount', formatNumber(count('PullRequestEvent')));
  setText('issuesCount', formatNumber(count('IssuesEvent')));
}

function renderEventList(events) {
  const list = byId('activityList');
  const filter = byId('activityFilter').value;
  const filtered = events
    .filter((event) => filter === 'all' || eventCategory(event.type) === filter)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 15);

  if (filtered.length === 0) {
    showMessage(list, 'No matching public events.');
    return;
  }

  const items = filtered.map((event) => {
    const category = eventCategory(event.type);
    const item = makeElement('article', 'activity-item');
    const badgeText = { push: 'PUSH', 'pull-request': 'PR', issues: 'ISS', other: 'GH' }[category];
    const badge = makeElement('span', `event-badge ${category}`, badgeText);
    const body = makeElement('div', 'activity-body');
    body.append(makeElement('p', 'activity-title', describeEvent(event)));

    if (event.repo && event.repo.name) {
      const repoLink = makeElement('a', '', event.repo.name);
      repoLink.href = `https://github.com/${event.repo.name}`;
      repoLink.target = '_blank';
      repoLink.rel = 'noopener noreferrer';
      body.append(repoLink);
    }

    const time = makeElement('time', '', formatDate(event.created_at));
    time.dateTime = event.created_at;
    body.append(time);
    item.append(badge, body);
    return item;
  });

  list.replaceChildren(...items);
}

function renderRepositoryList(repositories) {
  const list = byId('repositoryList');
  const recentRepositories = [...repositories]
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .slice(0, 6);

  if (recentRepositories.length === 0) {
    showMessage(list, 'No public repositories found.');
    return;
  }

  const items = recentRepositories.map((repo) => {
    const link = makeElement('a', 'repo-item');
    link.href = repo.html_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const title = makeElement('div', 'repo-title');
    title.append(makeElement('span', '', repo.name));
    if (repo.language) title.append(makeElement('span', 'repo-language', repo.language));

    const description = makeElement('p', 'repo-description', repo.description || 'No description provided.');
    const meta = makeElement(
      'p',
      'repo-meta',
      `${formatNumber(repo.stargazers_count)} stars · ${formatNumber(repo.forks_count)} forks · Updated ${formatDate(repo.updated_at)}`
    );

    link.append(title, description, meta);
    return link;
  });

  list.replaceChildren(...items);
}

function renderDashboard(data) {
  if (data.profile) {
    renderProfile(data.profile);
  } else {
    setText('profileName', USERNAME);
    setText('profileBio', 'Profile unavailable.');
    setText('followersCount', '—');
    setText('followingCount', '—');
    setText('publicReposCount', '—');
  }

  if (data.events) {
    state.events = data.events;
    renderMetrics(data.events);
    renderEventList(data.events);
  } else {
    state.events = [];
    setText('pushEventsCount', '—');
    setText('pullRequestsCount', '—');
    setText('issuesCount', '—');
    showMessage(byId('activityList'), 'Activity could not be loaded.');
  }

  if (data.repositories) {
    renderRepositoryList(data.repositories);
  } else {
    showMessage(byId('repositoryList'), 'Repositories could not be loaded.');
  }

  setText('lastUpdated', data.timestamp ? `Last updated ${formatDate(data.timestamp)}.` : '');
}

async function fetchJson(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });

  if (!response.ok) {
    if (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0') {
      throw new Error('GitHub API rate limit reached. Please try again later.');
    }
    throw new Error(`GitHub request failed (${response.status}).`);
  }

  return response.json();
}

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) return cached;
  } catch (error) {
    return null;
  }
  return null;
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch (error) {
    return;
  }
}

async function loadDashboard(forceRefresh = false) {
  const refreshButton = byId('refreshButton');
  refreshButton.disabled = true;

  try {
    const cached = forceRefresh ? null : readCache();
    if (cached) {
      renderDashboard(cached);
      setStatus(`Showing cached data from ${formatDate(cached.timestamp)}.`, 'success');
      return;
    }

    setStatus('Loading public GitHub activity…', 'loading');
    const username = encodeURIComponent(USERNAME);
    const results = await Promise.allSettled([
      fetchJson(`/users/${username}`),
      fetchJson(`/users/${username}/repos?per_page=6&sort=updated&direction=desc`),
      fetchJson(`/users/${username}/events?per_page=100`)
    ]);

    const data = { timestamp: new Date().toISOString() };
    const failures = [];

    if (results[0].status === 'fulfilled') data.profile = results[0].value;
    else failures.push('profile');
    if (results[1].status === 'fulfilled') data.repositories = results[1].value;
    else failures.push('repositories');
    if (results[2].status === 'fulfilled') data.events = results[2].value;
    else failures.push('activity');

    renderDashboard(data);
    if (failures.length === 0) writeCache(data);

    setStatus(
      failures.length
        ? `Some GitHub data could not be loaded: ${failures.join(', ')}.`
        : `Last updated ${formatDate(data.timestamp)}.`,
      failures.length ? 'error' : 'success'
    );
  } catch (error) {
    renderDashboard({});
    setStatus(error.message || 'Unable to load GitHub data.', 'error');
  } finally {
    refreshButton.disabled = false;
  }
}

byId('refreshButton').addEventListener('click', () => loadDashboard(true));
byId('activityFilter').addEventListener('change', () => renderEventList(state.events));

const menuButton = byId('menuButton');
const sidebar = byId('sidebar');
menuButton.addEventListener('click', () => {
  const open = sidebar.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});

sidebar.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    sidebar.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  });
});

loadDashboard();
