const STORAGE_KEY = 'volei_campeonato_ativo';
const PELADA_STORAGE_KEY = 'volei_pelada_standings';

const state = {
  mode: 'campeonato', // 'pelada' | 'campeonato'
  structure: 'groups-knockout', // 'groups-knockout' | 'knockout'
  format: 6,
  teamCount: 4,
  championship: null,
};

const formatNotes = {
  2: '2 jogadores por time. Vôlei de praia ou dupla rápida.',
  4: '4 jogadores por time. Dinâmica equilibrada para quadra reduzida.',
  6: '6 jogadores por time. O clássico da quadra oficial.',
};

const structureNotes = {
  'groups-knockout': 'Divide em grupos. Preencha os placares para classificar os melhores ao mata-mata.',
  knockout: 'Eliminação direta. Preencha os placares de cada fase até definir o campeão.',
};

const modeBadge = document.getElementById('modeBadge');
const formatNote = document.getElementById('formatNote');
const structureNote = document.getElementById('structureNote');
const championshipStructureBlock = document.getElementById('championshipStructureBlock');
const teamsGrid = document.getElementById('teamsGrid');
const teamCountSelect = document.getElementById('teamCount');
const actionBtn = document.getElementById('actionBtn') || document.getElementById('simulateBtn');
const clearBtn = document.getElementById('clearBtn');
const fillExampleBtn = document.getElementById('fillExampleBtn');
const resultsSection = document.getElementById('resultsSection');
const resultsTitle = document.getElementById('resultsTitle');
const resultsContent = document.getElementById('resultsContent');
const championBanner = document.getElementById('championBanner');
const step2Title = document.getElementById('step2Title');
const step2Subtitle = document.getElementById('step2Subtitle');
const teamCountWrap = document.getElementById('teamCountWrap');
const playerCountWrap = document.getElementById('playerCountWrap');
const playerCountInput = document.getElementById('playerCount');

let peladaStandings = [];
let peladaMeta = null;
let peladaSortByRank = false;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function savePeladaState() {
  try {
    const payload = {
      format: state.format,
      teams: peladaStandings,
      meta: peladaMeta,
    };
    localStorage.setItem(PELADA_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Não foi possível salvar a pelada no localStorage:', err);
  }
}

function loadPeladaState() {
  try {
    const raw = localStorage.getItem(PELADA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.teams) || parsed.teams.length === 0) return null;
    return parsed;
  } catch (err) {
    console.warn('Não foi possível ler a pelada do localStorage:', err);
    return null;
  }
}

function clearPeladaState() {
  peladaStandings = [];
  peladaMeta = null;
  peladaSortByRank = false;
  try {
    localStorage.removeItem(PELADA_STORAGE_KEY);
  } catch (err) {
    console.warn('Não foi possível limpar a pelada do localStorage:', err);
  }
}

function updateUI() {
  const isPelada = state.mode === 'pelada';
  const modeLabel = isPelada ? 'Pelada' : 'Campeonato';
  const formatLabel = state.format === 2 ? 'Dupla' : state.format === 4 ? 'Quarteto' : 'Sexteto';
  const structLabel = state.structure === 'groups-knockout' ? 'Grupos + Mata-mata' : 'Mata-mata';

  championshipStructureBlock?.classList.toggle('hidden', isPelada);
  teamCountWrap?.classList.toggle('hidden', isPelada);
  playerCountWrap?.classList.toggle('hidden', !isPelada);

  if (step2Title) {
    step2Title.textContent = isPelada ? '2. Cadastre os jogadores' : '2. Monte os times';
  }
  if (step2Subtitle) {
    step2Subtitle.textContent = isPelada
      ? 'Informe nome, nível (1 a 5) e sexo. O sorteio equilibra níveis, prioriza cotas de mulheres e evita times com 4+ homens.'
      : 'Dê nome a cada time e ao seu elenco. O nível (1 a 5) define o peso no torneio.';
  }

  if (modeBadge) {
    modeBadge.textContent = isPelada
      ? `${modeLabel} · ${formatLabel}`
      : `${modeLabel} · ${structLabel} · ${formatLabel}`;
  }

  if (formatNote) formatNote.textContent = formatNotes[state.format];
  if (structureNote) structureNote.textContent = structureNotes[state.structure];
  if (actionBtn) actionBtn.textContent = isPelada ? 'Sortear times da pelada' : 'Gerar campeonato';
}

