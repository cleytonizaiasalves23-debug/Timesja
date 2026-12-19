const state = {
  mode: 'campeonato', // 'pelada' | 'campeonato'
  structure: 'groups-knockout', // 'groups-knockout' | 'knockout'
  format: 6,
  teamCount: 4,
  championship: null, // guarda o estado das partidas manuais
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
const simulateBtn = document.getElementById('actionBtn');
const resultsSection = document.getElementById('resultsSection');
const resultsContent = document.getElementById('resultsContent');
const championBanner = document.getElementById('championBanner');
const step2Title = document.getElementById('step2Title');
const step2Subtitle = document.getElementById('step2Subtitle');
const teamCountWrap = document.getElementById('teamCountWrap');
const playerCountWrap = document.getElementById('playerCountWrap');
const playerCountInput = document.getElementById('playerCount');

function updateUI() {
  const isPelada = state.mode === 'pelada';
  const modeLabel = isPelada ? 'Pelada' : 'Campeonato';
  const formatLabel = state.format === 2 ? 'Dupla' : state.format === 4 ? 'Quarteto' : 'Sexteto';
  const structLabel = state.structure === 'groups-knockout' ? 'Grupos + Mata-mata' : 'Mata-mata';

  championshipStructureBlock.classList.toggle('hidden', isPelada);
  teamCountWrap.classList.toggle('hidden', isPelada);
  playerCountWrap.classList.toggle('hidden', !isPelada);

  if (step2Title) {
    step2Title.textContent = isPelada ? '2. Cadastre os jogadores' : '2. Monte os times';
  }
  if (step2Subtitle) {
    step2Subtitle.textContent = isPelada
      ? 'Informe o nome e o nível (1 a 5) de cada participante. O sorteio separa os níveis maiores para equilibrar os times.'
      : 'Dê nome a cada time e ao seu elenco. O nível (1 a 5) define o peso no torneio.';
  }

  modeBadge.textContent = isPelada
    ? `${modeLabel} · ${formatLabel}`
    : `${modeLabel} · ${structLabel} · ${formatLabel}`;

  formatNote.textContent = formatNotes[state.format];
  structureNote.textContent = structureNotes[state.structure];
  simulateBtn.textContent = isPelada ? 'Sortear times da pelada' : 'Gerar campeonato';
}

function renderTeams() {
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
    list.style.gridTemplateColumns = 'repeat(auto-fit, minmax(240px, 1fr))';
    list.style.gap = '10px';

    for (let p = 0; p < totalPlayers; p++) {
      const row = document.createElement('div');
      row.className = 'player-row';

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

      row.append(playerInput, levelSelect);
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
   MODO PELADA (Sorteio por nível)
=========================== */
function runPeladaSimulation() {
  const nameInputs = [...document.querySelectorAll('.pelada-player-name')];
  const levelSelects = [...document.querySelectorAll('.pelada-player-level')];

  const players = nameInputs.map((input, i) => ({
    name: input.value.trim() || `Jogador ${i + 1}`,
    level: Number(levelSelects[i]?.value || 3),
  }));

  const numTeams = Math.max(2, Math.floor(players.length / state.format));

  // Embaralha primeiro para sortear entre jogadores de mesmo nível e ordena do maior nível para o menor
  const sorted = shuffle(players).sort((a, b) => b.level - a.level);

  const teams = Array.from({ length: numTeams }, (_, i) => ({
    name: `Time ${String(i + 1).padStart(2, '0')}`,
    players: [],
  }));

  // Distribuição em serpentina (snake draft) para separar os níveis mais altos
  let direction = 1;
  let teamIdx = 0;

  sorted.forEach((player) => {
    teams[teamIdx].players.push(player);

    if (direction === 1) {
      if (teamIdx === numTeams - 1) {
        direction = -1;
      } else {
        teamIdx++;
      }
    } else {
      if (teamIdx === 0) {
        direction = 1;
      } else {
        teamIdx--;
      }
    }
  });

  championBanner.textContent = `${players.length} jogadores divididos em ${numTeams} times equilibrados por nível.`;
  resultsContent.innerHTML = `
    <div class="phase-block">
      <h3>Times sorteados</h3>
      <div class="groups-grid">
        ${teams
          .map((t) => {
            const avg =
              t.players.reduce((acc, p) => acc + p.level, 0) / Math.max(t.players.length, 1);
            return `
              <div class="group-card">
                <h4>${t.name} · Média ${avg.toFixed(1)}</h4>
                <table class="standings-table">
                  <thead>
                    <tr><th>Jogador</th><th>Nível</th></tr>
                  </thead>
                  <tbody>
                    ${t.players
                      .map((p) => `<tr><td>${p.name}</td><td>${p.level}</td></tr>`)
                      .join('')}
                  </tbody>
                </table>
              </div>`;
          })
          .join('')}
      </div>
    </div>`;
  resultsSection.classList.remove('hidden');
}

/* ===========================
   MODO CAMPEONATO (Nova aba)
=========================== */
function createChampionship() {
  const teams = collectTeams();

  if (state.structure === 'groups-knockout' && teams.length < 4) {
    resultsSection.classList.remove('hidden');
    championBanner.textContent = 'Ajuste necessário';
    resultsContent.innerHTML =
      '<div class="alert-box">Para Fase de grupos + mata-mata, selecione pelo menos 4 times.</div>';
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

  localStorage.setItem('volei_campeonato_ativo', JSON.stringify(championshipData));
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
    resultsSection.classList.add('hidden');
    updateUI();
    renderTeams();
  });
});

document.querySelectorAll('.struct-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.struct-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.structure = btn.dataset.structure;
    resultsSection.classList.add('hidden');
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

document.getElementById('fillExampleBtn')?.addEventListener('click', () => {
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

document.getElementById('clearBtn')?.addEventListener('click', () => {
  state.championship = null;
  renderTeams();
  resultsSection.classList.add('hidden');
});

simulateBtn?.addEventListener('click', () => {
  if (state.mode === 'pelada') {
    runPeladaSimulation();
  } else {
    createChampionship();
  }
});

updateUI();
renderTeams();