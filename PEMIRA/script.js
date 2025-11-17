let candidates = [];
let candidateId = 0;
let currentChartType = 'pie';

const ctx = document.getElementById('chart').getContext('2d');
let chart = new Chart(ctx, {
  type: currentChartType,
  data: {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: [
        '#2962FF', '#FF6D00', '#2E7D32', '#C62828', '#6A1B9A',
        '#00838F', '#EF6C00', '#AD1457', '#0277BD', '#558B2F'
      ],
      borderColor: [],
      borderWidth: 2
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: true } }
  }
});

function saveToLocal() {
  localStorage.setItem('pemira_candidates', JSON.stringify(candidates));
  localStorage.setItem('pemira_candidateId', candidateId);
  localStorage.setItem('pemira_totalVotes', document.getElementById('totalVotesInput').value);
  localStorage.setItem('pemira_castVotes', document.getElementById('castVotesInput').value);
}

function loadFromLocal() {
  const savedCandidates = localStorage.getItem('pemira_candidates');
  const savedId = localStorage.getItem('pemira_candidateId');
  const savedTotal = localStorage.getItem('pemira_totalVotes');
  const savedCast = localStorage.getItem('pemira_castVotes');
  if (savedCandidates) {
    candidates = JSON.parse(savedCandidates);
    candidateId = parseInt(savedId) || candidates.length;
    document.getElementById('totalVotesInput').value = savedTotal || 100;
    document.getElementById('castVotesInput').value = savedCast || 80;
    updateAbstain();
    return true;
  }
  return false;
}

function showConfirm(message, callback) {
  const modal = document.getElementById('modalConfirm');
  const msg = document.getElementById('modalMessage');
  const yes = document.getElementById('modalYes');
  const no = document.getElementById('modalNo');
  msg.innerText = message;
  modal.style.display = 'flex';
  yes.onclick = () => { modal.style.display = 'none'; callback(true); };
  no.onclick = () => { modal.style.display = 'none'; callback(false); };
}

function addCandidate(name = 'Paslon ' + (candidateId + 1)) {
  showConfirm('Tambah kandidat baru?', function(ok) {
    if (!ok) return;
    candidateId++;
    candidates.push({ id: candidateId, name, votes: 0 });
    renderCandidates();
    updateChart();
    updatePercentages();
    saveToLocal();
  });
}

function removeCandidate(id) {
  const candidate = candidates.find(c => c.id === id);
  if (!candidate) return;
  showConfirm('Yakin hapus kandidat ' + candidate.name + '?', function(ok) {
    if (!ok) return;
    candidates = candidates.filter(c => c.id !== id);
    renderCandidates();
    updateChart();
    updatePercentages();
    saveToLocal();
  });
}

function resetData() {
  showConfirm('Yakin ingin reset semua data?', function(ok) {
    if (!ok) return;
    candidates = [];
    candidateId = 0;
    document.getElementById('totalVotesInput').value = 100;
    document.getElementById('castVotesInput').value = 80;
    updateAbstain();
    renderCandidates();
    updateChart();
    updatePercentages();
    saveToLocal();
  });
}

function renderCandidates() {
  const container = document.getElementById('candidates');
  container.innerHTML = '';

  candidates.forEach(candidate => {
    const div = document.createElement('div');
    div.className = 'candidate';

    div.innerHTML = `
      <input type="text" id="name${candidate.id}" value="${candidate.name}" />
      <div class="btn-group">
        <button onclick="changeVote(${candidate.id}, 1)">+</button>
        <button onclick="changeVote(${candidate.id}, -1)">-</button>
      </div>
      <input type="number" id="count${candidate.id}" class="vote-input" value="${candidate.votes}" />
      <div class="percent-bar">
        <div class="percent-fill" id="percentFill${candidate.id}"></div>
        <span class="percent-label" id="percentLabel${candidate.id}">0%</span>
      </div>
      <button class="remove-btn" onclick="removeCandidate(${candidate.id})">×</button>
    `;

    container.appendChild(div);

    document.getElementById(`name${candidate.id}`).addEventListener('input', function() {
      candidate.name = this.value;
      updateChart();
      updatePercentages();
      saveToLocal();
    });

    document.getElementById(`count${candidate.id}`).addEventListener('input', function() {
      let val = parseInt(this.value) || 0;
      const totalSah = getTotalVotes();
      const otherVotes = candidates.reduce((sum, c) => c.id !== candidate.id ? sum + c.votes : sum, 0);
      if (val < 0) val = 0;
      if (val + otherVotes > totalSah) val = Math.max(0, totalSah - otherVotes);
      candidate.votes = val;
      this.value = val;
      updateChart();
      updatePercentages();
      saveToLocal();
    });
  });
  updatePercentages();
}