function renderTeams() {
  if (!teamsGrid) return;
  teamsGrid.innerHTML = '';

  if (state.mode === 'pelada') {
    const totalPlayers = Math.max(2, Number(playerCountInput?.value) || 12);
    const card = document.createElement('div');
    card.className = 'team-card';
    card.style.gridColumn = '1 / -1';

    const tag = document.createElement('span');
    tag.className = 'team-tag';
    tag.textContent = `LISTA DE PARTICIPANTES (${totalPlayers})`;
    card.appendChild(tag);

    const list = document.createElement('div');
    list.className = 'players-list-grid';
    list.style.display = 'grid';
    list.style.gridTemplateColumns = 'repeat(auto-fit, minmax(260px, 1fr))';
    list.style.gap = '10px';

    for (let p = 0; p < totalPlayers; p++) {
      const row = document.createElement('div');
      row.className = 'player-row pelada-row';

      const playerInput = document.createElement('input');
      playerInput.type = 'text';
      playerInput.className = 'pelada-player-name';
      playerInput.placeholder = `Jogador ${p + 1}`;

      const levelSelect = document.createElement('select');
      levelSelect.className = 'pelada-player-level';
      for (let lvl = 1; lvl <= 5; lvl++) {
        const opt = document.createElement('option');
        opt.value = lvl;
        opt.textContent = `Nível ${lvl}`;
        if (lvl === 3) opt.selected = true;
        levelSelect.appendChild(opt);
      }

      const genderSelect = document.createElement('select');
      genderSelect.className = 'pelada-player-gender';
      genderSelect.innerHTML = `
        <option value="M">Masc</option>
        <option value="F">Fem</option>
      `;

      row.append(playerInput, levelSelect, genderSelect);
      list.appendChild(row);
    }

    card.appendChild(list);
    teamsGrid.appendChild(card);
    return;
  }

  for (let t = 0; t < state.teamCount; t++) {
    const card = document.createElement('div');
    card.className = 'team-card';
    card.dataset.teamIndex = t;

    const tag = document.createElement('span');
    tag.className = 'team-tag';
    tag.textContent = `TIME ${String(t + 1).padStart(2, '0')}`;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'team-name';
    nameInput.placeholder = 'Nome do time';

    card.append(tag, nameInput);

    for (let p = 0; p < state.format; p++) {
      const row = document.createElement('div');
      row.className = 'player-row';

      const playerInput = document.createElement('input');
      playerInput.type = 'text';
      playerInput.className = 'player-name';
      playerInput.placeholder = `Jogador ${p + 1}`;

      const levelSelect = document.createElement('select');
      levelSelect.className = 'player-level';
      for (let lvl = 1; lvl <= 5; lvl++) {
        const opt = document.createElement('option');
        opt.value = lvl;
        opt.textContent = `Nível ${lvl}`;
        if (lvl === 3) opt.selected = true;
        levelSelect.appendChild(opt);
      }

      row.append(playerInput, levelSelect);
      card.appendChild(row);
    }

    teamsGrid.appendChild(card);
  }
}

