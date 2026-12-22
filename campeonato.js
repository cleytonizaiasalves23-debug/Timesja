const STORAGE_KEY = 'volei_campeonato_ativo';

const champBadge = document.getElementById('champBadge');
const championBanner = document.getElementById('championBanner');
const championshipContent = document.getElementById('championshipContent');
const resetScoresBtn = document.getElementById('resetScoresBtn');
const bracketVisual = document.getElementById('bracketVisual');
const bracketContent = document.getElementById('bracketContent');

let champ = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(champ));
}

function ensureMatchFields(match) {
  if (match.setsA === undefined) match.setsA = '';
  if (match.setsB === undefined) match.setsB = '';
  if (match.livePtsA === undefined) match.livePtsA = '';
  if (match.livePtsB === undefined) match.livePtsB = '';
  if (match.status === undefined) match.status = 'pending';
}

function parseScore(val) {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.floor(num);
}

function getMatchStatus(match) {
  ensureMatchFields(match);
  const sA = parseScore(match.setsA);
  const sB = parseScore(match.setsB);

  if (sA === null && sB === null) {
    return match.status === 'live' ? 'live' : 'pending';
  }

  if (sA === null || sB === null) return 'live';

  if (match.status === 'finished' && sA !== sB) {
    return 'finished';
  }

  if (match.status === 'live') {
    return 'live';
  }

  return sA === sB ? 'live' : 'finished';
}

function getWinner(match) {
  if (!match || !match.teamA || !match.teamB) return null;
  if (match.teamA.id === 0 || match.teamB.id === 0) return null;
  if (getMatchStatus(match) !== 'finished') return null;

  const sA = parseScore(match.setsA);
  const sB = parseScore(match.setsB);
  if (sA === null || sB === null || sA === sB) return null;

  return sA > sB ? match.teamA : match.teamB;
}

function computeGroupStandings(group) {
  const stats = new Map();
  group.teams.forEach((team) => {
    stats.set(team.id, { team, wins: 0, losses: 0, setsFor: 0, setsAgainst: 0 });
  });

  group.matches.forEach((m) => {
    if (getMatchStatus(m) !== 'finished') return;

    const sA = parseScore(m.setsA);
    const sB = parseScore(m.setsB);
    if (sA === null || sB === null || sA === sB) return;

    const stA = stats.get(m.teamA.id);
    const stB = stats.get(m.teamB.id);
    if (!stA || !stB) return;

    stA.setsFor += sA;
    stA.setsAgainst += sB;
    stB.setsFor += sB;
    stB.setsAgainst += sA;

    if (sA > sB) {
      stA.wins++;
      stB.losses++;
    } else {
      stB.wins++;
      stA.losses++;
    }
  });

  return [...stats.values()].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    const diffA = a.setsFor - a.setsAgainst;
    const diffB = b.setsFor - b.setsAgainst;
    if (diffB !== diffA) return diffB - diffA;
    return b.setsFor - a.setsFor;
  });
}

function syncBracket() {
  if (!champ || !Array.isArray(champ.knockoutMatches) || !champ.knockoutMatches.length) return;

  if (champ.structure === 'groups-knockout' && champ.groups?.length >= 2) {
    const stA = computeGroupStandings(champ.groups[0]);
    const stB = computeGroupStandings(champ.groups[1]);
    const allGroupDone = champ.groups.every((g) =>
      g.matches.every((m) => getWinner(m) !== null)
    );

    const semi1 = champ.knockoutMatches.find((m) => m.round === 1 && m.index === 0);
    const semi2 = champ.knockoutMatches.find((m) => m.round === 1 && m.index === 1);

    if (semi1 && semi2) {
      if (allGroupDone && stA[0] && stB[1] && stB[0] && stA[1]) {
        semi1.teamA = stA[0].team;
        semi1.teamB = stB[1].team;
        semi2.teamA = stB[0].team;
        semi2.teamB = stA[1].team;
      } else {
        semi1.teamA = { id: 0, name: '1º Grupo A' };
        semi1.teamB = { id: 0, name: '2º Grupo B' };
        semi2.teamA = { id: 0, name: '1º Grupo B' };
        semi2.teamB = { id: 0, name: '2º Grupo A' };
      }
    }
  }

  const maxRound = Math.max(...champ.knockoutMatches.map((m) => m.round));
  for (let r = 1; r < maxRound; r++) {
    const current = champ.knockoutMatches.filter((m) => m.round === r);
    const next = champ.knockoutMatches.filter((m) => m.round === r + 1);
    next.forEach((nm, idx) => {
      const m1 = current[idx * 2];
      const m2 = current[idx * 2 + 1];
      const w1 = getWinner(m1);
      const w2 = getWinner(m2);
      nm.teamA = w1 || null;
      nm.teamB = w2 || null;
    });
  }
}