function getTotalVotes() {
  return parseInt(document.getElementById("castVotesInput").value) || 0;
}

function updatePercentages() {
  const totalSah = getTotalVotes();
  candidates.forEach(candidate => {
    const percent = totalSah === 0 ? 0 : Math.round((candidate.votes / totalSah) * 1000) / 10;
    const fill = document.getElementById(`percentFill${candidate.id}`);
    const label = document.getElementById(`percentLabel${candidate.id}`);
    if (fill) {
      fill.style.width = percent + '%';
      fill.style.background = 'var(--primary)';
      fill.style.height = '100%';
      fill.style.position = 'absolute';
      fill.style.left = '0';
      fill.style.top = '0';
      fill.style.borderRadius = '8px 0 0 8px';
      fill.style.zIndex = '1';
      fill.style.minWidth = '2px';
    }
    if (label) label.innerText = percent + '%';
  });
}

function changeVote(id, val) {
  const candidate = candidates.find(c => c.id === id);
  if (!candidate) return;
  const totalSah = getTotalVotes();
  const otherVotes = candidates.reduce((sum, c) => c.id !== id ? sum + c.votes : sum, 0);
  if (candidate.votes + val >= 0 && (otherVotes + candidate.votes + val) <= totalSah) {
    candidate.votes += val;
    document.getElementById(`count${id}`).value = candidate.votes;
    updateChart();
    updatePercentages();
    saveToLocal();
  }
}

function changeChartType(type) {
  currentChartType = type;
  chart.config.type = type;
  document.querySelectorAll(".chart-buttons button").forEach(b => b.classList.remove('active'));
  document.getElementById(type + 'Btn').classList.add('active');
  if (type === 'bar') chart.options.scales = { y: { beginAtZero: true } };
  else chart.options.scales = {};
  chart.update();
}

function updateChart() {
  const palette = ['#2962FF','#FF6D00','#2E7D32','#C62828','#6A1B9A','#00838F','#EF6C00','#AD1457','#0277BD','#558B2F'];
  chart.data.labels = candidates.map(c => c.name);
  chart.data.datasets[0].data = candidates.map(c => c.votes);
  const colors = candidates.map((_, i) => palette[i % palette.length]);
  chart.data.datasets[0].backgroundColor = colors.map(c => c + 'CC');
  chart.data.datasets[0].borderColor = colors;
  chart.update();
  updatePercentages();
}

function updateAbstain() {
  const total = parseInt(document.getElementById("totalVotesInput").value) || 0;
  const cast = parseInt(document.getElementById("castVotesInput").value) || 0;
  document.getElementById("abstainCount").innerText = total - cast;
}

document.getElementById("totalVotesInput").addEventListener("input", function() {
  updateAbstain();
  saveToLocal();
});
document.getElementById("castVotesInput").addEventListener("input", function() {
  updateAbstain();
  saveToLocal();
});

function exportXLSX() {
  const totalMahasiswa = parseInt(document.getElementById("totalVotesInput").value) || 0;
  const totalSah = parseInt(document.getElementById("castVotesInput").value) || 0;
  const abstain = totalMahasiswa - totalSah;
  const data = candidates.map(c => ({
    Nama: c.name,
    Suara: c.votes,
    Persentase: totalSah === 0 ? '0%' : (Math.round((c.votes/totalSah)*1000)/10 + '%')
  }));
  data.push({Nama: 'Abstain/Tak Sah', Suara: abstain, Persentase: ''});
  data.push({Nama: 'Total Suara Sah', Suara: totalSah, Persentase: ''});
  data.push({Nama: 'Total Mahasiswa', Suara: totalMahasiswa, Persentase: ''});
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Hasil Voting");
  XLSX.writeFile(wb, "hasil_voting.xlsx");
}

if (!loadFromLocal()) {
  candidateId++;
  candidates.push({ id: candidateId, name: 'Paslon 1', votes: 0 });
}
renderCandidates();
updateChart();
updatePercentages();