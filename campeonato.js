const STORAGE_KEY = 'volei_campeonato_ativo';

const champBadge = document.getElementById('champBadge');
const championBanner = document.getElementById('championBanner');
const championshipContent = document.getElementById('championshipContent');
const resetScoresBtn = document.getElementById('resetScoresBtn');

let champ = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(champ));
}

function getWinner(match) {
  if (!match.teamA || !match.teamB) return null;
  if (match.setsA === '' || match.setsB === '') return null;
  const sA = Number(match.setsA);
  const sB = Number(match.setsB);
  if (sA === sB) return null;
  return sA > sB ? match.teamA : match.teamB;
}

function computeGroupStandings(group) {
  const stats = new Map();
  group.teams.forEach((team) => {
    stats.set(team.id, { team, wins: 0, losses: 0, setsFor: 0, setsAgainst: 0 });
  });

  group.matches.forEach((m) => {
    const sA = m.setsA === '' ? null : Number(m.setsA);
    const sB = m.setsB === '' ? null : Number(m.setsB);
    if (sA === null || sB === null || sA === sB) return;

    const stA = stats.get(m.teamA.id);
    const stB = stats.get(m.teamB.id);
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
  if (champ.structure === 'groups-knockout') {
    const stA = computeGroupStandings(champ.groups[0]);
    const stB = computeGroupStandings(champ.groups[1]);
    const allGroupDone = champ.groups.every((g) => g.matches.every((m) => getWinner(m) !== null));

    const semi1 = champ.knockoutMatches.find((m) => m.round === 1 && m.index === 0);
    const semi2 = champ.knockoutMatches.find((m) => m.round === 1 && m.index === 1);

    if (allGroupDone) {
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

  const maxRound = Math.max(...champ.knockoutMatches.map((m) => m.round));
  for (let r = 1; r < maxRound; r++) {
    const current = champ.knockoutMatches.filter((m) => m.round === r);
    const next = champ.knockoutMatches.filter((m) => m.round === r + 1);
    next.forEach((nm, idx) => {
      const w1 = getWinner(current[idx * 2]);
      const w2 = getWinner(current[idx * 2 + 1]);
      nm.teamA = w1 && w1.id !== 0 ? w1 : null;
      nm.teamB = w2 && w2.id !== 0 ? w2 : null;
    });
  }
}

function renderManualMatch(m, isKnockout = false) {
  const nameA = m.teamA ? m.teamA.name : 'A definir';
  const nameB = m.teamB ? m.teamB.name : 'A definir';
  const disabled = !m.teamA || !m.teamB || m.teamA.id === 0 || m.teamB.id === 0 ? 'disabled' : '';
  const winner = getWinner(m);

  return `
    <div class="match-item-manual">
      <div class="match-label">${m.label}</div>
      <div class="team-side">
        <span class="${winner && m.teamA && winner.id === m.teamA.id ? 'winner-name' : ''}">${nameA}</span>
      </div>
      <div class="score-inputs">
        <input type="number" min="0" max="25" class="score-input" placeholder="0"
          value="${m.setsA}" data-match-id="${m.id}" data-side="A" data-ko="${isKnockout}" ${disabled} />
        <span class="match-vs">x</span>
        <input type="number" min="0" max="25" class="score-input" placeholder="0"
          value="${m.setsB}" data-match-id="${m.id}" data-side="B" data-ko="${isKnockout}" ${disabled} />
      </div>
      <div class="team-side right">
        <span class="${winner && m.teamB && winner.id === m.teamB.id ? 'winner-name' : ''}">${nameB}</span>
      </div>
    </div>`;
}


function renderVisualBracket() {
  const container = document.getElementById('bracketContent');

  if (!container || !champ.knockoutMatches.length) return;

  const maxRound = Math.max(
    ...champ.knockoutMatches.map((m) => m.round)
  );

  const roundNames = {
    1: 'Final'
  };

  container.innerHTML = Array.from(
    { length: maxRound },
    (_, index) => {
      const round = index + 1;
      const matches = champ.knockoutMatches.filter(
        (m) => m.round === round
      );

      let title;

      if (round === maxRound) {
        title = 'Final';
      } else if (round === maxRound - 1) {
        title = 'Semifinal';
      } else if (round === maxRound - 2) {
        title = 'Quartas de final';
      } else {
        title = `Rodada ${round}`;
      }

      return `
        <div class="bracket-round">
          <h3>${title}</h3>

          ${matches.map((match) => `
            <div class="bracket-match">
              ${renderManualMatch(match, true)}
            </div>
          `).join('')}
        </div>
      `;
    }
  ).join('');
}


function render() {
  if (!champ) {
    championBanner.textContent = 'Nenhum campeonato encontrado.';
    championshipContent.innerHTML =
      '<div class="alert-box">Volte à página inicial, monte os times e clique em <strong>Gerar campeonato</strong>.</div>';
    return;
  }

  const structLabel = champ.structure === 'groups-knockout' ? 'Grupos + Mata-mata' : 'Mata-mata';
  const formatLabel = champ.format === 2 ? 'Dupla' : champ.format === 4 ? 'Quarteto' : 'Sexteto';
  champBadge.textContent = `${structLabel} · ${formatLabel}`;

  syncBracket();

  const finalMatch = champ.knockoutMatches[champ.knockoutMatches.length - 1];
  const champion = getWinner(finalMatch);
  championBanner.textContent = champion
    ? `Campeão: ${champion.name}!`
    : 'Preencha os placares (em sets) para atualizar a tabela e avançar os vencedores.';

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
                  <h4>${g.name}</h4>
                  <table class="standings-table">
                    <thead>
                      <tr><th>Time</th><th>V</th><th>D</th><th>S+</th><th>S-</th></tr>
                    </thead>
                    <tbody>
                      ${rows
                        .map(
                          (r, idx) => `
                        <tr>
                          <td>${idx + 1}. ${r.team.name}</td>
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
          ${champ.groups.flatMap((g) => g.matches).map((m) => renderManualMatch(m, false)).join('')}
        </div>
      </div>`;
  }


html += `
  <div class="phase-block">
    <h3>Mata-mata</h3>
    <div class="bracket-container">
      <div id="bracketContent" class="bracket">
      </div>
    </div>
  </div>`;


  championshipContent.innerHTML = html;
  
  renderVisualBracket();

  championshipContent.querySelectorAll('.score-input').forEach((input) => {
    input.addEventListener('change', (e) => {
      const id = e.target.dataset.matchId;
      const side = e.target.dataset.side;
      const isKo = e.target.dataset.ko === 'true';
      const val = e.target.value;

      if (isKo) {
        const m = champ.knockoutMatches.find((x) => x.id === id);
        if (m) m[side === 'A' ? 'setsA' : 'setsB'] = val;
      } else {
        for (const g of champ.groups) {
          const m = g.matches.find((x) => x.id === id);
          if (m) {
            m[side === 'A' ? 'setsA' : 'setsB'] = val;
            break;
          }
        }
      }

      saveState();
      render();
    });
  });
}

resetScoresBtn.addEventListener('click', () => {
  if (!champ) return;
  champ.groups.forEach((g) => g.matches.forEach((m) => { m.setsA = ''; m.setsB = ''; }));
  champ.knockoutMatches.forEach((m) => { m.setsA = ''; m.setsB = ''; });
  saveState();
  render();
});

render();