function renderManualMatch(m) {
  ensureMatchFields(m);

  const nameA = escapeHtml(m.teamA ? m.teamA.name : 'A definir');
  const nameB = escapeHtml(m.teamB ? m.teamB.name : 'A definir');
  const disabled = !m.teamA || !m.teamB || m.teamA.id === 0 || m.teamB.id === 0 ? 'disabled' : '';
  const status = getMatchStatus(m);
  const winner = getWinner(m);

  const sA = parseScore(m.setsA);
  const sB = parseScore(m.setsB);
  const isTie = sA !== null && sB !== null && sA === sB;

  const badgeHtml =
    status === 'live'
      ? `<span class="live-pill">${isTie ? 'LIVE · SEM EMPATE NO VÔLEI' : 'LIVE'}</span>`
      : status === 'finished'
        ? '<span class="done-pill">FINAL</span>'
        : '';

  const canFinish = !disabled && sA !== null && sB !== null && sA !== sB;

  const livePtsText =
    m.livePtsA !== '' || m.livePtsB !== ''
      ? `Parcial: ${escapeHtml(m.livePtsA || 0)} x ${escapeHtml(m.livePtsB || 0)}`
      : 'Placar livre';

  return `
    <div class="match-item-manual status-${status}">
      <div class="match-label">${escapeHtml(m.label)} ${badgeHtml}</div>
      <div class="team-side">
        <span class="${winner && m.teamA && winner.id === m.teamA.id ? 'winner-name' : ''}">${nameA}</span>
      </div>
      <div class="score-inputs">
        <input type="number" min="0" step="1" class="score-input" placeholder="0"
          value="${escapeHtml(m.setsA)}" data-match-id="${escapeHtml(m.id)}" data-side="A" ${disabled} />
        <span class="match-vs">x</span>
        <input type="number" min="0" step="1" class="score-input" placeholder="0"
          value="${escapeHtml(m.setsB)}" data-match-id="${escapeHtml(m.id)}" data-side="B" ${disabled} />
      </div>
      <div class="team-side right">
        <span class="${winner && m.teamB && winner.id === m.teamB.id ? 'winner-name' : ''}">${nameB}</span>
      </div>
      <div class="live-bar">
        <div class="live-pts-inputs">
          <span>${livePtsText}</span>
          <input type="number" min="0" step="1" class="live-pts-input" placeholder="A"
            value="${escapeHtml(m.livePtsA)}" data-match-id="${escapeHtml(m.id)}" data-pts-side="A" ${disabled} />
          <input type="number" min="0" step="1" class="live-pts-input" placeholder="B"
            value="${escapeHtml(m.livePtsB)}" data-match-id="${escapeHtml(m.id)}" data-pts-side="B" ${disabled} />
        </div>
        <div class="match-actions">
          <button type="button" class="btn-mini-live" data-action="live" data-match-id="${escapeHtml(m.id)}" ${disabled}>
            LIVE
          </button>
          <button type="button" class="btn-mini-finish" data-action="finish" data-match-id="${escapeHtml(m.id)}" ${canFinish ? '' : 'disabled'}>
            Finalizar
          </button>
        </div>
      </div>
    </div>`;
}