function collectTeams() {
  return [...document.querySelectorAll('.team-card')].map((card, i) => {
    const name = card.querySelector('.team-name')?.value.trim() || `Time ${i + 1}`;
    const levels = [...card.querySelectorAll('.player-level')].map((s) => Number(s.value));
    const avg = levels.reduce((a, b) => a + b, 0) / Math.max(levels.length, 1);
    return { id: i + 1, name, avg };
  });
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ===========================
   MODO PELADA (Sorteio misto + nível + classificação V/D)
=========================== */
function distributeSnakeStrictCap(players, teams, genderKey, capPerTeam = Infinity) {
  const sorted = shuffle(players).sort((a, b) => b.level - a.level);
  let direction = 1;
  let teamIdx = 0;

  for (const player of sorted) {
    let placed = false;

    for (let attempt = 0; attempt < teams.length * 2; attempt++) {
      const candidate = teams[teamIdx];
      const currentGenderCount = candidate.players.filter((p) => p.gender === genderKey).length;
      const underTeamSize = candidate.players.length < state.format;

      if (currentGenderCount < capPerTeam && underTeamSize) {
        candidate.players.push(player);
        placed = true;
        break;
      }

      if (direction === 1) {
        if (teamIdx === teams.length - 1) direction = -1;
        else teamIdx++;
      } else {
        if (teamIdx === 0) direction = 1;
        else teamIdx--;
      }
    }

    if (!placed) {
      const fallback = [...teams].sort((a, b) => a.players.length - b.players.length)[0];
      fallback.players.push(player);
    }

    if (direction === 1) {
      if (teamIdx === teams.length - 1) direction = -1;
      else teamIdx++;
    } else {
      if (teamIdx === 0) direction = 1;
      else teamIdx--;
    }
  }
}

function rebalanceMenCap(teams, maxMen = 3) {
  const countMen = (t) => t.players.filter((p) => p.gender === 'M').length;

  for (let pass = 0; pass < 40; pass++) {
    const overloaded = teams.find((t) => countMen(t) > maxMen);
    if (!overloaded) break;

    const manIdx = overloaded.players.findIndex((p) => p.gender === 'M');
    if (manIdx === -1) break;

    const donorTeam = teams.find((t) => t !== overloaded && countMen(t) < maxMen);
    if (donorTeam) {
      const [man] = overloaded.players.splice(manIdx, 1);
      donorTeam.players.push(man);
      continue;
    }

    const womanDonor = teams.find((t) => t !== overloaded && t.players.some((p) => p.gender === 'F'));
    if (womanDonor) {
      const womanIdx = womanDonor.players.findIndex((p) => p.gender === 'F');
      const [man] = overloaded.players.splice(manIdx, 1);
      const [woman] = womanDonor.players.splice(womanIdx, 1);
      overloaded.players.push(woman);
      womanDonor.players.push(man);
      continue;
    }

    break;
  }
}

function renderPeladaResults() {
  if (!resultsContent || !peladaStandings.length) return;

  const rankedOrder = [...peladaStandings].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.losses - b.losses;
  });
  const posMap = new Map(rankedOrder.map((team, idx) => [team.id, idx + 1]));
  const rows = peladaSortByRank ? rankedOrder : [...peladaStandings];

  const teamsHtml = peladaStandings
    .map((t) => {
      const avg =
        t.players.reduce((acc, p) => acc + Number(p.level || 3), 0) / Math.max(t.players.length, 1);
      const fCount = t.players.filter((p) => p.gender === 'F').length;
      const mCount = t.players.length - fCount;
      return `
        <div class="group-card">
          <h4>${escapeHtml(t.name)} · Média ${avg.toFixed(1)} (${mCount}M / ${fCount}F)</h4>
          <table class="standings-table">
            <thead>
              <tr><th>Jogador</th><th>Sexo</th><th>Nível</th></tr>
            </thead>
            <tbody>
              ${t.players
                .map(
                  (p) =>
                    `<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.gender)}</td><td>${escapeHtml(p.level)}</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`;
    })
    .join('');

  const standingsHtml = `
    <div class="phase-block">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;">
        <h3 style="margin:0;">Classificação da pelada</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-secondary" id="peladaToggleSortBtn">
            ${peladaSortByRank ? 'Ordem: Classificação' : 'Ordenar por V/D'}
          </button>
          <button type="button" class="btn-outline" id="peladaResetStatsBtn">
            Zerar V/D
          </button>
        </div>
      </div>
      <div class="group-card">
        <table class="standings-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Time</th>
              <th>V</th>
              <th>D</th>
              <th>Vitória</th>
              <th>Derrota</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((t) => {
                const pos = posMap.get(t.id) || 1;
                return `
                  <tr>
                    <td>${pos}º</td>
                    <td><strong>${escapeHtml(t.name)}</strong></td>
                    <td>${t.wins}</td>
                    <td>${t.losses}</td>
                    <td>
                      <div style="display:inline-flex;gap:4px;">
                        <button type="button" class="btn-secondary" style="min-height:30px;padding:2px 8px;font-size:0.75rem;" data-pelada-id="${escapeHtml(t.id)}" data-stat="wins" data-delta="1">+1</button>
                        <button type="button" class="btn-secondary" style="min-height:30px;padding:2px 7px;font-size:0.75rem;" data-pelada-id="${escapeHtml(t.id)}" data-stat="wins" data-delta="-1">-1</button>
                      </div>
                    </td>
                    <td>
                      <div style="display:inline-flex;gap:4px;">
                        <button type="button" class="btn-secondary" style="min-height:30px;padding:2px 8px;font-size:0.75rem;" data-pelada-id="${escapeHtml(t.id)}" data-stat="losses" data-delta="1">+1</button>
                        <button type="button" class="btn-secondary" style="min-height:30px;padding:2px 7px;font-size:0.75rem;" data-pelada-id="${escapeHtml(t.id)}" data-stat="losses" data-delta="-1">-1</button>
                      </div>
                    </td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  resultsContent.innerHTML = `
    <div class="phase-block">
      <h3>Times sorteados</h3>
      <div class="groups-grid">${teamsHtml}</div>
    </div>
    ${standingsHtml}`;

  resultsContent.querySelectorAll('[data-pelada-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.peladaId;
      const stat = btn.dataset.stat;
      const delta = Number(btn.dataset.delta);
      const team = peladaStandings.find((t) => t.id === id);
      if (!team) return;

      team[stat] = Math.max(0, Number(team[stat] || 0) + delta);
      savePeladaState();
      renderPeladaResults();
    });
  });

  document.getElementById('peladaToggleSortBtn')?.addEventListener('click', () => {
    peladaSortByRank = !peladaSortByRank;
    renderPeladaResults();
  });

  document.getElementById('peladaResetStatsBtn')?.addEventListener('click', () => {
    peladaStandings.forEach((t) => {
      t.wins = 0;
      t.losses = 0;
    });
    peladaSortByRank = false;
    savePeladaState();
    renderPeladaResults();
  });

  if (resultsTitle) resultsTitle.textContent = 'Pelada · Times e Classificação';
  if (championBanner && peladaMeta) {
    championBanner.textContent = `${peladaMeta.playerCount} jogadores em ${peladaStandings.length} times · ${peladaMeta.quotaNote}.`;
  }
  resultsSection?.classList.remove('hidden');
}

function restorePeladaIfSaved() {
  const saved = loadPeladaState();
  if (!saved) return;

  peladaStandings = saved.teams.map((t, idx) => ({
    id: t.id || `pelada-${idx + 1}`,
    name: t.name || `Time ${String(idx + 1).padStart(2, '0')}`,
    players: Array.isArray(t.players) ? t.players : [],
    wins: Math.max(0, Number(t.wins || 0)),
    losses: Math.max(0, Number(t.losses || 0)),
  }));
  peladaMeta = saved.meta || {
    playerCount: peladaStandings.reduce((acc, t) => acc + t.players.length, 0),
    quotaNote: 'Restaurado do navegador',
  };

  if (state.mode === 'pelada') {
    renderPeladaResults();
  }
}

function runPeladaSimulation() {
  try {
    const nameInputs = [...document.querySelectorAll('.pelada-player-name')];
    const levelSelects = [...document.querySelectorAll('.pelada-player-level')];
    const genderSelects = [...document.querySelectorAll('.pelada-player-gender')];

    if (!nameInputs.length) {
      if (championBanner) championBanner.textContent = 'Cadastre os jogadores da pelada antes de sortear.';
      resultsSection?.classList.remove('hidden');
      return;
    }

    const players = nameInputs.map((input, i) => ({
      name: input.value.trim() || `Jogador ${i + 1}`,
      level: Number(levelSelects[i]?.value || 3),
      gender: genderSelects[i]?.value || 'M',
    }));

    const numTeams = Math.max(2, Math.floor(players.length / state.format));
    let teams = Array.from({ length: numTeams }, (_, i) => ({
      id: `pelada-${i + 1}`,
      name: `Time ${String(i + 1).padStart(2, '0')}`,
      players: [],
      wins: 0,
      losses: 0,
    }));

    const women = players.filter((p) => p.gender === 'F');
    const men = players.filter((p) => p.gender === 'M');

    let womenCap = Infinity;
    let quotaNote = 'Distribuição livre por nível';

    if (women.length >= numTeams * 2) {
      womenCap = 2;
      quotaNote = 'Cota estrita: até 2 mulheres por time';
    } else if (women.length >= numTeams) {
      womenCap = 1;
      quotaNote = 'Cota aplicada: 1 mulher por time (sem mulheres suficientes para 2 em todos)';
    } else if (women.length > 0) {
      quotaNote = 'Mulheres distribuídas de forma equilibrada (abaixo de 1 por time)';
    }

    distributeSnakeStrictCap(women, teams, 'F', womenCap);
    distributeSnakeStrictCap(men, teams, 'M', Infinity);

    const menLimit = state.format >= 6 ? 3 : Math.max(1, state.format - 1);
    if (men.length <= numTeams * menLimit) {
      rebalanceMenCap(teams, menLimit);
    }

    teams = shuffle(teams).map((t, i) => ({
      ...t,
      id: `pelada-${i + 1}`,
      name: `Time ${String(i + 1).padStart(2, '0')}`,
    }));

    peladaStandings = teams;
    peladaMeta = {
      playerCount: players.length,
      quotaNote,
    };
    peladaSortByRank = false;

    savePeladaState();
    renderPeladaResults();
  } catch (err) {
    console.error(err);
    if (championBanner) championBanner.textContent = `Erro ao sortear: ${err.message}`;
    resultsSection?.classList.remove('hidden');
  }
}

/* ===========================
   MODO CAMPEONATO (Nova aba)
=========================== */
function createChampionship() {
  const teams = collectTeams();

  if (state.structure === 'groups-knockout' && teams.length < 4) {
    resultsSection?.classList.remove('hidden');
    if (resultsTitle) resultsTitle.textContent = 'Aviso';
    if (championBanner) championBanner.textContent = 'Ajuste necessário para gerar o campeonato';
    if (resultsContent) {
      resultsContent.innerHTML =
        '<div class="alert-box">Para Fase de grupos + mata-mata, selecione pelo menos 4 times.</div>';
    }
    return;
  }

  let championshipData;

  if (state.structure === 'groups-knockout') {
    const shuffled = shuffle(teams);
    const groups = [
      { name: 'Grupo A', teams: [], matches: [] },
      { name: 'Grupo B', teams: [], matches: [] },
    ];

    shuffled.forEach((team, idx) => groups[idx % 2].teams.push(team));

    groups.forEach((g, gIdx) => {
      let mIdx = 0;
      for (let i = 0; i < g.teams.length; i++) {
        for (let j = i + 1; j < g.teams.length; j++) {
          g.matches.push({
            id: `g${gIdx}-m${mIdx++}`,
            label: `${g.name} (Sets MD3)`,
            teamA: g.teams[i],
            teamB: g.teams[j],
            setsA: '',
            setsB: '',
          });
        }
      }
    });

    championshipData = {
      structure: 'groups-knockout',
      format: state.format,
      groups,
      knockoutMatches: buildEmptyKnockout(4),
    };
  } else {
    championshipData = {
      structure: 'knockout',
      format: state.format,
      groups: [],
      knockoutMatches: buildEmptyKnockout(teams.length, teams),
    };
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(championshipData));
  window.open('campeonato.html', '_blank');
}

function buildEmptyKnockout(numTeams, initialTeams = null) {
  const matches = [];
  let count = numTeams;
  let round = 1;

  while (count > 1) {
    const gamesInRound = count / 2;
    const phaseName = count === 2 ? 'Final (MD5)' : count === 4 ? 'Semifinal (MD3)' : `Rodada ${round} (MD3)`;

    for (let i = 0; i < gamesInRound; i++) {
      matches.push({
        id: `ko-r${round}-m${i}`,
        round,
        index: i,
        label: phaseName,
        teamA: round === 1 && initialTeams ? initialTeams[i * 2] : null,
        teamB: round === 1 && initialTeams ? initialTeams[i * 2 + 1] : null,
        setsA: '',
        setsB: '',
      });
    }
    count = gamesInRound;
    round++;
  }

  return matches;
}

/* ===========================
   EVENTOS
=========================== */
document.querySelectorAll('.mode-card').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-card').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.mode;
    resultsSection?.classList.add('hidden');
    updateUI();
    renderTeams();
    if (state.mode === 'pelada' && peladaStandings.length) {
      renderPeladaResults();
    }
  });
});

document.querySelectorAll('.struct-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.struct-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.structure = btn.dataset.structure;
    resultsSection?.classList.add('hidden');
    updateUI();
  });
});

document.querySelectorAll('.seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.format = Number(btn.dataset.format);
    updateUI();
    renderTeams();
  });
});

teamCountSelect?.addEventListener('change', (e) => {
  state.teamCount = Number(e.target.value);
  renderTeams();
});

playerCountInput?.addEventListener('change', () => {
  if (state.mode === 'pelada') renderTeams();
});

fillExampleBtn?.addEventListener('click', () => {
  if (state.mode === 'pelada') {
    const names = [
      'Lucas', 'Pedro', 'Gabriel', 'Matheus', 'Rafael', 'Bruno',
      'Tiago', 'André', 'Diego', 'Felipe', 'Gustavo', 'João',
      'Ana', 'Beatriz', 'Camila', 'Daniela', 'Fernanda', 'Julia',
    ];
    document.querySelectorAll('.pelada-player-name').forEach((input, i) => {
      input.value = names[i] || `Jogador ${i + 1}`;
    });
    document.querySelectorAll('.pelada-player-level').forEach((sel) => {
      sel.value = String(Math.floor(Math.random() * 5) + 1);
    });
    document.querySelectorAll('.pelada-player-gender').forEach((sel, i) => {
      sel.value = i % 3 === 0 ? 'F' : 'M';
    });
    return;
  }

  const sampleNames = ['Vôlei Minas', 'Sada Cruzeiro', 'Praia Clube', 'Campinas', 'Suzano', 'Joinville', 'Bauru', 'Osasco'];
  document.querySelectorAll('.team-card').forEach((card, i) => {
    const teamInput = card.querySelector('.team-name');
    if (teamInput) teamInput.value = sampleNames[i] || `Equipe ${i + 1}`;
    card.querySelectorAll('.player-name').forEach((input, idx) => {
      input.value = `Atleta ${i + 1}.${idx + 1}`;
    });
    card.querySelectorAll('.player-level').forEach((sel) => {
      sel.value = String(Math.floor(Math.random() * 5) + 1);
    });
  });
});

clearBtn?.addEventListener('click', () => {
  state.championship = null;
  clearPeladaState();
  renderTeams();
  if (resultsContent) resultsContent.innerHTML = '';
  if (championBanner) championBanner.textContent = '';
  resultsSection?.classList.add('hidden');
});

actionBtn?.addEventListener('click', () => {
  if (state.mode === 'pelada') {
    runPeladaSimulation();
  } else {
    createChampionship();
  }
});

updateUI();
renderTeams();
restorePeladaIfSaved();