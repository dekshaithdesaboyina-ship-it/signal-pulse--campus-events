(() => {
  'use strict';

  const DAYS = ['Thu, Dec 3', 'Fri, Dec 4', 'Sat, Dec 5', 'Sun, Dec 6'];

  // Sample student timetable window for "No Clash With My Classes"
  // Mon-Fri 09:00 - 16:00 (540 - 960 mins), e.g. Thu 3:00 PM - 4:00 PM INT 335 Design Thinking Elective
  const CLASS_WINDOWS_BY_DAY = {
    'Thu, Dec 3': [{ start: '15:00', end: '16:00', label: 'INT 335 Design Thinking Class (3:00 PM – 4:00 PM)' }],
    'Fri, Dec 4': [{ start: '14:00', end: '15:00', label: 'CSE 310 Lab Session (2:00 PM – 3:00 PM)' }],
    'Sat, Dec 5': [],
    'Sun, Dec 6': []
  };

  const initialEvents = [
    {
      id: 'evt-1',
      title: 'LPU Winter CodeSprint: 24-Hr Prototype Kickoff',
      club: 'ACM & GDG Student Chapter',
      category: 'Hackathons & Tech',
      day: 'Thu, Dec 3',
      startTime: '17:30',
      endTime: '20:30',
      venue: 'Block 34 – Uni-Center Auditorium',
      prerequisites: 'Laptop & LPU ID · Free Entry',
      friendsInterested: 28,
      seatsLeft: 18,
      description:
        'Opening briefing, problem-statement reveal, and mentor team formation for LPU’s flagship winter buildathon. Teams of 2–4 build working prototypes across Campus Tech, EdTech, and Sustainability tracks.'
    },
    {
      id: 'evt-2',
      title: 'Design Thinking & Figma UI/UX Sprint',
      club: 'LPU Design & Product Collective',
      category: 'Workshops',
      day: 'Thu, Dec 3',
      startTime: '14:30',
      endTime: '17:00',
      venue: 'Block 38 – Design Lab 202',
      prerequisites: 'Free Figma account · Free Entry',
      friendsInterested: 14,
      seatsLeft: 22,
      description:
        'Hands-on rapid prototyping workshop covering user journey mapping, auto-layout components, and high-contrast accessible design systems. Ends cleanly before 6:00 PM day-scholar buses.'
    },
    {
      id: 'evt-3',
      title: 'VertoVentures: Campus Startup Pitch Finale',
      club: 'E-Cell LPU',
      category: 'Hackathons & Tech',
      day: 'Thu, Dec 3',
      startTime: '18:00',
      endTime: '20:00',
      venue: 'Block 14 – Seminar Hall A',
      prerequisites: 'Open to all branches · Free Entry',
      friendsInterested: 19,
      seatsLeft: 35,
      description:
        'Top 8 student-founded teams pitch live to angel alumni and TBI mentors for ₹1.5L seed micro-grants. Great for builders exploring product validation and campus entrepreneurship.'
    },
    {
      id: 'evt-4',
      title: 'One India Winter Cultural Fest & Folk Showcase',
      club: 'Division of Student Welfare (DSW)',
      category: 'Cultural & Fests',
      day: 'Fri, Dec 4',
      startTime: '17:00',
      endTime: '19:30',
      venue: 'Shanti Devi Mittal Auditorium',
      prerequisites: 'University ID mandatory · Free Entry',
      friendsInterested: 46,
      seatsLeft: 14,
      description:
        'Regional music, Bhangra, classical fusion, and cultural pavilion performances celebrating campus diversity across 28 states.'
    },
    {
      id: 'evt-5',
      title: 'Acoustic Sunset & Poetry Open Mic',
      club: 'Spoken Word & Literary Society',
      category: 'Cultural & Fests',
      day: 'Fri, Dec 4',
      startTime: '18:00',
      endTime: '20:30',
      venue: 'Block 13 – Amphitheatre Lawn',
      prerequisites: 'Performers & listeners welcome · ₹30 Entry',
      friendsInterested: 22,
      seatsLeft: 40,
      description:
        'Intimate outdoor evening featuring indie acoustic sets, Hindi/English spoken word poetry, and storytelling under fairy lights.'
    },
    {
      id: 'evt-6',
      title: 'RoboWars & Autonomous Drone Arena',
      club: 'LPU Robotics & Aero Sports Club',
      category: 'Sports & Gaming',
      day: 'Sun, Dec 6',
      startTime: '14:30',
      endTime: '17:30',
      venue: 'Baldev Raj Mittal Unipolis Arena',
      prerequisites: 'Safety briefing at gate · Free Spectator Pass',
      friendsInterested: 31,
      seatsLeft: 65,
      description:
        'High-energy Sunday afternoon showdown featuring 15kg combat bots, FPV micro-drone obstacle racing, and live telemetry demos.'
    }
  ];

  const state = {
    activeView: 'feed',
    events: initialEvents,
    savedIds: new Set(['evt-1', 'evt-2']),
    searchQuery: '',
    activeFilter: 'all',
    radarFilter: 'all', // 'all' | 'clashes'
    commuteCutoff: '18:00', // '18:00' | '19:30' | 'none'
    modalEventId: null
  };

  // --- Time & Clash Utilities ---
  function toMinutes(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  }

  function formatTime12(timeStr) {
    const [h24, m] = timeStr.split(':').map(Number);
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  }

  function intervalsOverlap(s1, e1, s2, e2) {
    return toMinutes(s1) < toMinutes(e2) && toMinutes(s2) < toMinutes(e1);
  }

  function getEventClashes(candidate, allEvents, excludeId = null) {
    const conflicts = [];
    for (const other of allEvents) {
      if (other.id === excludeId || other.id === candidate.id) continue;
      if (other.day !== candidate.day) continue;
      if (!intervalsOverlap(candidate.startTime, candidate.endTime, other.startTime, other.endTime)) {
        continue;
      }

      const sameVenue = other.venue.trim().toLowerCase() === candidate.venue.trim().toLowerCase();
      const sameAudience = other.category === candidate.category;

      if (sameVenue || sameAudience) {
        const reasons = [];
        if (sameVenue) reasons.push('Same Venue');
        if (sameAudience) reasons.push('Same Audience / Category');
        conflicts.push({
          event: other,
          reasons
        });
      }
    }
    return conflicts;
  }

  function getClassConflict(evt) {
    const windows = CLASS_WINDOWS_BY_DAY[evt.day] || [];
    for (const win of windows) {
      if (intervalsOverlap(evt.startTime, evt.endTime, win.start, win.end)) {
        return win.label;
      }
    }
    return null;
  }

  function isDayScholarFriendly(evt) {
    return toMinutes(evt.endTime) <= toMinutes('18:00');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- Toast Notifications ---
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast is-${type}`;
    toast.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        ${
          type === 'warning'
            ? '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
            : '<polyline points="20 6 9 17 4 12"/>'
        }
      </svg>
      <span>${escapeHtml(message)}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  // --- Navigation & Counters ---
  function switchView(viewName) {
    state.activeView = viewName;

    document.querySelectorAll('.nav-tab').forEach((tab) => {
      const active = tab.dataset.view === viewName;
      tab.classList.toggle('is-active', active);
      if (active) {
        tab.setAttribute('aria-current', 'page');
      } else {
        tab.removeAttribute('aria-current');
      }
    });

    document.querySelectorAll('.view-section').forEach((section) => {
      const isTarget = section.id === `view-${viewName}`;
      section.hidden = !isTarget;
      section.classList.toggle('is-active', isTarget);
    });

    if (viewName === 'radar') renderRadar();
    if (viewName === 'organizer') updateLiveClashRadar();
    if (viewName === 'saved') renderSavedView();
    if (viewName === 'feed') renderFeed();
  }

  function updateGlobalCounters() {
    const activeCountEl = document.getElementById('counter-active-events');
    const zeroClashCountEl = document.getElementById('counter-zero-clash');
    const savedBadgeEl = document.getElementById('saved-nav-badge');

    const zeroClashCount = state.events.filter(
      (evt) => getEventClashes(evt, state.events, evt.id).length === 0
    ).length;

    activeCountEl.textContent = String(state.events.length);
    zeroClashCountEl.textContent = String(zeroClashCount);
    savedBadgeEl.textContent = String(state.savedIds.size);
  }

  // --- View 1: Event Feed ---
  function getFilteredEvents() {
    const q = state.searchQuery.trim().toLowerCase();

    return state.events.filter((evt) => {
      if (q) {
        const haystack = `${evt.title} ${evt.club} ${evt.venue} ${evt.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      switch (state.activeFilter) {
        case 'all':
          return true;
        case 'no-class-clash':
          return !getClassConflict(evt);
        case 'day-scholar':
          return isDayScholarFriendly(evt);
        default:
          return evt.category === state.activeFilter;
      }
    });
  }

  function renderFeed() {
    updateGlobalCounters();
    const grid = document.getElementById('event-grid');
    const metaEl = document.getElementById('feed-results-meta');
    const filtered = getFilteredEvents();

    metaEl.textContent = `Showing ${filtered.length} of ${state.events.length} events`;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3>No matching campus events found</h3>
          <p>Try clearing your search or switching back to All Events to view the full LPU schedule.</p>
          <button type="button" class="btn btn-primary" id="reset-feed-filters-btn">Reset Search &amp; Filters</button>
        </div>
      `;
      document.getElementById('reset-feed-filters-btn').addEventListener('click', () => {
        state.searchQuery = '';
        state.activeFilter = 'all';
        document.getElementById('feed-search').value = '';
        document.getElementById('clear-search-btn').hidden = true;
        document.querySelectorAll('.filter-pill').forEach((p) => {
          p.classList.toggle('is-active', p.dataset.filter === 'all');
        });
        renderFeed();
      });
      return;
    }

    grid.innerHTML = filtered
      .map((evt) => {
        const clashes = getEventClashes(evt, state.events, evt.id);
        const isSaved = state.savedIds.has(evt.id);
        const classConflict = getClassConflict(evt);
        const hasClash = clashes.length > 0;
        const clashLabel = toMinutes(evt.startTime) >= toMinutes('17:00') ? 'Evening Clash Alert' : 'Slot Clash Alert';

        return `
          <article class="event-card" data-event-id="${escapeHtml(evt.id)}">
            <div class="card-badges">
              <span class="badge badge-category">${escapeHtml(evt.category)}</span>
              ${
                hasClash
                  ? `<span class="badge badge-clash">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                        <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                      </svg>
                      ${clashLabel}
                    </span>`
                  : `<span class="badge badge-zero">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      Zero Clash
                    </span>`
              }
            </div>

            <div class="card-title-group">
              <h3 class="event-title">${escapeHtml(evt.title)}</h3>
              <div class="event-club">${escapeHtml(evt.club)}</div>
            </div>

            ${
              hasClash
                ? `<div class="clash-note-inline">
                    Competes with <strong>${escapeHtml(clashes[0].event.title)}</strong> (${clashes[0].reasons.join(' &amp; ')})
                  </div>`
                : classConflict
                ? `<div class="clash-note-inline">
                    Overlaps sample class: ${escapeHtml(classConflict)}
                  </div>`
                : ''
            }

            <div class="event-meta-list">
              <div class="meta-item">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span><strong>${escapeHtml(evt.day)}</strong> · ${formatTime12(evt.startTime)} – ${formatTime12(evt.endTime)}</span>
              </div>
              <div class="meta-item">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                <span>${escapeHtml(evt.venue)}</span>
              </div>
              <div class="meta-item">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
                <span class="meta-muted">${escapeHtml(evt.prerequisites)}</span>
              </div>
            </div>

            <div class="card-social-row">
              <span class="social-pill">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                ${evt.friendsInterested} friends interested
              </span>
              <span class="seats-pill ${evt.seatsLeft <= 20 ? 'is-low' : ''}">
                ${evt.seatsLeft} seats left
              </span>
            </div>

            <div class="card-actions">
              <button
                type="button"
                class="btn btn-save-toggle ${isSaved ? 'btn-saved' : 'btn-primary'}"
                data-action="toggle-save"
                data-id="${escapeHtml(evt.id)}"
              >
                ${
                  isSaved
                    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg> Saved · Reminder On`
                    : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg> Save &amp; Remind Me`
                }
              </button>
              <button
                type="button"
                class="btn btn-outline"
                data-action="open-details"
                data-id="${escapeHtml(evt.id)}"
              >
                Details
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function toggleSaveEvent(eventId) {
    const evt = state.events.find((e) => e.id === eventId);
    if (!evt) return;

    if (state.savedIds.has(eventId)) {
      state.savedIds.delete(eventId);
      showToast(`Removed "${evt.title}" from Saved & Digest.`);
    } else {
      state.savedIds.add(eventId);
      showToast(`Saved "${evt.title}" — reminder added to your Weekly Digest.`);
    }

    updateGlobalCounters();
    if (state.activeView === 'feed') renderFeed();
    if (state.activeView === 'saved') renderSavedView();
    if (state.modalEventId === eventId) renderModalSaveButton(eventId);
  }

  // --- View 2: Clash Radar & Calendar ---
  function assignTimelineColumns(dayEvents) {
    // Sort by start time, then end time
    const sorted = [...dayEvents].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime) || toMinutes(a.endTime) - toMinutes(b.endTime)
    );

    const clusters = [];
    let currentCluster = [];
    let clusterEnd = -1;

    for (const evt of sorted) {
      const s = toMinutes(evt.startTime);
      const e = toMinutes(evt.endTime);
      if (currentCluster.length === 0 || s < clusterEnd) {
        currentCluster.push(evt);
        clusterEnd = Math.max(clusterEnd, e);
      } else {
        clusters.push(currentCluster);
        currentCluster = [evt];
        clusterEnd = e;
      }
    }
    if (currentCluster.length > 0) clusters.push(currentCluster);

    const positioned = [];
    for (const cluster of clusters) {
      const columns = [];
      const itemCol = new Map();

      for (const evt of cluster) {
        const s = toMinutes(evt.startTime);
        let placedCol = columns.findIndex((endMin) => endMin <= s);
        if (placedCol === -1) {
          placedCol = columns.length;
          columns.push(toMinutes(evt.endTime));
        } else {
          columns[placedCol] = toMinutes(evt.endTime);
        }
        itemCol.set(evt.id, placedCol);
      }

      const totalCols = Math.max(1, columns.length);
      for (const evt of cluster) {
        positioned.push({
          event: evt,
          colIndex: itemCol.get(evt.id),
          totalCols
        });
      }
    }

    return positioned;
  }

  function renderRadar() {
    const container = document.getElementById('clash-timeline-container');
    const START_HOUR = 14; // 2:00 PM
    const END_HOUR = 21;   // 9:00 PM
    const PX_PER_HOUR = 70;
    const minStart = START_HOUR * 60;
    const maxEnd = END_HOUR * 60;

    const hourTicks = [];
    for (let h = START_HOUR; h <= END_HOUR; h++) {
      const top = (h - START_HOUR) * PX_PER_HOUR;
      const label = h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;
      hourTicks.push(`<div class="hour-tick" style="top: ${top}px;">${label}</div>`);
    }

    const dayHeadersHtml = DAYS.map((day) => {
      const dayEvents = state.events.filter((e) => e.day === day);
      const clashCount = dayEvents.filter((e) => getEventClashes(e, state.events, e.id).length > 0).length;
      return `
        <div class="timeline-day-header">
          <span class="timeline-day-name">${escapeHtml(day)}</span>
          <span class="timeline-day-count ${clashCount > 0 ? 'has-clash' : ''}">
            ${clashCount > 0 ? `${clashCount} Clashing` : `${dayEvents.length} Event${dayEvents.length === 1 ? '' : 's'}`}
          </span>
        </div>
      `;
    }).join('');

    const dayColsHtml = DAYS.map((day) => {
      let dayEvents = state.events.filter((e) => e.day === day);
      if (state.radarFilter === 'clashes') {
        dayEvents = dayEvents.filter((e) => getEventClashes(e, state.events, e.id).length > 0);
      }

      if (dayEvents.length === 0) {
        return `
          <div class="timeline-day-col">
            <div class="timeline-empty-day">
              <span>${
                state.radarFilter === 'clashes'
                  ? 'No competing slots on this day.'
                  : 'Open campus day — 0 scheduled events.'
              }</span>
              ${
                state.radarFilter === 'all'
                  ? `<button type="button" class="btn btn-outline" data-schedule-day="${escapeHtml(day)}">+ Schedule on ${escapeHtml(day)}</button>`
                  : ''
              }
            </div>
          </div>
        `;
      }

      const positioned = assignTimelineColumns(dayEvents);
      const blocksHtml = positioned
        .map(({ event: evt, colIndex, totalCols }) => {
          const sMin = Math.max(minStart, toMinutes(evt.startTime));
          const eMin = Math.min(maxEnd, toMinutes(evt.endTime));
          const top = ((sMin - minStart) / 60) * PX_PER_HOUR + 3;
          const height = Math.max(52, ((eMin - sMin) / 60) * PX_PER_HOUR - 6);
          const widthPct = 100 / totalCols;
          const leftPct = colIndex * widthPct;
          const clashes = getEventClashes(evt, state.events, evt.id);
          const isClash = clashes.length > 0;

          return `
            <button
              type="button"
              class="timeline-event-block ${isClash ? 'is-clash' : 'is-clear'}"
              style="top: ${top}px; height: ${height}px; left: calc(${leftPct}% + 4px); width: calc(${widthPct}% - 8px);"
              data-action="open-details"
              data-id="${escapeHtml(evt.id)}"
              title="${escapeHtml(evt.title)} (${formatTime12(evt.startTime)} – ${formatTime12(evt.endTime)})"
            >
              <span class="tl-badge">${isClash ? 'Clash Alert' : 'Zero Clash'}</span>
              <span class="tl-title">${escapeHtml(evt.title)}</span>
              <span class="tl-time">${formatTime12(evt.startTime)} – ${formatTime12(evt.endTime)}</span>
              <span class="tl-venue">${escapeHtml(evt.venue)}</span>
            </button>
          `;
        })
        .join('');

      return `<div class="timeline-day-col">${blocksHtml}</div>`;
    }).join('');

    container.innerHTML = `
      <div class="timeline-board">
        <div class="timeline-corner">Time</div>
        ${dayHeadersHtml}
        <div class="timeline-hours-col">${hourTicks.join('')}</div>
        ${dayColsHtml}
      </div>
    `;
  }

  // --- View 3: Club Organizer Portal ---
  function getOrganizerCandidate() {
    const title = document.getElementById('org-title').value.trim() || 'Your Proposed Event';
    const club = document.getElementById('org-club').value.trim() || 'Your Club';
    const category = document.getElementById('org-category').value;
    const day = document.getElementById('org-day').value;
    const timeWindow = document.getElementById('org-time-window').value;
    const [startTime, endTime] = timeWindow.split('-');
    const venue = document.getElementById('org-venue').value;
    const prerequisites = document.getElementById('org-prereq').value.trim() || 'Open to all · Free Entry';
    const seatsLeft = parseInt(document.getElementById('org-seats').value, 10) || 60;

    return {
      id: 'draft-candidate',
      title,
      club,
      category,
      day,
      startTime,
      endTime,
      venue,
      prerequisites,
      seatsLeft
    };
  }

  function updateLiveClashRadar() {
    const candidate = getOrganizerCandidate();
    const conflicts = getEventClashes(candidate, state.events);
    const classConflict = getClassConflict(candidate);
    const resultBox = document.getElementById('live-clash-result');
    const summaryBox = document.getElementById('live-slot-summary');

    if (conflicts.length > 0) {
      resultBox.className = 'clash-result-box is-warning';
      resultBox.innerHTML = `
        <div class="clash-status-head">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Clash Warning (${conflicts.length} Competing Slot${conflicts.length > 1 ? 's' : ''})
        </div>
        <p class="clash-status-copy">
          Another club shares the same audience or campus venue during this window. Consider shifting to an open slot like <strong>Sat, Dec 5</strong>.
        </p>
        <ul class="clash-conflict-list">
          ${conflicts
            .map(
              (c) => `
              <li class="clash-conflict-item">
                <strong>${escapeHtml(c.event.title)}</strong>
                <span>${escapeHtml(c.event.club)} · ${formatTime12(c.event.startTime)} – ${formatTime12(c.event.endTime)} · ${escapeHtml(c.event.venue)}</span>
                <span class="clash-reason-tag">Conflict: ${escapeHtml(c.reasons.join(' + '))}</span>
              </li>
            `
            )
            .join('')}
        </ul>
      `;
    } else {
      resultBox.className = 'clash-result-box is-clear';
      resultBox.innerHTML = `
        <div class="clash-status-head">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          Clear Slot Verified
        </div>
        <p class="clash-status-copy">
          No competing club shares <strong>${escapeHtml(candidate.category)}</strong> or <strong>${escapeHtml(candidate.venue)}</strong> on <strong>${escapeHtml(candidate.day)}</strong> between ${formatTime12(candidate.startTime)} and ${formatTime12(candidate.endTime)}.
        </p>
      `;
    }

    summaryBox.innerHTML = `
      <div><strong>Day &amp; Window:</strong> ${escapeHtml(candidate.day)} · ${formatTime12(candidate.startTime)} – ${formatTime12(candidate.endTime)}</div>
      <div><strong>Day-Scholar Reach:</strong> ${isDayScholarFriendly(candidate) ? 'High (ends by 6:00 PM)' : 'Hosteller / Late-Stay Only (ends after 6:00 PM)'}</div>
      <div><strong>Class Timetable Check:</strong> ${classConflict ? `Overlaps ${escapeHtml(classConflict)}` : 'No overlap with sample afternoon lectures'}</div>
    `;
  }

  function handleOrganizerSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('organizer-form-error');
    const titleInput = document.getElementById('org-title');
    const clubInput = document.getElementById('org-club');
    const prereqInput = document.getElementById('org-prereq');

    const title = titleInput.value.trim();
    const club = clubInput.value.trim();
    const prereq = prereqInput.value.trim();

    if (!title || !club || !prereq) {
      errorEl.textContent = 'Please complete Event Title, Organizing Club, and Prerequisites before publishing.';
      errorEl.hidden = false;
      return;
    }

    errorEl.hidden = true;
    const candidate = getOrganizerCandidate();
    const newEvent = {
      id: `evt-${Date.now()}`,
      title: candidate.title,
      club: candidate.club,
      category: candidate.category,
      day: candidate.day,
      startTime: candidate.startTime,
      endTime: candidate.endTime,
      venue: candidate.venue,
      prerequisites: candidate.prerequisites,
      friendsInterested: 5,
      seatsLeft: candidate.seatsLeft,
      description: `Published directly via SignalPulse Club Organizer Portal by ${candidate.club}. Structured campus listing verified against live venue & audience clashes.`
    };

    state.events.unshift(newEvent);
    updateGlobalCounters();
    updateLiveClashRadar();

    titleInput.value = '';
    clubInput.value = '';
    showToast(`Published "${newEvent.title}" to Event Feed & Clash Radar!`);
    switchView('feed');
  }

  // --- View 4: My Saved & Digest ---
  function getCutoffStatus(evt) {
    if (state.commuteCutoff === 'none') {
      return { warn: false, text: 'Hosteller Mode · No commute cutoff applied' };
    }
    const endMins = toMinutes(evt.endTime);
    const cutoffMins = toMinutes(state.commuteCutoff);
    const cutoffLabel = formatTime12(state.commuteCutoff);

    if (endMins > cutoffMins) {
      return {
        warn: true,
        text: `Ends at ${formatTime12(evt.endTime)} — past your ${cutoffLabel} bus cutoff`
      };
    }
    return {
      warn: false,
      text: `Ends by ${formatTime12(evt.endTime)} — fits before ${cutoffLabel} cutoff`
    };
  }

  function renderSavedView() {
    const savedEvents = state.events.filter((e) => state.savedIds.has(e.id));
    document.getElementById('saved-list-count').textContent = String(savedEvents.length);

    const listEl = document.getElementById('saved-events-list');
    const summaryPill = document.getElementById('cutoff-summary-pill');

    const pastCutoffCount = savedEvents.filter((e) => getCutoffStatus(e).warn).length;
    if (state.commuteCutoff === 'none') {
      summaryPill.className = 'cutoff-summary-pill';
      summaryPill.textContent = 'No cutoff active (Hosteller)';
    } else if (pastCutoffCount > 0) {
      summaryPill.className = 'cutoff-summary-pill has-warning';
      summaryPill.textContent = `${pastCutoffCount} saved event${pastCutoffCount > 1 ? 's' : ''} past ${formatTime12(state.commuteCutoff)}`;
    } else {
      summaryPill.className = 'cutoff-summary-pill';
      summaryPill.textContent = `All saved events fit before ${formatTime12(state.commuteCutoff)}`;
    }

    if (savedEvents.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <h3>No events bookmarked yet</h3>
          <p>Tap "Save &amp; Remind Me" on any event in the Event Feed to build your personal LPU planner and weekly digest.</p>
          <button type="button" class="btn btn-primary" id="browse-feed-from-saved">Browse Event Feed</button>
        </div>
      `;
      document.getElementById('browse-feed-from-saved').addEventListener('click', () => switchView('feed'));
    } else {
      listEl.innerHTML = savedEvents
        .map((evt) => {
          const status = getCutoffStatus(evt);
          return `
            <div class="saved-item-card">
              <div class="saved-item-top">
                <div>
                  <span class="badge badge-category">${escapeHtml(evt.category)}</span>
                  <h4 style="margin-top: 0.45rem; font-size: 1.02rem;">${escapeHtml(evt.title)}</h4>
                  <div class="event-club" style="font-size: 0.82rem;">${escapeHtml(evt.club)}</div>
                </div>
              </div>

              <div class="saved-item-meta">
                <span><strong>${escapeHtml(evt.day)}</strong> · ${formatTime12(evt.startTime)} – ${formatTime12(evt.endTime)}</span>
                <span>${escapeHtml(evt.venue)}</span>
              </div>

              <div class="commute-flag ${status.warn ? 'is-warn' : 'is-ok'}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  ${
                    status.warn
                      ? '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'
                      : '<polyline points="20 6 9 17 4 12"/>'
                  }
                </svg>
                <span>${escapeHtml(status.text)}</span>
              </div>

              <div class="saved-item-actions">
                <button type="button" class="btn btn-outline" data-action="open-details" data-id="${escapeHtml(evt.id)}">
                  Details
                </button>
                <button type="button" class="btn btn-saved" data-action="toggle-save" data-id="${escapeHtml(evt.id)}">
                  Remove Bookmark
                </button>
              </div>
            </div>
          `;
        })
        .join('');
    }

    renderDigestPreview(savedEvents, pastCutoffCount);
  }

  function renderDigestPreview(savedEvents, pastCutoffCount) {
    const digestEl = document.getElementById('digest-preview-body');
    const recommendedZeroClash = state.events.find(
      (e) => !state.savedIds.has(e.id) && getEventClashes(e, state.events, e.id).length === 0
    );

    const cutoffDesc =
      state.commuteCutoff === 'none'
        ? 'Hosteller (No Bus Cutoff)'
        : `Day Scholar (${formatTime12(state.commuteCutoff)} Cutoff)`;

    digestEl.innerHTML = `
      <div class="digest-email-header">
        <strong>Subject: Your SignalPulse LPU Week · ${savedEvents.length} Saved Event${savedEvents.length === 1 ? '' : 's'}</strong>
        <span style="color: var(--text-muted); font-size: 0.77rem;">To: student.planner@lpu.in · Profile: ${escapeHtml(cutoffDesc)}</span>
      </div>

      ${
        savedEvents.length > 0
          ? savedEvents
              .map((evt) => {
                const status = getCutoffStatus(evt);
                return `
                  <div class="digest-row">
                    <div class="digest-row-title">${escapeHtml(evt.title)}</div>
                    <div class="digest-row-sub">${escapeHtml(evt.day)} · ${formatTime12(evt.startTime)}–${formatTime12(evt.endTime)} · ${escapeHtml(evt.venue)}</div>
                    ${
                      status.warn
                        ? `<div style="margin-top: 0.25rem; font-size: 0.75rem; font-weight: 700; color: var(--amber-text);">⚠ ${escapeHtml(status.text)}</div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')
          : `<div class="digest-row"><div class="digest-row-sub">You have 0 saved events this week. Bookmark events from the feed to personalize this digest.</div></div>`
      }

      ${
        recommendedZeroClash
          ? `<div class="digest-reco-box">
              <strong>Zero-Clash Pick For You:</strong> ${escapeHtml(recommendedZeroClash.title)} (${escapeHtml(recommendedZeroClash.day)}, ${formatTime12(recommendedZeroClash.startTime)}–${formatTime12(recommendedZeroClash.endTime)} at ${escapeHtml(recommendedZeroClash.venue)})
            </div>`
          : ''
      }

      <div style="font-size: 0.75rem; color: var(--text-muted);">
        Summary: ${savedEvents.length} saved · ${pastCutoffCount} commute alert${pastCutoffCount === 1 ? '' : 's'} · Zero WhatsApp poster clutter.
      </div>
    `;
  }

  // --- Details Modal & Copy Summary ---
  function renderModalSaveButton(eventId) {
    const btn = document.getElementById('modal-save-btn');
    const isSaved = state.savedIds.has(eventId);
    btn.className = `btn ${isSaved ? 'btn-saved' : 'btn-outline'}`;
    btn.textContent = isSaved ? 'Saved · Reminder On' : 'Save & Remind Me';
  }

  function openDetailsModal(eventId) {
    const evt = state.events.find((e) => e.id === eventId);
    if (!evt) return;

    state.modalEventId = eventId;
    const clashes = getEventClashes(evt, state.events, evt.id);
    const classConflict = getClassConflict(evt);
    const modal = document.getElementById('event-modal');

    document.getElementById('modal-badges').innerHTML = `
      <span class="badge badge-category">${escapeHtml(evt.category)}</span>
      ${
        clashes.length > 0
          ? `<span class="badge badge-clash">Evening Clash Alert</span>`
          : `<span class="badge badge-zero">Zero Clash</span>`
      }
    `;

    document.getElementById('modal-title').textContent = evt.title;
    document.getElementById('modal-club').textContent = `Organized by ${evt.club}`;
    document.getElementById('modal-description').textContent = evt.description;

    const banner = document.getElementById('modal-clash-banner');
    banner.hidden = false;
    if (clashes.length > 0) {
      banner.className = 'modal-clash-banner is-warn';
      banner.textContent = `Competes with ${clashes.map((c) => `"${c.event.title}" (${c.reasons.join(' & ')})`).join(', ')}.`;
    } else if (classConflict) {
      banner.className = 'modal-clash-banner is-warn';
      banner.textContent = `Zero club clashes, but overlaps sample timetable: ${classConflict}.`;
    } else {
      banner.className = 'modal-clash-banner is-clear';
      banner.textContent = 'Clear Slot: Zero competing club events and no sample class timetable conflict.';
    }

    document.getElementById('modal-meta-grid').innerHTML = `
      <div class="modal-meta-box">
        <span class="modal-meta-label">Date &amp; Time</span>
        <span class="modal-meta-val">${escapeHtml(evt.day)} · ${formatTime12(evt.startTime)} – ${formatTime12(evt.endTime)}</span>
      </div>
      <div class="modal-meta-box">
        <span class="modal-meta-label">Campus Venue</span>
        <span class="modal-meta-val">${escapeHtml(evt.venue)}</span>
      </div>
      <div class="modal-meta-box">
        <span class="modal-meta-label">Prerequisites &amp; Entry Fee</span>
        <span class="modal-meta-val">${escapeHtml(evt.prerequisites)}</span>
      </div>
      <div class="modal-meta-box">
        <span class="modal-meta-label">Interest &amp; Availability</span>
        <span class="modal-meta-val">${evt.friendsInterested} friends interested · ${evt.seatsLeft} seats left</span>
      </div>
    `;

    renderModalSaveButton(eventId);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeDetailsModal() {
    document.getElementById('event-modal').hidden = true;
    document.body.style.overflow = '';
    state.modalEventId = null;
  }

  async function copyCleanSummary(eventId) {
    const evt = state.events.find((e) => e.id === eventId);
    if (!evt) return;

    const clashes = getEventClashes(evt, state.events, evt.id);
    const clashText =
      clashes.length > 0
        ? `Clash Alert: Overlaps with ${clashes.map((c) => c.event.title).join(', ')}`
        : 'Clash Status: Zero Clash Verified';

    const summary = [
      `[SignalPulse LPU] ${evt.title}`,
      `Club: ${evt.club} (${evt.category})`,
      `When: ${evt.day}, ${formatTime12(evt.startTime)} – ${formatTime12(evt.endTime)}`,
      `Where: ${evt.venue}`,
      `Requirements: ${evt.prerequisites}`,
      `Seats Left: ${evt.seatsLeft} | ${evt.friendsInterested} friends interested`,
      clashText
    ].join('\n');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summary);
      } else {
        const ta = document.createElement('textarea');
        ta.value = summary;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast('Clean event summary copied to clipboard!');
    } catch {
      showToast('Summary prepared (clipboard permission unavailable in this browser context).', 'warning');
    }
  }

  // --- Event Listeners ---
  function bindEvents() {
    // Sticky Nav Tabs
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchView(tab.dataset.view));
    });

    document.getElementById('brand-home-btn').addEventListener('click', () => switchView('feed'));

    // Search Input
    const searchInput = document.getElementById('feed-search');
    const clearSearchBtn = document.getElementById('clear-search-btn');

    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      clearSearchBtn.hidden = state.searchQuery.length === 0;
      renderFeed();
    });

    clearSearchBtn.addEventListener('click', () => {
      state.searchQuery = '';
      searchInput.value = '';
      clearSearchBtn.hidden = true;
      searchInput.focus();
      renderFeed();
    });

    // Filter Pills
    document.getElementById('feed-filter-pills').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.activeFilter = btn.dataset.filter;
      document.querySelectorAll('.filter-pill').forEach((p) => {
        p.classList.toggle('is-active', p === btn);
      });
      renderFeed();
    });

    // Delegated Card / Timeline / Saved Actions
    document.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        const { action, id } = actionBtn.dataset;
        if (action === 'toggle-save') toggleSaveEvent(id);
        if (action === 'open-details') openDetailsModal(id);
        return;
      }

      const scheduleDayBtn = e.target.closest('[data-schedule-day]');
      if (scheduleDayBtn) {
        document.getElementById('org-day').value = scheduleDayBtn.dataset.scheduleDay;
        switchView('organizer');
      }
    });

    // Clash Radar Toggle
    document.querySelectorAll('[data-radar-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.radarFilter = btn.dataset.radarFilter;
        document.querySelectorAll('[data-radar-filter]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        renderRadar();
      });
    });

    // Organizer Form Live Clash Listeners & Submit
    ['org-title', 'org-club', 'org-category', 'org-day', 'org-time-window', 'org-venue'].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener('input', updateLiveClashRadar);
      el.addEventListener('change', updateLiveClashRadar);
    });
    document.getElementById('organizer-form').addEventListener('submit', handleOrganizerSubmit);

    // Commute Cutoff Selector
    document.getElementById('cutoff-options').addEventListener('click', (e) => {
      const btn = e.target.closest('.cutoff-btn');
      if (!btn) return;
      state.commuteCutoff = btn.dataset.cutoff;
      document.querySelectorAll('.cutoff-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-checked', String(active));
      });
      renderSavedView();
    });

    // Simulate Sending Weekly Digest
    document.getElementById('send-digest-btn').addEventListener('click', () => {
      const count = state.savedIds.size;
      showToast(
        `Sunday Personalized Weekly Digest (${count} event${count === 1 ? '' : 's'}) simulated & queued for Sunday 8:00 AM!`
      );
    });

    // Modal Controls
    document.getElementById('modal-close-btn').addEventListener('click', closeDetailsModal);
    document.getElementById('event-modal').addEventListener('click', (e) => {
      if (e.target.id === 'event-modal') closeDetailsModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('event-modal').hidden) {
        closeDetailsModal();
      }
    });

    document.getElementById('modal-save-btn').addEventListener('click', () => {
      if (state.modalEventId) toggleSaveEvent(state.modalEventId);
    });
    document.getElementById('modal-copy-btn').addEventListener('click', () => {
      if (state.modalEventId) copyCleanSummary(state.modalEventId);
    });
  }

  // --- Init ---
  function init() {
    bindEvents();
    renderFeed();
    updateLiveClashRadar();
  }

  init();
})();
