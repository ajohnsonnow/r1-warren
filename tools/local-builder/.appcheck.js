
const R1StatsConfig = {
  appName: "life-dashboard",
  version: "1.0",
  metricsEnabled: true
};
  
;

(function(){"use strict";

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const metricsDiv = document.getElementById('metrics');
const insightDiv = document.getElementById('insight');
const statusDiv = document.getElementById('status');

let lifeData = {
  health: 0,
  relationships: 0,
  work: 0,
  growth: 0,
  fun: 0,
  finance: 0
};

let metadata = {
  moodTrend: [],
  sleepAvg: 0,
  habitStreaks: {},
  energyPeak: '',
  gratitudeCount: 0,
  ratings: null
};

let waitingForVoice = null;
let ratingPhase = null;

const areas = ['health', 'relationships', 'work', 'growth', 'fun', 'finance'];

async function loadLifeData() {
  try {
    const data = await R1.storageGet('lifeData');
    if (data) lifeData = JSON.parse(data);
  } catch (e) {}

  try {
    const data = await R1.storageGet('lifeMetadata');
    if (data) metadata = JSON.parse(data);
  } catch (e) {}

  // Try to aggregate from other apps
  try {
    const moodData = await R1.storageGet('moodPredictorData');
    if (moodData) {
      const parsed = JSON.parse(moodData);
      metadata.moodTrend = parsed.entries?.slice(-7).map(e => e.rating) || [];
    }
  } catch (e) {}

  try {
    const habitData = await R1.storageGet('habitData');
    if (habitData) {
      const parsed = JSON.parse(habitData);
      metadata.habitStreaks = parsed.streaks || {};
    }
  } catch (e) {}

  try {
    const gratitudeData = await R1.storageGet('gratitudeEntries');
    if (gratitudeData) {
      metadata.gratitudeCount = (JSON.parse(gratitudeData) || []).length;
    }
  } catch (e) {}
}

async function saveLifeData() {
  try {
    await R1.storageSet('lifeData', JSON.stringify(lifeData));
    await R1.storageSet('lifeMetadata', JSON.stringify(metadata));
  } catch (e) {
    console.error('Save failed:', e);
  }
}

function drawRadarChart() {
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const maxRadius = Math.min(centerX, centerY) - 15;
  const numAxes = 6;

  // Draw grid circles
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 5; i++) {
    const radius = (maxRadius / 5) * i;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Draw axes
  for (let i = 0; i < numAxes; i++) {
    const angle = (i / numAxes) * Math.PI * 2;
    const x = centerX + Math.cos(angle - Math.PI / 2) * maxRadius;
    const y = centerY + Math.sin(angle - Math.PI / 2) * maxRadius;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  // Draw data polygon
  ctx.fillStyle = 'rgba(255, 165, 0, 0.3)';
  ctx.strokeStyle = '#FFD700';
  ctx.lineWidth = 2;
  ctx.beginPath();

  const values = areas.map(area => (lifeData[area] ?? 0) / 10);

  for (let i = 0; i < numAxes; i++) {
    const angle = (i / numAxes) * Math.PI * 2 - Math.PI / 2;
    const radius = (maxRadius * values[i]);
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;

    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Draw data points
  ctx.fillStyle = '#FFD700';
  for (let i = 0; i < numAxes; i++) {
    const angle = (i / numAxes) * Math.PI * 2 - Math.PI / 2;
    const radius = (maxRadius * values[i]);
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;

    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderDashboard() {
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
  drawRadarChart();

  // Build metrics display
  let html = '';

  if (metadata.moodTrend && metadata.moodTrend.length > 0) {
    const avgMood = (metadata.moodTrend.reduce((a, b) => a + b, 0) / metadata.moodTrend.length).toFixed(1);
    html += `<div class="metric">
      <div class="metric-value">${avgMood}</div>
      <div class="metric-label">Mood Avg</div>
    </div>`;
  }

  if (metadata.habitStreaks && Object.keys(metadata.habitStreaks).length > 0) {
    const maxStreak = Math.max(...Object.values(metadata.habitStreaks));
    html += `<div class="metric">
      <div class="metric-value">${maxStreak}</div>
      <div class="metric-label">Max Streak</div>
    </div>`;
  }

  if (metadata.gratitudeCount > 0) {
    html += `<div class="metric">
      <div class="metric-value">${metadata.gratitudeCount}</div>
      <div class="metric-label">Gratitudes</div>
    </div>`;
  }

  const activeAreas = areas.filter(a => lifeData[a] > 0);
  const strongest = activeAreas.length > 0 ? areas.reduce((a, b) => lifeData[a] > lifeData[b] ? a : b) : null;
  const growth = activeAreas.length > 0 ? areas.reduce((a, b) => lifeData[a] < lifeData[b] ? a : b) : null;

  if (strongest) {
    html += `<div class="metric">
      <div class="metric-value">⭐</div>
      <div class="metric-label">Strong: ${strongest}</div>
    </div>`;
  }

  if (growth && growth !== strongest) {
    html += `<div class="metric">
      <div class="metric-value">⬆️</div>
      <div class="metric-label">Growth: ${growth}</div>
    </div>`;
  }

  if (html === '') {
    html = '<div class="metric"><div class="metric-label">Rate your 6 life areas to see insights</div></div>';
  }

  metricsDiv.innerHTML = html;
  statusDiv.innerHTML = 'Button: Quick ratings | Double: Insights';
}

function renderListening(prompt) {
  metricsDiv.innerHTML = `<div class="listening">${prompt}</div>`;
  statusDiv.innerHTML = 'Listening...';
}

async function startQuickRatings() {
  ratingPhase = 0;
  const area = areas[ratingPhase];
  await R1.speak({text: `Rate your ${area} from 1 to 10.`});
  waitingForVoice = 'rating';
  renderListening(`How's your ${area}? (1-10)`);
}

async function recordRating(voiceText) {
  if (!voiceText) return;

  // Extract number from voice input
  const numbers = voiceText.match(/\d+/);
  let rating = numbers ? parseInt(numbers[0]) : 5;
  rating = Math.min(10, Math.max(1, rating));

  const area = areas[ratingPhase];
  lifeData[area] = rating;

  ratingPhase++;

  if (ratingPhase < areas.length) {
    const nextArea = areas[ratingPhase];
    await R1.speak({text: `${area} set to ${rating}. Now rate your ${nextArea}.`});
    renderListening(`How's your ${nextArea}? (1-10)`);
  } else {
    await saveLifeData();
    await R1.speak({text: 'All areas rated. Here\'s your dashboard.'});
    R1.blinkLED({color: '#f093fb', duration: 200});
    waitingForVoice = null;
    ratingPhase = null;
    renderDashboard();
  }
}

async function generateInsights() {
  const prompt = `Based on these life metrics, provide 1-2 warm, actionable insights:
Health: ${lifeData.health || 0}/10
Relationships: ${lifeData.relationships || 0}/10
Work: ${lifeData.work || 0}/10
Growth: ${lifeData.growth || 0}/10
Fun: ${lifeData.fun || 0}/10
Finance: ${lifeData.finance || 0}/10
${metadata.moodTrend?.length > 0 ? `Recent mood trend: ${metadata.moodTrend.join(', ')}` : ''}
${Object.keys(metadata.habitStreaks).length > 0 ? `Habit streaks: ${Object.entries(metadata.habitStreaks).map(([k, v]) => `${k}: ${v}d`).join(', ')}` : ''}

What's one thing they can do this week to improve their lowest-rated area?`;

  try {
    const response = await fetch('/api/llm', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({prompt, maxTokens: 100})
    });
    const data = await response.json();

    insightDiv.style.display = 'block';
    insightDiv.innerHTML = `<strong>This Week:</strong> ${data.response}`;
    await R1.speak({text: data.response});
    R1.blinkLED({color: '#FFD700', duration: 300});
  } catch (e) {
    await R1.speak({text: 'Could not generate insights yet.'});
  }
}

window.onPluginMessage = async function(data) {
  if (data.type === 'voiceInput') {
    if (waitingForVoice === 'rating') {
      await recordRating(data.text);
    }
  } else if (data.type === 'sideClick') {
    if (!waitingForVoice) {
      R1.blinkLED({color: '#f093fb', duration: 100});
      await startQuickRatings();
    }
  } else if (data.type === 'doubleSideClick') {
    if (!waitingForVoice && Object.values(lifeData).some(v => v > 0)) {
      await generateInsights();
    }
  }
};

async function init() {
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;

  await loadLifeData();
  R1.blinkLED({color: '#f093fb', duration: 150});
  renderDashboard();
}

init();

})();
  