function renderVisualBracket() {
  if (!bracketContent || !bracketVisual) return;

  if (!champ || !champ.knockoutMatches?.length) {
    bracketVisual.classList.add('hidden');
    bracketContent.innerHTML = '';
    return;
  }

  bracketVisual.classList.remove('hidden');

  const maxRound = Math.max(...champ.knockoutMatches.map((m) => m.round));
  const finalMatch =
    champ.knockoutMatches.find((m) => m.round === maxRound) ||
    champ.knockoutMatches[champ.knockoutMatches.length - 1];
  const champion = getWinner(finalMatch);

  const roundsHtml = Array.from({ length: maxRound }, (_, index) => {
    const round = index + 1;
    const matches = champ.knockoutMatches.filter((m) => m.round === round);

    let title = `Rodada ${round}`;
    if (round === maxRound) title = 'Final';
    else if (round === maxRound - 1) title = 'Semifinal';
    else if (round === maxRound - 2) title = 'Quartas de final';

    return `
      <div class="bracket-round">
        <h3>${title}</h3>
        ${matches
          .map((match) => {
            ensureMatchFields(match);
            const status = getMatchStatus(match);
            const winner = getWinner(match);
            const nameA = escapeHtml(match.teamA?.name || 'A definir');
            const nameB = escapeHtml(match.teamB?.name || 'A definir');
            const winA = winner && match.teamA && winner.id === match.teamA.id;
            const winB = winner && match.teamB && winner.id === match.teamB.id;
            const tag = status === 'live' ? ' · LIVE' : status === 'finished' ? ' · FINAL' : '';

            return `
              <div class="bracket-match">
                <small>${escapeHtml(match.label)}${tag}</small>
                <div class="bracket-team ${winA ? 'winner' : ''}">
                  <span>${nameA}</span>
                  <span class="score">${match.setsA === '' ? '-' : escapeHtml(match.setsA)}</span>
                </div>
                <div class="bracket-team ${winB ? 'winner' : ''}">
                  <span>${nameB}</span>
                  <span class="score">${match.setsB === '' ? '-' : escapeHtml(match.setsB)}</span>
                </div>
              </div>`;
          })
          .join('')}
      </div>`;
  }).join('');

  const championHtml = `
    <div class="bracket-champion">
      <h3>Campeão</h3>
      <div>${champion ? escapeHtml(champion.name) : 'A definir'}</div>
    </div>`;

  bracketContent.innerHTML = roundsHtml + championHtml;
}

function findMatchById(id) {
  for (const m of champ.knockoutMatches || []) {
    if (m.id === id) return m;
  }
  for (const g of champ.groups || []) {
    for (const m of g.matches || []) {
      if (m.id === id) return m;
    }
  }
  return null;
}

function render() {
  if (!champ) {
    championBanner.textContent = 'Nenhum campeonato encontrado.';
    championshipContent.innerHTML =
      '<div class="alert-box">Volte à página inicial, monte os times e clique em <strong>Gerar campeonato</strong>.</div>';
    bracketVisual?.classList.add('hidden');
    return;
  }

  const structLabel = champ.structure === 'groups-knockout' ? 'Grupos + Mata-mata' : 'Mata-mata';
  const formatLabel = champ.format === 2 ? 'Dupla' : champ.format === 4 ? 'Quarteto' : 'Sexteto';
  champBadge.textContent = `${structLabel} · ${formatLabel}`;

  syncBracket();

  const maxRound = Math.max(...champ.knockoutMatches.map((m) => m.round));
  const finalMatch =
    champ.knockoutMatches.find((m) => m.round === maxRound) ||
    champ.knockoutMatches[champ.knockoutMatches.length - 1];
  const champion = getWinner(finalMatch);

  const allMatches = [
    ...(champ.groups || []).flatMap((g) => g.matches),
    ...(champ.knockoutMatches || []),
  ];
  const liveCount = allMatches.filter((m) => getMatchStatus(m) === 'live').length;

  championBanner.textContent = champion
    ? `Campeão: ${champion.name}!`
    : liveCount > 0
      ? `${liveCount} partida(s) em LIVE · Digite os placares que quiser.`
      : 'Preencha os placares que quiser para atualizar a tabela e o chaveamento.';

  let html = '';

  if (champ.structure === 'groups-knockout') {
    html += `
      <div class="phase-block">
        <h3>Fase de grupos</h3>
        <div class="groups-grid">
          ${champ.groups
            .map((g) => {
              const rows = computeGroupStandings(g);
              return `
                <div class="group-card">
                  <h4>${escapeHtml(g.name)}</h4>
                  <table class="standings-table">
                    <thead>
                      <tr><th>Time</th><th>V</th><th>D</th><th>S+</th><th>S-</th></tr>
                    </thead>
                    <tbody>
                      ${rows
                        .map(
                          (r, idx) => `
                        <tr>
                          <td>${idx + 1}. ${escapeHtml(r.team.name)}</td>
                          <td>${r.wins}</td>
                          <td>${r.losses}</td>
                          <td>${r.setsFor}</td>
                          <td>${r.setsAgainst}</td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`;
            })
            .join('')}
        </div>
        <div class="match-list">
          ${champ.groups.flatMap((g) => g.matches).map((m) => renderManualMatch(m)).join('')}
        </div>
      </div>`;
  }

  html += `
    <div class="phase-block">
      <h3>Lançamento do mata-mata</h3>
      <div class="match-list">
        ${champ.knockoutMatches.map((m) => renderManualMatch(m)).join('')}
      </div>
    </div>`;

  championshipContent.innerHTML = html;
  renderVisualBracket();

  championshipContent.querySelectorAll('.score-input').forEach((input) => {
    input.addEventListener('change', (e) => {
      const m = findMatchById(e.target.dataset.matchId);
      if (!m) return;

      const side = e.target.dataset.side;
      const parsed = parseScore(e.target.value);
      m[side === 'A' ? 'setsA' : 'setsB'] = parsed === null ? '' : String(parsed);

      const sA = parseScore(m.setsA);
      const sB = parseScore(m.setsB);
      if (sA === null && sB === null) {
        m.status = 'pending';
      } else if (sA !== null && sB !== null && sA !== sB && m.status !== 'live') {
        m.status = 'finished';
      } else {
        m.status = 'live';
      }

      saveState();
      render();
    });
  });

  championshipContent.querySelectorAll('.live-pts-input').forEach((input) => {
    input.addEventListener('change', (e) => {
      const m = findMatchById(e.target.dataset.matchId);
      if (!m) return;

      const side = e.target.dataset.ptsSide;
      const parsed = parseScore(e.target.value);
      m[side === 'A' ? 'livePtsA' : 'livePtsB'] = parsed === null ? '' : String(parsed);
      if (m.status !== 'finished') m.status = 'live';

      saveState();
      render();
    });
  });

  championshipContent.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const m = findMatchById(e.target.dataset.matchId);
      if (!m) return;

      if (e.target.dataset.action === 'live') {
        m.status = 'live';
      } else if (e.target.dataset.action === 'finish') {
        const sA = parseScore(m.setsA);
        const sB = parseScore(m.setsB);
        if (sA !== null && sB !== null && sA !== sB) {
          m.status = 'finished';
        }
      }

      saveState();
      render();
    });
  });
}

resetScoresBtn?.addEventListener('click', () => {
  if (!champ) return;
  champ.groups?.forEach((g) =>
    g.matches.forEach((m) => {
      m.setsA = '';
      m.setsB = '';
      m.livePtsA = '';
      m.livePtsB = '';
      m.status = 'pending';
    })
  );
  champ.knockoutMatches?.forEach((m) => {
    m.setsA = '';
    m.setsB = '';
    m.livePtsA = '';
    m.livePtsB = '';
    m.status = 'pending';
  });
  saveState();
  render();
});

render();